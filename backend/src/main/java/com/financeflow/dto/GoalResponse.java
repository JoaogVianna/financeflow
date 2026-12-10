package com.financeflow.dto;

import com.financeflow.entity.FinancialGoal;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

public record GoalResponse(Long id, String name, String description, BigDecimal targetAmount,
        BigDecimal currentAmount, BigDecimal remainingAmount, BigDecimal progressPercent,
        LocalDate dueDate, boolean completed, boolean virtualReserve) {
    public static GoalResponse from(FinancialGoal goal, BigDecimal current) {
        BigDecimal remaining = goal.getTargetAmount().subtract(current).max(BigDecimal.ZERO);
        BigDecimal progress = current.multiply(BigDecimal.valueOf(100))
                .divide(goal.getTargetAmount(), 1, RoundingMode.HALF_UP)
                .min(BigDecimal.valueOf(100));
        return new GoalResponse(goal.getId(), goal.getName(), goal.getDescription(), goal.getTargetAmount(),
                current, remaining, progress, goal.getDueDate(), current.compareTo(goal.getTargetAmount()) >= 0, true);
    }
}
