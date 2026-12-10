package com.financeflow.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "monthly_budgets", uniqueConstraints = @UniqueConstraint(
        name = "uk_monthly_budgets_user_category_month", columnNames = {"user_id", "category_id", "budget_month"}))
public class MonthlyBudget {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;
    @Column(name = "budget_month", nullable = false)
    private LocalDate month;
    @Column(name = "limit_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal limitAmount;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected MonthlyBudget() { }
    public MonthlyBudget(User user, Category category, LocalDate month, BigDecimal limitAmount) {
        this.user = user; this.category = category; this.month = month;
        this.limitAmount = limitAmount; this.createdAt = Instant.now();
    }
    public Long getId() { return id; }
    public User getUser() { return user; }
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public LocalDate getMonth() { return month; }
    public void setMonth(LocalDate month) { this.month = month; }
    public BigDecimal getLimitAmount() { return limitAmount; }
    public void setLimitAmount(BigDecimal limitAmount) { this.limitAmount = limitAmount; }
    public Instant getCreatedAt() { return createdAt; }
}
