package com.krikbuzz.ai;

import com.krikbuzz.entity.AiCommentary;
import com.krikbuzz.entity.BallDelivery;
import com.krikbuzz.repository.AiCommentaryRepository;
import com.krikbuzz.service.MatchEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Generates ONE line of grounded AI commentary asynchronously for every ball.
 * Never blocks live ball persistence or WebSocket broadcast.
 */
@Service
public class CommentaryService {
    private static final Logger log = LoggerFactory.getLogger(CommentaryService.class);

    private static final String SYSTEM_PROMPT = """
            You are a crisp, authentic cricket commentator.
            Write EXACTLY ONE energetic broadcast line (max 22 words) describing ONLY the ball data provided.
            NEVER invent stats, player histories, weather, stadium crowd anecdotes, or events not present in the ball data.
            Return plain text only without quotes or prefixes.
            """;

    private final GeminiClient geminiClient;
    private final AiCommentaryRepository commentaryRepository;
    private final MatchEventPublisher eventPublisher;

    public CommentaryService(GeminiClient geminiClient,
                             AiCommentaryRepository commentaryRepository,
                             MatchEventPublisher eventPublisher) {
        this.geminiClient = geminiClient;
        this.commentaryRepository = commentaryRepository;
        this.eventPublisher = eventPublisher;
    }

    @Async("aiExecutor")
    @Transactional
    public void generateAndPublishAsync(BallDelivery ball) {
        try {
            if (commentaryRepository.findByMatchIdAndBallSeq(ball.getMatchId(), ball.getSeq()).isPresent()) {
                return;
            }

            String ballDataPrompt = String.format(
                    "Innings %d, Over %s (ball %d of over): Bowler=%s, Batter=%s, ExtraType=%s, RunsOffBat=%d, Extras=%d, TotalBallRuns=%d, Wicket=%s, WicketType=%s, ScoreAfter=%d/%d (%s ov, RR %.2f). Event=%s.",
                    ball.getInnings(), ball.getOversDisplay(), ball.getBallInOver(),
                    ball.getBowlerName(), ball.getBatterName(), ball.getExtraType(),
                    ball.getRunsOffBat(), ball.getExtrasRuns(), ball.getTotalBallRuns(),
                    ball.isWicket(), ball.getWicketType() == null ? "NONE" : ball.getWicketType(),
                    ball.getScoreRuns(), ball.getScoreWickets(), ball.getOversDisplay(),
                    ball.getRunRate(), ball.getEventLabel()
            );

            Optional<String> aiLine = geminiClient.generate(SYSTEM_PROMPT, ballDataPrompt, 0.4, 60);
            String source = aiLine.isPresent() ? "GEMINI" : "FALLBACK";
            String text = sanitizeOneLine(aiLine.orElseGet(() -> fallbackCommentary(ball)));

            AiCommentary record = new AiCommentary();
            record.setId(UUID.randomUUID());
            record.setMatchId(ball.getMatchId());
            record.setBallSeq(ball.getSeq());
            record.setLineText(text);
            record.setSource(source);
            record.setCreatedAt(Instant.now());
            commentaryRepository.save(record);

            Map<String, Object> wsMsg = new LinkedHashMap<>();
            wsMsg.put("type", "commentary");
            wsMsg.put("matchId", ball.getMatchId());
            wsMsg.put("seq", ball.getSeq());
            wsMsg.put("text", text);
            wsMsg.put("source", source);
            eventPublisher.publishEvent(ball.getMatchId(), wsMsg);
        } catch (Exception e) {
            log.warn("Async commentary generation failed for seq {}: {}", ball.getSeq(), e.getMessage());
        }
    }

    public static String fallbackCommentary(BallDelivery b) {
        if (b.isWicket()) {
            return String.format("OUT! %s strikes and removes %s (%s) — %s %d/%d (%s).",
                    b.getBowlerName(),
                    b.getDismissedBatter() != null ? b.getDismissedBatter() : b.getBatterName(),
                    b.getWicketType() != null ? b.getWicketType().replace('_', ' ').toLowerCase() : "wicket",
                    b.getBattingTeam(), b.getScoreRuns(), b.getScoreWickets(), b.getOversDisplay());
        }
        return switch (b.getExtraType()) {
            case "WIDE" -> String.format("Wide ball from %s to %s; %d extra run%s added to the total.",
                    b.getBowlerName(), b.getBatterName(), b.getTotalBallRuns(), b.getTotalBallRuns() == 1 ? "" : "s");
            case "NO_BALL" -> String.format("No-ball from %s! Free hit pending after %d run%s off the delivery.",
                    b.getBowlerName(), b.getTotalBallRuns(), b.getTotalBallRuns() == 1 ? "" : "s");
            case "BYE" -> String.format("Beats bat and keeper — %d bye%s stolen by %s and %s.",
                    b.getExtrasRuns(), b.getExtrasRuns() == 1 ? "" : "s", b.getBatterName(), b.getNonStrikerName());
            case "LEG_BYE" -> String.format("Clips the pad off %s; %d leg-bye%s taken.",
                    b.getBatterName(), b.getExtrasRuns(), b.getExtrasRuns() == 1 ? "" : "s");
            default -> switch (b.getRunsOffBat()) {
                case 6 -> String.format("SIX! %s launches %s cleanly over the rope — %d/%d!",
                        b.getBatterName(), b.getBowlerName(), b.getScoreRuns(), b.getScoreWickets());
                case 4 -> String.format("FOUR! %s finds the gap off %s with crisp timing.",
                        b.getBatterName(), b.getBowlerName());
                case 0 -> String.format("Dot ball — disciplined line from %s, defended solidly by %s.",
                        b.getBowlerName(), b.getBatterName());
                case 1 -> String.format("Single rotated by %s off %s; scoreboard ticks to %d/%d.",
                        b.getBatterName(), b.getBowlerName(), b.getScoreRuns(), b.getScoreWickets());
                default -> String.format("%s picks up %d runs off %s — %s now %d/%d (%s).",
                        b.getBatterName(), b.getRunsOffBat(), b.getBowlerName(),
                        b.getBattingTeam(), b.getScoreRuns(), b.getScoreWickets(), b.getOversDisplay());
            };
        };
    }

    private String sanitizeOneLine(String s) {
        String clean = s.replaceAll("[\\r\\n]+", " ").replaceAll("^\"|\"$", "").trim();
        return clean.length() > 380 ? clean.substring(0, 380) : clean;
    }
}
