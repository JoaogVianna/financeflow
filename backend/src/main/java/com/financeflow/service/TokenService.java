package com.financeflow.service;

import com.financeflow.entity.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class TokenService {

    private final JwtEncoder jwtEncoder;
    private final long expirationMinutes;

    public TokenService(JwtEncoder jwtEncoder,
                        @Value("${app.jwt.access-expiration-minutes}") long expirationMinutes) {
        this.jwtEncoder = jwtEncoder;
        this.expirationMinutes = expirationMinutes;
    }

    public IssuedAccessToken generate(User user, UUID familyId) {
        Instant now = Instant.now();
        UUID tokenId = UUID.randomUUID();
        Instant expiry = now.plus(expirationMinutes, ChronoUnit.MINUTES);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("financeflow")
                .issuedAt(now)
                .expiresAt(expiry)
                .subject(String.valueOf(user.getId()))   // "sub" = id do usuário
                .claim("email", user.getEmail())
                .claim("jti", tokenId.toString())
                .claim("family_id", familyId.toString())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String value = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedAccessToken(value, tokenId, expiry);
    }

    public long expiresInSeconds() {
        return expirationMinutes * 60;
    }

    public record IssuedAccessToken(String value, UUID id, Instant expiresAt) { }
}
