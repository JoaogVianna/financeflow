package com.financeflow.service;

import com.financeflow.dto.CategorySummary;
import com.financeflow.dto.CategoryTotalRow;
import com.financeflow.dto.MonthlyReportResponse;
import com.financeflow.dto.MonthSummary;
import com.financeflow.dto.PeriodReportResponse;
import com.financeflow.entity.TransactionType;
import com.financeflow.exception.InvalidRequestException;
import com.financeflow.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.util.HashMap;

@Service
public class ReportService {

    private final TransactionRepository transactionRepository;

    public ReportService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    public MonthlyReportResponse monthly(Long userId, Integer year, Integer month) {
        YearMonth now = YearMonth.now();
        int y = year != null ? year : now.getYear();
        int m = month != null ? month : now.getMonthValue();

        if (m < 1 || m > 12) {
            throw new InvalidRequestException("O mês deve estar entre 1 e 12");
        }
        if (y < 1900 || y > 9999) {
            throw new InvalidRequestException("Ano inválido");
        }

        YearMonth yearMonth = YearMonth.of(y, m);
        LocalDate start = yearMonth.atDay(1);
        LocalDate end = yearMonth.atEndOfMonth();

        PeriodReportResponse report = period(userId, start, end);
        return new MonthlyReportResponse(y, m, start, end,
                report.totalIncome(), report.totalExpense(), report.balance(), report.categories());
    }

    public PeriodReportResponse period(Long userId, LocalDate start, LocalDate end) {
        validatePeriod(start, end);

        // O banco devolve uma linha por (categoria, tipo); aqui juntamos receita e despesa
        // da mesma categoria numa linha só.
        Map<Long, CategoryAcc> byCategory = new LinkedHashMap<>();
        for (CategoryTotalRow row : transactionRepository.totalsByCategory(userId, start, end)) {
            CategoryAcc acc = byCategory.computeIfAbsent(
                    row.categoryId(), id -> new CategoryAcc(id, row.categoryName()));
            if (row.type() == TransactionType.INCOME) {
                acc.income = row.total();
            } else {
                acc.expense = row.total();
            }
        }

        List<CategorySummary> categories = byCategory.values().stream()
                .map(a -> new CategorySummary(a.id, a.name, a.income, a.expense, a.income.subtract(a.expense)))
                .toList();

        BigDecimal totalIncome = categories.stream()
                .map(CategorySummary::income).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalExpense = categories.stream()
                .map(CategorySummary::expense).reduce(BigDecimal.ZERO, BigDecimal::add);

        return new PeriodReportResponse(start, end,
                totalIncome, totalExpense, totalIncome.subtract(totalExpense), categories);
    }

    public List<MonthSummary> history(Long userId, YearMonth start, YearMonth end) {
        if (start == null || end == null || start.isAfter(end)) {
            throw new InvalidRequestException("Informe um intervalo mensal válido");
        }
        if (start.plusMonths(119).isBefore(end)) {
            throw new InvalidRequestException("O histórico pode abranger no máximo 120 meses");
        }
        LocalDate from = start.atDay(1);
        LocalDate through = end.atEndOfMonth();
        Map<YearMonth, MonthSummary> totals = new HashMap<>();
        for (var row : transactionRepository.monthlyTotals(userId, from, through)) {
            YearMonth month = YearMonth.from(row.getMonthStart());
            BigDecimal income = row.getIncome() == null ? BigDecimal.ZERO : row.getIncome();
            BigDecimal expense = row.getExpense() == null ? BigDecimal.ZERO : row.getExpense();
            totals.put(month, new MonthSummary(month, income, expense, income.subtract(expense)));
        }
        List<MonthSummary> result = new ArrayList<>();
        for (YearMonth month = start; !month.isAfter(end); month = month.plusMonths(1)) {
            result.add(totals.getOrDefault(month,
                    new MonthSummary(month, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO)));
        }
        return result;
    }

    private void validatePeriod(LocalDate start, LocalDate end) {
        if (start == null || end == null || start.isAfter(end)) {
            throw new InvalidRequestException("A data inicial não pode ser depois da data final");
        }
    }

    private static class CategoryAcc {
        final Long id;
        final String name;
        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;

        CategoryAcc(Long id, String name) {
            this.id = id;
            this.name = name;
        }
    }
}
