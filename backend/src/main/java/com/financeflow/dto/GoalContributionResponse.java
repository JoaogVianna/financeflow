package com.financeflow.dto;

import com.financeflow.entity.GoalContribution;
import java.math.BigDecimal;
import java.time.LocalDate;

public record GoalContributionResponse(Long id, BigDecimal amount, LocalDate date, String note) {
    public static GoalContributionResponse from(GoalContribution contribution) {
        return new GoalContributionResponse(contribution.getId(), contribution.getAmount(),
                contribution.getDate(), contribution.getNote());
    }
}
