package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ball_deliveries", uniqueConstraints = {
    @UniqueConstraint(name = "uq_ball_match_seq", columnNames = {"match_id", "seq"})
})
public class BallDelivery {

    @Id
    private UUID id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int seq;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_number", nullable = false)
    private int overNumber;

    @Column(name = "ball_in_over", nullable = false)
    private int ballInOver;

    @Column(name = "legal_ball", nullable = false)
    private boolean legalBall;

    @Column(name = "extra_type", nullable = false, length = 20)
    private String extraType = "NONE";

    @Column(name = "runs_off_bat", nullable = false)
    private int runsOffBat;

    @Column(name = "extras_runs", nullable = false)
    private int extrasRuns;

    @Column(name = "total_ball_runs", nullable = false)
    private int totalBallRuns;

    @Column(nullable = false)
    private boolean wicket;

    @Column(name = "wicket_type", length = 40)
    private String wicketType;

    @Column(name = "dismissed_batter", length = 100)
    private String dismissedBatter;

    @Column(name = "batter_name", nullable = false, length = 100)
    private String batterName;

    @Column(name = "non_striker_name", nullable = false, length = 100)
    private String nonStrikerName;

    @Column(name = "bowler_name", nullable = false, length = 100)
    private String bowlerName;

    @Column(name = "batting_team", nullable = false, length = 80)
    private String battingTeam;

    @Column(name = "bowling_team", nullable = false, length = 80)
    private String bowlingTeam;

    @Column(name = "score_runs", nullable = false)
    private int scoreRuns;

    @Column(name = "score_wickets", nullable = false)
    private int scoreWickets;

    @Column(name = "legal_balls_total", nullable = false)
    private int legalBallsTotal;

    @Column(name = "overs_display", nullable = false, length = 16)
    private String oversDisplay;

    @Column(name = "run_rate", nullable = false)
    private double runRate;

    @Column(name = "event_label", nullable = false, length = 20)
    private String eventLabel;

    @Column(nullable = false, length = 280)
    private String description;

    @Column(name = "innings_completed", nullable = false)
    private boolean inningsCompleted;

    @Column(name = "match_completed", nullable = false)
    private boolean matchCompleted;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public BallDelivery() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getSeq() { return seq; }
    public void setSeq(int seq) { this.seq = seq; }
    public int getInnings() { return innings; }
    public void setInnings(int innings) { this.innings = innings; }
    public int getOverNumber() { return overNumber; }
    public void setOverNumber(int overNumber) { this.overNumber = overNumber; }
    public int getBallInOver() { return ballInOver; }
    public void setBallInOver(int ballInOver) { this.ballInOver = ballInOver; }
    public boolean isLegalBall() { return legalBall; }
    public void setLegalBall(boolean legalBall) { this.legalBall = legalBall; }
    public String getExtraType() { return extraType; }
    public void setExtraType(String extraType) { this.extraType = extraType; }
    public int getRunsOffBat() { return runsOffBat; }
    public void setRunsOffBat(int runsOffBat) { this.runsOffBat = runsOffBat; }
    public int getExtrasRuns() { return extrasRuns; }
    public void setExtrasRuns(int extrasRuns) { this.extrasRuns = extrasRuns; }
    public int getTotalBallRuns() { return totalBallRuns; }
    public void setTotalBallRuns(int totalBallRuns) { this.totalBallRuns = totalBallRuns; }
    public boolean isWicket() { return wicket; }
    public void setWicket(boolean wicket) { this.wicket = wicket; }
    public String getWicketType() { return wicketType; }
    public void setWicketType(String wicketType) { this.wicketType = wicketType; }
    public String getDismissedBatter() { return dismissedBatter; }
    public void setDismissedBatter(String dismissedBatter) { this.dismissedBatter = dismissedBatter; }
    public String getBatterName() { return batterName; }
    public void setBatterName(String batterName) { this.batterName = batterName; }
    public String getNonStrikerName() { return nonStrikerName; }
    public void setNonStrikerName(String nonStrikerName) { this.nonStrikerName = nonStrikerName; }
    public String getBowlerName() { return bowlerName; }
    public void setBowlerName(String bowlerName) { this.bowlerName = bowlerName; }
    public String getBattingTeam() { return battingTeam; }
    public void setBattingTeam(String battingTeam) { this.battingTeam = battingTeam; }
    public String getBowlingTeam() { return bowlingTeam; }
    public void setBowlingTeam(String bowlingTeam) { this.bowlingTeam = bowlingTeam; }
    public int getScoreRuns() { return scoreRuns; }
    public void setScoreRuns(int scoreRuns) { this.scoreRuns = scoreRuns; }
    public int getScoreWickets() { return scoreWickets; }
    public void setScoreWickets(int scoreWickets) { this.scoreWickets = scoreWickets; }
    public int getLegalBallsTotal() { return legalBallsTotal; }
    public void setLegalBallsTotal(int legalBallsTotal) { this.legalBallsTotal = legalBallsTotal; }
    public String getOversDisplay() { return oversDisplay; }
    public void setOversDisplay(String oversDisplay) { this.oversDisplay = oversDisplay; }
    public double getRunRate() { return runRate; }
    public void setRunRate(double runRate) { this.runRate = runRate; }
    public String getEventLabel() { return eventLabel; }
    public void setEventLabel(String eventLabel) { this.eventLabel = eventLabel; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public boolean isInningsCompleted() { return inningsCompleted; }
    public void setInningsCompleted(boolean inningsCompleted) { this.inningsCompleted = inningsCompleted; }
    public boolean isMatchCompleted() { return matchCompleted; }
    public void setMatchCompleted(boolean matchCompleted) { this.matchCompleted = matchCompleted; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
