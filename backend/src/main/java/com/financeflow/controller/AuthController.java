package com.financeflow.controller;

import com.financeflow.dto.LoginRequest;
import com.financeflow.dto.LoginResponse;
import com.financeflow.dto.RegisterRequest;
import com.financeflow.dto.UserResponse;
import com.financeflow.dto.RefreshRequest;
import com.financeflow.dto.TokenResponse;
import com.financeflow.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.DeleteMapping;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import java.time.Duration;
import jakarta.servlet.http.Cookie;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final boolean refreshCookieSecure;
    private final long refreshExpirationDays;

    public AuthController(AuthService authService,
                          @Value("${app.auth.refresh-cookie-secure:true}") boolean refreshCookieSecure,
                          @Value("${app.jwt.refresh-expiration-days}") long refreshExpirationDays) {
        this.authService = authService;
        this.refreshCookieSecure = refreshCookieSecure;
        this.refreshExpirationDays = refreshExpirationDays;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest servletRequest,
                               HttpServletResponse response) {
        preventTokenCaching(response);
        LoginResponse session = authService.login(request, servletRequest.getRemoteAddr());
        if (isWeb(servletRequest)) {
            writeRefreshCookie(response, session.refreshToken());
            return new LoginResponse(session.token(), session.tokenType(), session.expiresInSeconds(), null, session.user());
        }
        return session;
    }

    @PostMapping("/refresh")
    public TokenResponse refresh(@Valid @RequestBody(required = false) RefreshRequest request,
                                 HttpServletRequest servletRequest, HttpServletResponse response) {
        preventTokenCaching(response);
        boolean web = isWeb(servletRequest);
        String token = web ? cookie(servletRequest) : request == null ? null : request.refreshToken();
        if (token == null || token.isBlank()) throw new com.financeflow.exception.UnauthorizedException("Refresh token inválido ou expirado");
        TokenResponse renewed = authService.refresh(token);
        if (web) {
            writeRefreshCookie(response, renewed.refreshToken());
            return new TokenResponse(renewed.token(), renewed.tokenType(), renewed.expiresInSeconds(), null);
        }
        return renewed;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody(required = false) RefreshRequest request,
                       HttpServletRequest servletRequest, HttpServletResponse response) {
        boolean web = isWeb(servletRequest);
        String token = web ? cookie(servletRequest) : request == null ? null : request.refreshToken();
        if (token != null && !token.isBlank()) authService.logout(token);
        if (web) clearRefreshCookie(response);
    }

    private boolean isWeb(HttpServletRequest request) {
        return "web".equalsIgnoreCase(request.getHeader("X-Client-Platform"));
    }

    private String cookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) if ("ff_refresh".equals(cookie.getName())) return cookie.getValue();
        return null;
    }

    private void writeRefreshCookie(HttpServletResponse response, String value) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("ff_refresh", value)
                .httpOnly(true).secure(refreshCookieSecure).sameSite("Strict")
                .path("/api/auth").maxAge(Duration.ofDays(refreshExpirationDays)).build().toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("ff_refresh", "")
                .httpOnly(true).secure(refreshCookieSecure).sameSite("Strict")
                .path("/api/auth").maxAge(Duration.ZERO).build().toString());
    }

    private void preventTokenCaching(HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        response.setHeader(HttpHeaders.PRAGMA, "no-cache");
    }
}
