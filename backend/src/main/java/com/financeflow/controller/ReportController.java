package com.financeflow.controller;

import com.financeflow.dto.MonthlyReportResponse;
import com.financeflow.dto.MonthSummary;
import com.financeflow.dto.PeriodReportResponse;
import com.financeflow.security.CurrentUser;
import com.financeflow.service.ReportService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@SecurityRequirement(name = "bearerAuth")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    // Sem year/month, usa o mês atual.
    @GetMapping("/monthly")
    public MonthlyReportResponse monthly(@AuthenticationPrincipal Jwt jwt,
                                         @RequestParam(required = false) Integer year,
                                         @RequestParam(required = false) Integer month) {
        return reportService.monthly(CurrentUser.id(jwt), year, month);
    }

    @GetMapping("/period")
    public PeriodReportResponse period(@AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.period(CurrentUser.id(jwt), startDate, endDate);
    }

    @GetMapping("/history")
    public List<MonthSummary> history(@AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth startMonth,
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth endMonth) {
        return reportService.history(CurrentUser.id(jwt), startMonth, endMonth);
    }
}
