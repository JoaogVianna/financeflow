package com.financeflow.controller;

import com.financeflow.dto.BudgetRequest;
import com.financeflow.dto.BudgetResponse;
import com.financeflow.security.CurrentUser;
import com.financeflow.service.BudgetService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@SecurityRequirement(name = "bearerAuth")
public class BudgetController {
    private final BudgetService budgets;
    public BudgetController(BudgetService budgets) { this.budgets = budgets; }

    @GetMapping
    public List<BudgetResponse> findByMonth(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month) {
        return budgets.findByMonth(CurrentUser.id(jwt), month);
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public BudgetResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BudgetRequest request) {
        return budgets.create(CurrentUser.id(jwt), request);
    }
    @PutMapping("/{id}")
    public BudgetResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                 @Valid @RequestBody BudgetRequest request) {
        return budgets.update(CurrentUser.id(jwt), id, request);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        budgets.delete(CurrentUser.id(jwt), id);
    }
}
