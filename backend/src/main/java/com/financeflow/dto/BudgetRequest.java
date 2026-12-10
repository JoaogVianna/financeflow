package com.financeflow.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.YearMonth;

public record BudgetRequest(@NotNull Long categoryId, @NotNull YearMonth month,
        @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal limitAmount) { }
