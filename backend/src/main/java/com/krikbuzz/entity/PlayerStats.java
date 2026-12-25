package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "player_stats", uniqueConstraints = {
    @UniqueConstraint(name = "uq_player_stats", columnNames = {"match_id", "innings_number", "player_name"})
})
public class PlayerStats {

    @Id
    private UUID id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(name = "innings_number", nullable = false)
    private int inningsNumber;

    @Column(name = "team_name", nullable = false, length = 80)
    private String teamName;

    @Column(name = "player_name", nullable = false, length = 100)
    private String playerName;

    @Column(name = "batting_order", nullable = false)
    private int battingOrder;

    @Column(name = "bat_runs", nullable = false)
    private int batRuns;

    @Column(name = "balls_faced", nullable = false)
    private int ballsFaced;

    @Column(nullable = false)
    private int fours;

    @Column(nullable = false)
    private int sixes;

    @Column(name = "is_out", nullable = false)
    private boolean out;

    @Column(name = "dismissal_text", length = 120)
    private String dismissalText;

    @Column(name = "bowl_legal_balls", nullable = false)
    private int bowlLegalBalls;

    @Column(name = "bowl_runs_conceded", nullable = false)
    private int bowlRunsConceded;

    @Column(name = "bowl_wickets", nullable = false)
    private int bowlWickets;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public PlayerStats() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getInningsNumber() { return inningsNumber; }
    public void setInningsNumber(int inningsNumber) { this.inningsNumber = inningsNumber; }
    public String getTeamName() { return teamName; }
    public void setTeamName(String teamName) { this.teamName = teamName; }
    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }
    public int getBattingOrder() { return battingOrder; }
    public void setBattingOrder(int battingOrder) { this.battingOrder = battingOrder; }
    public int getBatRuns() { return batRuns; }
    public void setBatRuns(int batRuns) { this.batRuns = batRuns; }
    public int getBallsFaced() { return ballsFaced; }
    public void setBallsFaced(int ballsFaced) { this.ballsFaced = ballsFaced; }
    public int getFours() { return fours; }
    public void setFours(int fours) { this.fours = fours; }
    public int getSixes() { return sixes; }
    public void setSixes(int sixes) { this.sixes = sixes; }
    public boolean isOut() { return out; }
    public void setOut(boolean out) { this.out = out; }
    public String getDismissalText() { return dismissalText; }
    public void setDismissalText(String dismissalText) { this.dismissalText = dismissalText; }
    public int getBowlLegalBalls() { return bowlLegalBalls; }
    public void setBowlLegalBalls(int bowlLegalBalls) { this.bowlLegalBalls = bowlLegalBalls; }
    public int getBowlRunsConceded() { return bowlRunsConceded; }
    public void setBowlRunsConceded(int bowlRunsConceded) { this.bowlRunsConceded = bowlRunsConceded; }
    public int getBowlWickets() { return bowlWickets; }
    public void setBowlWickets(int bowlWickets) { this.bowlWickets = bowlWickets; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
