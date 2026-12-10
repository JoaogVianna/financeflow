package com.financeflow.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "goal_contributions")
public class GoalContribution {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "goal_id", nullable = false)
    private FinancialGoal goal;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;
    @Column(name = "contribution_date", nullable = false)
    private LocalDate date;
    @Column(length = 255)
    private String note;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected GoalContribution() { }
    public GoalContribution(FinancialGoal goal, BigDecimal amount, LocalDate date, String note) {
        this.goal = goal; this.amount = amount; this.date = date; this.note = note; this.createdAt = Instant.now();
    }
    public Long getId() { return id; }
    public FinancialGoal getGoal() { return goal; }
    public BigDecimal getAmount() { return amount; }
    public LocalDate getDate() { return date; }
    public String getNote() { return note; }
}
