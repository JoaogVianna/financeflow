package com.financeflow.service;

import com.financeflow.dto.CategoryTotalRow;
import com.financeflow.entity.TransactionType;
import com.financeflow.repository.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {
    @Mock TransactionRepository transactions;
    @InjectMocks ReportService reports;

    @Test
    void sumsIncomeAndExpensesByCategoryAndMonth() {
        when(transactions.totalsByCategory(41L, java.time.LocalDate.of(2026, 2, 1), java.time.LocalDate.of(2026, 2, 28)))
                .thenReturn(List.of(
                        new CategoryTotalRow(7L, "Casa", TransactionType.INCOME, new BigDecimal("1200.00")),
                        new CategoryTotalRow(7L, "Casa", TransactionType.EXPENSE, new BigDecimal("350.25"))));

        var response = reports.monthly(41L, 2026, 2);

        assertThat(response.totalIncome()).isEqualByComparingTo("1200.00");
        assertThat(response.totalExpense()).isEqualByComparingTo("350.25");
        assertThat(response.balance()).isEqualByComparingTo("849.75");
        assertThat(response.categories()).hasSize(1);
        assertThat(response.categories().getFirst().balance()).isEqualByComparingTo("849.75");
    }
}
