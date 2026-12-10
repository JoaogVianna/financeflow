package com.financeflow.repository;

import com.financeflow.entity.MonthlyBudget;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MonthlyBudgetRepository extends JpaRepository<MonthlyBudget, Long> {
    @EntityGraph(attributePaths = "category")
    List<MonthlyBudget> findByUserIdAndMonthOrderByCategoryName(Long userId, LocalDate month);
    Optional<MonthlyBudget> findByIdAndUserId(Long id, Long userId);
    boolean existsByUserIdAndCategoryIdAndMonth(Long userId, Long categoryId, LocalDate month);
    boolean existsByUserIdAndCategoryIdAndMonthAndIdNot(Long userId, Long categoryId, LocalDate month, Long id);
}
