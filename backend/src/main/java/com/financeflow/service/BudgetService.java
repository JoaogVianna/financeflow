package com.financeflow.service;

import com.financeflow.dto.BudgetRequest;
import com.financeflow.dto.BudgetResponse;
import com.financeflow.dto.CategoryExpenseTotal;
import com.financeflow.entity.Category;
import com.financeflow.entity.MonthlyBudget;
import com.financeflow.entity.User;
import com.financeflow.exception.ConflictException;
import com.financeflow.exception.ResourceNotFoundException;
import com.financeflow.exception.UnauthorizedException;
import com.financeflow.repository.CategoryRepository;
import com.financeflow.repository.MonthlyBudgetRepository;
import com.financeflow.repository.TransactionRepository;
import com.financeflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BudgetService {
    private final MonthlyBudgetRepository budgets;
    private final TransactionRepository transactions;
    private final CategoryRepository categories;
    private final UserRepository users;

    public BudgetService(MonthlyBudgetRepository budgets, TransactionRepository transactions,
                         CategoryRepository categories, UserRepository users) {
        this.budgets = budgets; this.transactions = transactions; this.categories = categories; this.users = users;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> findByMonth(Long userId, YearMonth requestedMonth) {
        YearMonth month = requestedMonth == null ? YearMonth.now() : requestedMonth;
        LocalDate start = month.atDay(1), end = month.atEndOfMonth();
        Map<Long, BigDecimal> spent = spentByCategory(userId, start, end);
        return budgets.findByUserIdAndMonthOrderByCategoryName(userId, start).stream()
                .map(b -> BudgetResponse.from(b, spent.getOrDefault(b.getCategory().getId(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional
    public BudgetResponse create(Long userId, BudgetRequest request) {
        Category category = getCategory(userId, request.categoryId());
        LocalDate month = request.month().atDay(1);
        if (budgets.existsByUserIdAndCategoryIdAndMonth(userId, category.getId(), month)) {
            throw new ConflictException("Já existe orçamento para esta categoria neste mês");
        }
        User user = users.findById(userId).orElseThrow(() -> new UnauthorizedException("Usuário não encontrado"));
        return current(budgets.save(new MonthlyBudget(user, category, month, request.limitAmount())));
    }

    @Transactional
    public BudgetResponse update(Long userId, Long id, BudgetRequest request) {
        MonthlyBudget budget = getBudget(userId, id);
        Category category = getCategory(userId, request.categoryId());
        LocalDate month = request.month().atDay(1);
        if (budgets.existsByUserIdAndCategoryIdAndMonthAndIdNot(userId, category.getId(), month, id)) {
            throw new ConflictException("Já existe orçamento para esta categoria neste mês");
        }
        budget.setCategory(category); budget.setMonth(month); budget.setLimitAmount(request.limitAmount());
        return current(budgets.save(budget));
    }

    @Transactional
    public void delete(Long userId, Long id) { budgets.delete(getBudget(userId, id)); }

    private BudgetResponse current(MonthlyBudget budget) {
        YearMonth month = YearMonth.from(budget.getMonth());
        BigDecimal spent = spentByCategory(budget.getUser().getId(), month.atDay(1), month.atEndOfMonth())
                .getOrDefault(budget.getCategory().getId(), BigDecimal.ZERO);
        return BudgetResponse.from(budget, spent);
    }
    private Map<Long, BigDecimal> spentByCategory(Long userId, LocalDate start, LocalDate end) {
        Map<Long, BigDecimal> result = new HashMap<>();
        for (CategoryExpenseTotal total : transactions.expensesByCategory(userId, start, end)) {
            result.put(total.categoryId(), total.amount());
        }
        return result;
    }
    private Category getCategory(Long userId, Long categoryId) {
        return categories.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada: " + categoryId));
    }
    private MonthlyBudget getBudget(Long userId, Long id) {
        return budgets.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Orçamento não encontrado: " + id));
    }
}
