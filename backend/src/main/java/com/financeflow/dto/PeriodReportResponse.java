package com.financeflow.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PeriodReportResponse(LocalDate startDate, LocalDate endDate,
                                   BigDecimal totalIncome, BigDecimal totalExpense,
                                   BigDecimal balance, List<CategorySummary> categories) {
}
