package com.financeflow.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.http.MediaType;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.io.IOException;

@Configuration
public class SecurityConfig {

    private final SecretKey secretKey;
    private final List<String> allowedOrigins;

    public SecurityConfig(@Value("${app.jwt.secret}") String secret,
                          @Value("${app.cors.allowed-origins}") String allowedOrigins) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        // HS256 exige chave com pelo menos 256 bits (32 bytes).
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret precisa ter pelo menos 32 caracteres");
        }
        this.secretKey = new SecretKeySpec(bytes, "HmacSHA256");
        this.allowedOrigins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim).filter(origin -> !origin.isEmpty()).toList();
    }

    // BCrypt: hash com "salt" embutido e lento de propósito, pra dificultar ataque de força bruta.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Gera (assina) o token no login.
    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey));
    }

    // Valida a assinatura e a validade do token em cada requisição.
    @Bean
    public JwtDecoder jwtDecoder(JdbcTemplate jdbc) {
        JwtDecoder signatureDecoder = NimbusJwtDecoder.withSecretKey(secretKey).macAlgorithm(MacAlgorithm.HS256).build();
        return token -> {
            var jwt = signatureDecoder.decode(token);
            String tokenId = jwt.getId();
            Boolean active = tokenId == null ? false : jdbc.queryForObject("SELECT EXISTS(" +
                    "SELECT 1 FROM access_tokens WHERE jti = ?::uuid AND revoked_at IS NULL AND expires_at > now())",
                    Boolean.class, tokenId);
            if (!Boolean.TRUE.equals(active)) {
                throw new BadJwtException("Token inválido ou revogado");
            }
            return jwt;
        };
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(allowedOrigins);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Client-Platform"));
        cors.setExposedHeaders(List.of("Location"));
        cors.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // Recursos de dados exigem bearer token. O único cookie autentica /refresh e /logout,
                // que também exigem X-Client-Platform e CORS por origem exata; SameSite=Strict reduz CSRF.
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**", "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**", "/actuator/health/**")
                        .permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, exception) -> writeSecurityError(response, 401, "Não autenticado"))
                        .accessDeniedHandler((request, response, exception) -> writeSecurityError(response, 403, "Acesso negado")))
                .oauth2ResourceServer(oauth2 -> oauth2
                        .authenticationEntryPoint((request, response, exception) -> writeSecurityError(response, 401, "Não autenticado"))
                        .jwt(Customizer.withDefaults()));
        return http.build();
    }

    private static void writeSecurityError(jakarta.servlet.http.HttpServletResponse response, int status, String detail) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"" + detail + "\",\"status\":" + status + "}");
    }
}
