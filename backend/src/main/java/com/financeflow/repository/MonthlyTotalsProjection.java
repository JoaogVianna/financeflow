package com.financeflow.repository;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface MonthlyTotalsProjection {
    LocalDate getMonthStart();
    BigDecimal getIncome();
    BigDecimal getExpense();
}
