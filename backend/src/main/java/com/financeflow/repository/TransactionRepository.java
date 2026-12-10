package com.financeflow.repository;

import com.financeflow.dto.CategoryTotalRow;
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
              and (:startDate is null or t.date >= :startDate)
              and (:endDate is null or t.date <= :endDate)
              and (:categoryId is null or t.category.id = :categoryId)
            """,
            countQuery = """
            select count(t) from Transaction t
            where t.user.id = :userId
              and (:startDate is null or t.date >= :startDate)
              and (:endDate is null or t.date <= :endDate)
              and (:categoryId is null or t.category.id = :categoryId)
            """)
    Page<Transaction> search(@Param("userId") Long userId,
                             @Param("startDate") LocalDate startDate,
                             @Param("endDate") LocalDate endDate,
                             @Param("categoryId") Long categoryId,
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
}
