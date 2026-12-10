package com.financeflow.service;

import com.financeflow.exception.TooManyRequestsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.sql.Timestamp;
import java.util.HexFormat;

@Service
public class LoginRateLimiter {
    private final JdbcTemplate jdbc;
    private final int maxAttempts;
    private final Duration window;
    private final Duration lockout;

    public LoginRateLimiter(JdbcTemplate jdbc,
                            @Value("${app.auth.max-login-attempts}") int maxAttempts,
                            @Value("${app.auth.login-window-minutes}") long windowMinutes,
                            @Value("${app.auth.login-lockout-minutes}") long lockoutMinutes) {
        this.jdbc = jdbc;
        this.maxAttempts = maxAttempts;
        this.window = Duration.ofMinutes(windowMinutes);
        this.lockout = Duration.ofMinutes(lockoutMinutes);
    }

    public void assertAllowed(String email, String clientAddress) {
        String key = key(email, clientAddress);
        Instant now = Instant.now();
        boolean blocked = jdbc.query("SELECT COALESCE(blocked_until > ?, false) AS blocked " +
                        "FROM login_attempts WHERE attempt_key = ?",
                (rs, row) -> rs.getBoolean("blocked"), Timestamp.from(now), key).stream()
                .findFirst().orElse(false);
        if (blocked) {
            throw new TooManyRequestsException("Muitas tentativas. Tente novamente mais tarde.");
        }
    }

    public void failed(String email, String clientAddress) {
        String key = key(email, clientAddress);
        Instant now = Instant.now();
        jdbc.update("""
                INSERT INTO login_attempts(attempt_key, window_started_at, attempts, blocked_until)
                VALUES (?, ?, 1, NULL)
                ON CONFLICT (attempt_key) DO UPDATE SET
                  window_started_at = CASE
                    WHEN login_attempts.window_started_at < ? OR login_attempts.blocked_until <= ? THEN EXCLUDED.window_started_at
                    ELSE login_attempts.window_started_at END,
                  attempts = CASE
                    WHEN login_attempts.window_started_at < ? OR login_attempts.blocked_until <= ? THEN 1
                    ELSE login_attempts.attempts + 1 END,
                  blocked_until = CASE
                    WHEN (login_attempts.window_started_at < ? OR login_attempts.blocked_until <= ?)
                      THEN CASE WHEN ? <= 1 THEN CAST(? AS TIMESTAMPTZ) ELSE NULL END
                    WHEN login_attempts.attempts + 1 >= ? THEN CAST(? AS TIMESTAMPTZ)
                    ELSE login_attempts.blocked_until END
                """, key, Timestamp.from(now), Timestamp.from(now.minus(window)), Timestamp.from(now),
                Timestamp.from(now.minus(window)), Timestamp.from(now), Timestamp.from(now.minus(window)),
                Timestamp.from(now), maxAttempts, Timestamp.from(now.plus(lockout)), maxAttempts,
                Timestamp.from(now.plus(lockout)));
        jdbc.update("DELETE FROM login_attempts WHERE window_started_at < ?", Timestamp.from(now.minus(Duration.ofDays(2))));
    }

    public void succeeded(String email, String clientAddress) {
        jdbc.update("DELETE FROM login_attempts WHERE attempt_key = ?", key(email, clientAddress));
    }

    private String key(String email, String clientAddress) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(
                    (email.trim().toLowerCase() + "\u0000" + clientAddress).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 indisponível", impossible);
        }
    }
}
