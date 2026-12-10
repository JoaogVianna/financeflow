package com.financeflow.service;

import com.financeflow.dto.*;
import com.financeflow.entity.FinancialGoal;
import com.financeflow.entity.GoalContribution;
import com.financeflow.entity.User;
import com.financeflow.exception.InvalidRequestException;
import com.financeflow.exception.ResourceNotFoundException;
import com.financeflow.exception.UnauthorizedException;
import com.financeflow.repository.FinancialGoalRepository;
import com.financeflow.repository.GoalContributionRepository;
import com.financeflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class GoalService {
    private final FinancialGoalRepository goals;
    private final GoalContributionRepository contributions;
    private final UserRepository users;

    public GoalService(FinancialGoalRepository goals, GoalContributionRepository contributions, UserRepository users) {
        this.goals = goals; this.contributions = contributions; this.users = users;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> findAll(Long userId) {
        return goals.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream().map(this::response).toList();
    }

    @Transactional
    public GoalResponse create(Long userId, GoalRequest request) {
        User user = users.findById(userId).orElseThrow(() -> new UnauthorizedException("Usuário não encontrado"));
        FinancialGoal goal = goals.save(new FinancialGoal(user, request.name().trim(), clean(request.description()),
                request.targetAmount(), request.dueDate()));
        return GoalResponse.from(goal, BigDecimal.ZERO);
    }

    @Transactional
    public GoalResponse update(Long userId, Long id, GoalRequest request) {
        FinancialGoal goal = getLockedGoal(userId, id);
        BigDecimal current = contributions.sumByGoalId(id);
        if (request.targetAmount().compareTo(current) < 0) {
            throw new InvalidRequestException("O valor desejado não pode ficar abaixo do total já reservado");
        }
        goal.setName(request.name().trim()); goal.setDescription(clean(request.description()));
        goal.setTargetAmount(request.targetAmount()); goal.setDueDate(request.dueDate());
        return response(goals.save(goal));
    }

    @Transactional
    public void delete(Long userId, Long id) { goals.delete(getGoal(userId, id)); }

    @Transactional
    public GoalContributionResponse contribute(Long userId, Long goalId, GoalContributionRequest request) {
        FinancialGoal goal = getLockedGoal(userId, goalId);
        BigDecimal current = contributions.sumByGoalId(goalId);
        BigDecimal remaining = goal.getTargetAmount().subtract(current);
        if (remaining.signum() <= 0) throw new InvalidRequestException("Esta meta já foi concluída");
        if (request.amount().compareTo(remaining) > 0) {
            throw new InvalidRequestException("A contribuição não pode ultrapassar o valor restante da meta");
        }
        GoalContribution saved = contributions.save(new GoalContribution(goal, request.amount(),
                request.date() == null ? LocalDate.now() : request.date(), clean(request.note())));
        return GoalContributionResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<GoalContributionResponse> history(Long userId, Long goalId) {
        getGoal(userId, goalId);
        return contributions.findByGoalIdOrderByDateDescIdDesc(goalId).stream()
                .map(GoalContributionResponse::from).toList();
    }

    private GoalResponse response(FinancialGoal goal) {
        return GoalResponse.from(goal, contributions.sumByGoalId(goal.getId()));
    }
    private FinancialGoal getGoal(Long userId, Long goalId) {
        return goals.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meta não encontrada: " + goalId));
    }
    private FinancialGoal getLockedGoal(Long userId, Long goalId) {
        return goals.findForUpdateByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meta não encontrada: " + goalId));
    }
    private String clean(String text) { return text == null || text.isBlank() ? null : text.trim(); }
}
