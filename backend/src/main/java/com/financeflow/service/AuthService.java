package com.financeflow.service;

import com.financeflow.dto.LoginRequest;
import com.financeflow.dto.LoginResponse;
import com.financeflow.dto.RegisterRequest;
import com.financeflow.dto.UserResponse;
import com.financeflow.dto.TokenResponse;
import com.financeflow.entity.User;
import com.financeflow.exception.ConflictException;
import com.financeflow.exception.UnauthorizedException;
import com.financeflow.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final LoginRateLimiter loginRateLimiter;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       RefreshTokenService refreshTokenService,
                       LoginRateLimiter loginRateLimiter) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.loginRateLimiter = loginRateLimiter;
    }

    public UserResponse register(RegisterRequest request) {
        // E-mail em minúsculas, pra "Ana@x.com" e "ana@x.com" serem a mesma conta.
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Já existe uma conta com esse e-mail");
        }
        String hash = passwordEncoder.encode(request.password());
        User saved = userRepository.save(new User(request.name().trim(), email, hash));
        return UserResponse.from(saved);
    }

    public LoginResponse login(LoginRequest request, String clientAddress) {
        String email = request.email().trim().toLowerCase();
        loginRateLimiter.assertAllowed(email, clientAddress);

        // Mesma mensagem pra "e-mail não existe" e "senha errada": quem tenta invadir
        // não descobre quais e-mails têm conta.
        User user = userRepository.findByEmail(email)
                .filter(found -> passwordEncoder.matches(request.password(), found.getPasswordHash()))
                .orElse(null);
        if (user == null) {
            loginRateLimiter.failed(email, clientAddress);
            throw new UnauthorizedException("E-mail ou senha inválidos");
        }

        loginRateLimiter.succeeded(email, clientAddress);
        TokenResponse tokens = refreshTokenService.create(user);
        return new LoginResponse(tokens.token(), tokens.tokenType(), tokens.expiresInSeconds(),
                tokens.refreshToken(), UserResponse.from(user));
    }

    public TokenResponse refresh(String refreshToken) { return refreshTokenService.rotate(refreshToken); }

    public void logout(String refreshToken) { refreshTokenService.revoke(refreshToken); }

    public UserResponse profile(Long userId) {
        return userRepository.findById(userId).map(UserResponse::from)
                .orElseThrow(() -> new UnauthorizedException("Usuário não encontrado"));
    }
}
