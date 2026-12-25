package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_commentary", uniqueConstraints = {
    @UniqueConstraint(name = "uq_commentary_match_seq", columnNames = {"match_id", "ball_seq"})
})
public class AiCommentary {

    @Id
    private UUID id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(name = "ball_seq", nullable = false)
    private int ballSeq;

    @Column(name = "line_text", nullable = false, length = 400)
    private String lineText;

    @Column(nullable = false, length = 20)
    private String source = "FALLBACK";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public AiCommentary() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getBallSeq() { return ballSeq; }
    public void setBallSeq(int ballSeq) { this.ballSeq = ballSeq; }
    public String getLineText() { return lineText; }
    public void setLineText(String lineText) { this.lineText = lineText; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
