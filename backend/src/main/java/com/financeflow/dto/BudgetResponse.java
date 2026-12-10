package com.financeflow.dto;

import com.financeflow.entity.MonthlyBudget;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;

public record BudgetResponse(Long id, Long categoryId, String categoryName, String categoryColor,
        String categoryIcon, YearMonth month, BigDecimal limitAmount, BigDecimal spentAmount,
        BigDecimal remainingAmount, BigDecimal percentUsed, boolean nearLimit, boolean overLimit) {
    public static BudgetResponse from(MonthlyBudget budget, BigDecimal spent) {
        BigDecimal limit = budget.getLimitAmount();
        BigDecimal percent = spent.multiply(BigDecimal.valueOf(100)).divide(limit, 1, RoundingMode.HALF_UP);
        boolean over = spent.compareTo(limit) > 0;
        return new BudgetResponse(budget.getId(), budget.getCategory().getId(), budget.getCategory().getName(),
                budget.getCategory().getColor(), budget.getCategory().getIcon(), YearMonth.from(budget.getMonth()),
                limit, spent, limit.subtract(spent), percent, !over && percent.compareTo(BigDecimal.valueOf(80)) >= 0, over);
    }
}
