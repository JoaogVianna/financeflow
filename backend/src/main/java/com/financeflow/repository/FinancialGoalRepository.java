package com.financeflow.repository;

import com.financeflow.entity.FinancialGoal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

public interface FinancialGoalRepository extends JpaRepository<FinancialGoal, Long> {
    List<FinancialGoal> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);
    Optional<FinancialGoal> findByIdAndUserId(Long id, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select goal from FinancialGoal goal where goal.id = :goalId and goal.user.id = :userId")
    Optional<FinancialGoal> findForUpdateByIdAndUserId(@Param("goalId") Long goalId, @Param("userId") Long userId);
}
