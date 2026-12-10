package com.financeflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record CategoryRequest(
        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 80, message = "O nome deve ter no máximo 80 caracteres")
        String name,

        @Size(max = 255, message = "A descrição deve ter no máximo 255 caracteres")
        String description,

        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "A cor deve estar no formato hexadecimal #RRGGBB")
        String color,

        @Size(max = 32, message = "O ícone deve ter no máximo 32 caracteres")
        String icon
) {
}
