package com.financeflow.repository;

import com.financeflow.dto.CategoryTotalRow;
import com.financeflow.dto.CategoryExpenseTotal;
import com.financeflow.entity.Transaction;
import com.financeflow.entity.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    boolean existsByCategoryId(Long categoryId);

    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = "category")
    @Query(value = """
            select t from Transaction t
            where t.user.id = :userId
              and t.date >= :startDate and t.date <= :endDate
              and (:filterCategory = false or t.category.id = :categoryId)
              and (:query = '' or lower(t.description) like lower(concat('%', :query, '%')))
              and (:filterType = false or t.type = :transactionType)
              and (:filterMinAmount = false or t.amount >= :minAmount)
              and (:filterMaxAmount = false or t.amount <= :maxAmount)
            """,
            countQuery = """
            select count(t) from Transaction t
            where t.user.id = :userId
              and t.date >= :startDate and t.date <= :endDate
              and (:filterCategory = false or t.category.id = :categoryId)
              and (:query = '' or lower(t.description) like lower(concat('%', :query, '%')))
              and (:filterType = false or t.type = :transactionType)
              and (:filterMinAmount = false or t.amount >= :minAmount)
              and (:filterMaxAmount = false or t.amount <= :maxAmount)
            """)
    Page<Transaction> search(@Param("userId") Long userId,
                             @Param("startDate") LocalDate startDate,
                             @Param("endDate") LocalDate endDate,
                             @Param("categoryId") Long categoryId,
                             @Param("filterCategory") boolean filterCategory,
                             @Param("query") String query,
                             @Param("transactionType") TransactionType transactionType,
                             @Param("filterType") boolean filterType,
                             @Param("minAmount") BigDecimal minAmount,
                             @Param("filterMinAmount") boolean filterMinAmount,
                             @Param("maxAmount") BigDecimal maxAmount,
                             @Param("filterMaxAmount") boolean filterMaxAmount,
                             Pageable pageable);

    @Query("""
            select sum(t.amount) from Transaction t
            where t.user.id = :userId
              and t.type = :transactionType
              and t.date between :startDate and :endDate
            """)
    BigDecimal sumByTypeAndPeriod(@Param("userId") Long userId,
                                  @Param("transactionType") TransactionType transactionType,
                                  @Param("startDate") LocalDate startDate,
                                  @Param("endDate") LocalDate endDate);

    // Agrupa no banco: uma linha por (categoria, tipo) com a soma dos valores no período.
    @Query("""
            select new com.financeflow.dto.CategoryTotalRow(c.id, c.name, t.type, sum(t.amount))
            from Transaction t join t.category c
            where t.user.id = :userId
              and t.date between :startDate and :endDate
            group by c.id, c.name, t.type
            order by c.name, t.type
            """)
    List<CategoryTotalRow> totalsByCategory(@Param("userId") Long userId,
                                            @Param("startDate") LocalDate startDate,
                                            @Param("endDate") LocalDate endDate);

    @Query(value = """
            select date_trunc('month', transaction_date)::date as "monthStart",
                   coalesce(sum(case when type = 'INCOME' then amount else 0 end), 0) as income,
                   coalesce(sum(case when type = 'EXPENSE' then amount else 0 end), 0) as expense
            from transactions
            where user_id = :userId and transaction_date between :startDate and :endDate
            group by date_trunc('month', transaction_date)
            order by date_trunc('month', transaction_date)
            """, nativeQuery = true)
    List<MonthlyTotalsProjection> monthlyTotals(@Param("userId") Long userId,
                                                @Param("startDate") LocalDate startDate,
                                                @Param("endDate") LocalDate endDate);

    @Query("select new com.financeflow.dto.CategoryExpenseTotal(t.category.id, sum(t.amount)) from Transaction t " +
            "where t.user.id = :userId and t.type = com.financeflow.entity.TransactionType.EXPENSE " +
            "and t.date between :startDate and :endDate group by t.category.id")
    List<CategoryExpenseTotal> expensesByCategory(@Param("userId") Long userId,
                                                   @Param("startDate") LocalDate startDate,
                                                   @Param("endDate") LocalDate endDate);
}
