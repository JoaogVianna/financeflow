package com.financeflow.controller;

import com.financeflow.dto.*;
import com.financeflow.security.CurrentUser;
import com.financeflow.service.GoalService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/goals")
@SecurityRequirement(name = "bearerAuth")
public class GoalController {
    private final GoalService goals;
    public GoalController(GoalService goals) { this.goals = goals; }

    @GetMapping
    public List<GoalResponse> findAll(@AuthenticationPrincipal Jwt jwt) {
        return goals.findAll(CurrentUser.id(jwt));
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody GoalRequest request) {
        return goals.create(CurrentUser.id(jwt), request);
    }
    @PutMapping("/{id}")
    public GoalResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                               @Valid @RequestBody GoalRequest request) {
        return goals.update(CurrentUser.id(jwt), id, request);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        goals.delete(CurrentUser.id(jwt), id);
    }
    @PostMapping("/{id}/contributions") @ResponseStatus(HttpStatus.CREATED)
    public GoalContributionResponse contribute(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @Valid @RequestBody GoalContributionRequest request) {
        return goals.contribute(CurrentUser.id(jwt), id, request);
    }
    @GetMapping("/{id}/contributions")
    public List<GoalContributionResponse> history(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return goals.history(CurrentUser.id(jwt), id);
    }
}
