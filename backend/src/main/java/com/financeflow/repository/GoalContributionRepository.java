package com.financeflow.repository;

import com.financeflow.entity.GoalContribution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface GoalContributionRepository extends JpaRepository<GoalContribution, Long> {
    @Query("select coalesce(sum(c.amount), 0) from GoalContribution c where c.goal.id = :goalId")
    BigDecimal sumByGoalId(@Param("goalId") Long goalId);
    List<GoalContribution> findByGoalIdOrderByDateDescIdDesc(Long goalId);
}
