package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "series_name", nullable = false, length = 160)
    private String seriesName;

    @Column(nullable = false, length = 20)
    private String format = "T20";

    @Column(nullable = false, length = 160)
    private String venue;

    @Column(name = "team_a", nullable = false, length = 80)
    private String teamA;

    @Column(name = "team_a_short", nullable = false, length = 12)
    private String teamAShort;

    @Column(name = "team_b", nullable = false, length = 80)
    private String teamB;

    @Column(name = "team_b_short", nullable = false, length = 12)
    private String teamBShort;

    @Column(name = "total_overs", nullable = false)
    private int totalOvers = 20;

    @Column(nullable = false, length = 30)
    private String status = "LIVE";

    @Column(name = "toss_summary", nullable = false, length = 200)
    private String tossSummary;

    @Column(name = "current_innings", nullable = false)
    private int currentInnings = 1;

    @Column(name = "target_runs")
    private Integer targetRuns;

    @Column(name = "last_seq", nullable = false)
    private int lastSeq = 0;

    @Column(name = "result_summary", length = 240)
    private String resultSummary;

    @Column(name = "match_cycle", nullable = false)
    private int matchCycle = 1;

    @Column(name = "data_source", nullable = false, length = 20)
    private String dataSource = "DEMO";

    @Column(name = "bbb_enabled", nullable = false)
    private boolean bbbEnabled = true;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Match() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSeriesName() { return seriesName; }
    public void setSeriesName(String seriesName) { this.seriesName = seriesName; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public String getTeamA() { return teamA; }
    public void setTeamA(String teamA) { this.teamA = teamA; }
    public String getTeamAShort() { return teamAShort; }
    public void setTeamAShort(String teamAShort) { this.teamAShort = teamAShort; }
    public String getTeamB() { return teamB; }
    public void setTeamB(String teamB) { this.teamB = teamB; }
    public String getTeamBShort() { return teamBShort; }
    public void setTeamBShort(String teamBShort) { this.teamBShort = teamBShort; }
    public int getTotalOvers() { return totalOvers; }
    public void setTotalOvers(int totalOvers) { this.totalOvers = totalOvers; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getTossSummary() { return tossSummary; }
    public void setTossSummary(String tossSummary) { this.tossSummary = tossSummary; }
    public int getCurrentInnings() { return currentInnings; }
    public void setCurrentInnings(int currentInnings) { this.currentInnings = currentInnings; }
    public Integer getTargetRuns() { return targetRuns; }
    public void setTargetRuns(Integer targetRuns) { this.targetRuns = targetRuns; }
    public int getLastSeq() { return lastSeq; }
    public void setLastSeq(int lastSeq) { this.lastSeq = lastSeq; }
    public String getResultSummary() { return resultSummary; }
    public void setResultSummary(String resultSummary) { this.resultSummary = resultSummary; }
    public int getMatchCycle() { return matchCycle; }
    public void setMatchCycle(int matchCycle) { this.matchCycle = matchCycle; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public boolean isBbbEnabled() { return bbbEnabled; }
    public void setBbbEnabled(boolean bbbEnabled) { this.bbbEnabled = bbbEnabled; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
