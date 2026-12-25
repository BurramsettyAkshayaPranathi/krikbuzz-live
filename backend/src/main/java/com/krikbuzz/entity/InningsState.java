package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "innings_states", uniqueConstraints = {
    @UniqueConstraint(name = "uq_innings_match_num", columnNames = {"match_id", "innings_number"})
})
public class InningsState {

    @Id
    private UUID id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(name = "batting_team", nullable = false, length = 80)
    private String battingTeam;

    @Column(name = "batting_short", nullable = false, length = 12)
    private String battingShort;

    @Column(name = "bowling_team", nullable = false, length = 80)
    private String bowlingTeam;

    @Column(name = "bowling_short", nullable = false, length = 12)
    private String bowlingShort;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns;

    @Column(nullable = false)
    private int wickets;

    @Column(name = "legal_balls", nullable = false)
    private int legalBalls;

    @Column(name = "extras_wide", nullable = false)
    private int extrasWide;

    @Column(name = "extras_no_ball", nullable = false)
    private int extrasNoBall;

    @Column(name = "extras_bye", nullable = false)
    private int extrasBye;

    @Column(name = "extras_leg_bye", nullable = false)
    private int extrasLegBye;

    @Column(name = "striker_name", nullable = false, length = 100)
    private String strikerName;

    @Column(name = "non_striker_name", nullable = false, length = 100)
    private String nonStrikerName;

    @Column(name = "bowler_name", nullable = false, length = 100)
    private String bowlerName;

    @Column(name = "next_batter_index", nullable = false)
    private int nextBatterIndex = 2;

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public InningsState() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getInningsNumber() { return inningsNumber; }
    public void setInningsNumber(int inningsNumber) { this.inningsNumber = inningsNumber; }
    public String getBattingTeam() { return battingTeam; }
    public void setBattingTeam(String battingTeam) { this.battingTeam = battingTeam; }
    public String getBattingShort() { return battingShort; }
    public void setBattingShort(String battingShort) { this.battingShort = battingShort; }
    public String getBowlingTeam() { return bowlingTeam; }
    public void setBowlingTeam(String bowlingTeam) { this.bowlingTeam = bowlingTeam; }
    public String getBowlingShort() { return bowlingShort; }
    public void setBowlingShort(String bowlingShort) { this.bowlingShort = bowlingShort; }
    public int getTotalRuns() { return totalRuns; }
    public void setTotalRuns(int totalRuns) { this.totalRuns = totalRuns; }
    public int getWickets() { return wickets; }
    public void setWickets(int wickets) { this.wickets = wickets; }
    public int getLegalBalls() { return legalBalls; }
    public void setLegalBalls(int legalBalls) { this.legalBalls = legalBalls; }
    public int getExtrasWide() { return extrasWide; }
    public void setExtrasWide(int extrasWide) { this.extrasWide = extrasWide; }
    public int getExtrasNoBall() { return extrasNoBall; }
    public void setExtrasNoBall(int extrasNoBall) { this.extrasNoBall = extrasNoBall; }
    public int getExtrasBye() { return extrasBye; }
    public void setExtrasBye(int extrasBye) { this.extrasBye = extrasBye; }
    public int getExtrasLegBye() { return extrasLegBye; }
    public void setExtrasLegBye(int extrasLegBye) { this.extrasLegBye = extrasLegBye; }
    public String getStrikerName() { return strikerName; }
    public void setStrikerName(String strikerName) { this.strikerName = strikerName; }
    public String getNonStrikerName() { return nonStrikerName; }
    public void setNonStrikerName(String nonStrikerName) { this.nonStrikerName = nonStrikerName; }
    public String getBowlerName() { return bowlerName; }
    public void setBowlerName(String bowlerName) { this.bowlerName = bowlerName; }
    public int getNextBatterIndex() { return nextBatterIndex; }
    public void setNextBatterIndex(int nextBatterIndex) { this.nextBatterIndex = nextBatterIndex; }
    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public int getTotalExtras() {
        return extrasWide + extrasNoBall + extrasBye + extrasLegBye;
    }
}
