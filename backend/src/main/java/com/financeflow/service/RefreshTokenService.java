package com.financeflow.service;

import com.financeflow.dto.TokenResponse;
import com.financeflow.entity.User;
import com.financeflow.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import com.financeflow.repository.UserRepository;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.sql.Timestamp;

@Service
public class RefreshTokenService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final RowMapper<TokenRow> TOKEN_ROW = (rs, row) -> new TokenRow(
            rs.getObject("id", UUID.class), rs.getObject("family_id", UUID.class),
            rs.getLong("user_id"), rs.getTimestamp("expires_at").toInstant(),
            rs.getTimestamp("revoked_at") == null ? null : rs.getTimestamp("revoked_at").toInstant());

    private final JdbcTemplate jdbc;
    private final TokenService accessTokens;
    private final UserRepository users;
    private final TransactionTemplate transactions;
    private final long refreshExpirationDays;

    public RefreshTokenService(JdbcTemplate jdbc, TokenService accessTokens, UserRepository users,
                               PlatformTransactionManager transactionManager,
                               @Value("${app.jwt.refresh-expiration-days}") long refreshExpirationDays) {
        this.jdbc = jdbc;
        this.accessTokens = accessTokens;
        this.users = users;
        this.transactions = new TransactionTemplate(transactionManager);
        this.refreshExpirationDays = refreshExpirationDays;
    }

    public TokenResponse create(User user) {
        UUID familyId = UUID.randomUUID();
        return transactions.execute(status -> {
            IssuedToken issued = issue(familyId, user);
            return response(issued.access().value(), issued.rawToken());
        });
    }

    public TokenResponse rotate(String rawToken) {
        RotationResult result = transactions.execute(status -> rotateInTransaction(rawToken));
        if (result == null || result.reuseDetected() || result.response() == null) {
            throw new UnauthorizedException("Refresh token inválido ou expirado");
        }
        return result.response();
    }

    public void revoke(String rawToken) {
        String hash = hash(rawToken);
        transactions.executeWithoutResult(status -> {
            jdbc.update("UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = " +
                    "(SELECT family_id FROM refresh_tokens WHERE token_hash = ?)", Timestamp.from(Instant.now()), hash);
            jdbc.update("UPDATE access_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = " +
                    "(SELECT family_id FROM refresh_tokens WHERE token_hash = ?)", Timestamp.from(Instant.now()), hash);
        });
    }

    private RotationResult rotateInTransaction(String rawToken) {
        String oldHash = hash(rawToken);
        Optional<TokenRow> found = jdbc.query("SELECT id, family_id, user_id, expires_at, revoked_at " +
                        "FROM refresh_tokens WHERE token_hash = ? FOR UPDATE", TOKEN_ROW, oldHash)
                .stream().findFirst();
        if (found.isEmpty()) return new RotationResult(null, false);
        TokenRow old = found.get();
        Instant now = Instant.now();
        if (old.revokedAt() != null) {
            jdbc.update("UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?", Timestamp.from(now), old.familyId());
            jdbc.update("UPDATE access_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?", Timestamp.from(now), old.familyId());
            return new RotationResult(null, true);
        }
        if (!old.expiresAt().isAfter(now)) {
            jdbc.update("UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?",
                    Timestamp.from(now), old.familyId());
            jdbc.update("UPDATE access_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?",
                    Timestamp.from(now), old.familyId());
            return new RotationResult(null, false);
        }

        User user = users.findById(old.userId()).orElseThrow(
                () -> new UnauthorizedException("Refresh token inválido ou expirado"));
        jdbc.update("UPDATE access_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?",
                Timestamp.from(now), old.familyId());
        IssuedToken next = issue(old.familyId(), user);
        jdbc.update("UPDATE refresh_tokens SET revoked_at = ?, replaced_by_hash = ? WHERE id = ?",
                Timestamp.from(now), next.hash(), old.id());
        return new RotationResult(response(next.access().value(), next.rawToken()), false);
    }

    private IssuedToken issue(UUID familyId, User user) {
        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash = hash(raw);
        Instant expiry = Instant.now().plus(refreshExpirationDays, ChronoUnit.DAYS);
        jdbc.update("INSERT INTO refresh_tokens(id, family_id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?, ?)",
                UUID.randomUUID(), familyId, user.getId(), hash, Timestamp.from(expiry));
        TokenService.IssuedAccessToken access = accessTokens.generate(user, familyId);
        jdbc.update("INSERT INTO access_tokens(jti, family_id, user_id, expires_at) VALUES (?, ?, ?, ?)",
                access.id(), familyId, user.getId(), Timestamp.from(access.expiresAt()));
        return new IssuedToken(raw, hash, access);
    }

    private TokenResponse response(String accessToken, String refreshToken) {
        return new TokenResponse(accessToken, "Bearer", accessTokens.expiresInSeconds(), refreshToken);
    }

    private String hash(String rawToken) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 indisponível", impossible);
        }
    }

    private record IssuedToken(String rawToken, String hash, TokenService.IssuedAccessToken access) { }
    private record RotationResult(TokenResponse response, boolean reuseDetected) { }
    private record TokenRow(UUID id, UUID familyId, Long userId, Instant expiresAt, Instant revokedAt) { }
}
