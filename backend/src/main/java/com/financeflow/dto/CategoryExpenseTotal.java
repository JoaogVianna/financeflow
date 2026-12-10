package com.financeflow.dto;

import java.math.BigDecimal;

public record CategoryExpenseTotal(Long categoryId, BigDecimal amount) { }
