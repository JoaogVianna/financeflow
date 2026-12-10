package com.financeflow.dto;

public record TokenResponse(String token, String tokenType, long expiresInSeconds, String refreshToken) {
}
