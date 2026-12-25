package com.krikbuzz.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.entity.BallDelivery;
import com.krikbuzz.entity.InningsState;
import com.krikbuzz.entity.InningsSummary;
import com.krikbuzz.entity.PlayerStats;
import com.krikbuzz.repository.BallDeliveryRepository;
import com.krikbuzz.repository.InningsStateRepository;
import com.krikbuzz.repository.InningsSummaryRepository;
import com.krikbuzz.repository.PlayerStatsRepository;
import com.krikbuzz.service.CricketScoringEngine;
import com.krikbuzz.service.MatchEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

/**
 * G2: Generates an AI innings summary with exactly 3 grounded highlights when an innings concludes.
 */
@Service
public class InningsSummaryService {
    private static final Logger log = LoggerFactory.getLogger(InningsSummaryService.class);

    private static final String SYSTEM_PROMPT = """
            You are a cricket analyst summarizing a completed innings using ONLY the provided match data.
            Write a concise 2-sentence summary followed by exactly 3 bullet highlights prefixed with "- ".
            Never invent stats or events not present in the data.
            """;

    private final InningsSummaryRepository summaryRepository;
    private final InningsStateRepository inningsRepository;
    private final PlayerStatsRepository playerStatsRepository;
    private final BallDeliveryRepository ballRepository;
    private final GeminiClient geminiClient;
    private final MatchEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;

    public InningsSummaryService(InningsSummaryRepository summaryRepository,
                                 InningsStateRepository inningsRepository,
                                 PlayerStatsRepository playerStatsRepository,
                                 BallDeliveryRepository ballRepository,
                                 GeminiClient geminiClient,
                                 MatchEventPublisher eventPublisher,
                                 ObjectMapper objectMapper) {
        this.summaryRepository = summaryRepository;
        this.inningsRepository = inningsRepository;
        this.playerStatsRepository = playerStatsRepository;
        this.ballRepository = ballRepository;
        this.geminiClient = geminiClient;
        this.eventPublisher = eventPublisher;
        this.objectMapper = objectMapper;
    }

    @Async("aiExecutor")
    @Transactional
    public void generateSummaryAsync(String matchId, int inningsNumber) {
        try {
            if (summaryRepository.findByMatchIdAndInningsNumber(matchId, inningsNumber).isPresent()) {
                return;
            }
            InningsState inn = inningsRepository.findByMatchIdAndInningsNumber(matchId, inningsNumber).orElse(null);
            if (inn == null) return;

            List<PlayerStats> stats = playerStatsRepository.findByMatchIdAndInningsNumberOrderByBattingOrderAsc(matchId, inningsNumber);
            List<BallDelivery> balls = ballRepository.findByMatchIdOrderBySeqAsc(matchId).stream()
                    .filter(b -> b.getInnings() == inningsNumber).toList();

            PlayerStats topBatter = stats.stream().max(Comparator.comparingInt(PlayerStats::getBatRuns)).orElse(null);
            PlayerStats topBowler = stats.stream().filter(p -> p.getBowlLegalBalls() > 0)
                    .max(Comparator.comparingInt(PlayerStats::getBowlWickets)
                            .thenComparing(Comparator.comparingInt(PlayerStats::getBowlRunsConceded).reversed()))
                    .orElse(null);
            long fours = balls.stream().filter(b -> b.getRunsOffBat() == 4).count();
            long sixes = balls.stream().filter(b -> b.getRunsOffBat() == 6).count();
            String overs = CricketScoringEngine.formatOvers(inn.getLegalBalls());
            double rr = CricketScoringEngine.calculateRunRate(inn.getTotalRuns(), inn.getLegalBalls());

            String factText = String.format(
                    "Innings %d: %s scored %d/%d in %s overs (RR %.2f) vs %s. Extras: %d. Fours: %d, Sixes: %d. Top batter: %s. Top bowler: %s.",
                    inningsNumber, inn.getBattingTeam(), inn.getTotalRuns(), inn.getWickets(), overs, rr,
                    inn.getBowlingTeam(), inn.getTotalExtras(), fours, sixes,
                    topBatter == null ? "none" : topBatter.getPlayerName() + " " + topBatter.getBatRuns() + "(" + topBatter.getBallsFaced() + ")",
                    topBowler == null ? "none" : topBowler.getPlayerName() + " " + topBowler.getBowlWickets() + "/" + topBowler.getBowlRunsConceded()
            );

            List<String> fallbackHighlights = List.of(
                    topBatter != null
                            ? String.format("%s top-scored with %d off %d balls (%dx4, %dx6).",
                                    topBatter.getPlayerName(), topBatter.getBatRuns(), topBatter.getBallsFaced(),
                                    topBatter.getFours(), topBatter.getSixes())
                            : String.format("%s posted %d/%d in %s overs.", inn.getBattingTeam(), inn.getTotalRuns(), inn.getWickets(), overs),
                    topBowler != null
                            ? String.format("%s led the bowling with %d/%d in %s overs.",
                                    topBowler.getPlayerName(), topBowler.getBowlWickets(), topBowler.getBowlRunsConceded(),
                                    CricketScoringEngine.formatOvers(topBowler.getBowlLegalBalls()))
                            : String.format("%s conceded %d extras across the innings.", inn.getBowlingTeam(), inn.getTotalExtras()),
                    String.format("Boundary count: %d fours and %d sixes at a run rate of %.2f.", fours, sixes, rr)
            );

            String summaryText = String.format("%s finished Innings %d on %d/%d in %s overs at a run rate of %.2f against %s.",
                    inn.getBattingTeam(), inningsNumber, inn.getTotalRuns(), inn.getWickets(), overs, rr, inn.getBowlingTeam());
            List<String> highlights = fallbackHighlights;
            String source = "FALLBACK";

            Optional<String> aiOut = geminiClient.generate(SYSTEM_PROMPT, factText, 0.2, 180);
            if (aiOut.isPresent()) {
                String[] lines = aiOut.get().split("\\r?\\n");
                StringBuilder sum = new StringBuilder();
                List<String> parsedBullets = new ArrayList<>();
                for (String line : lines) {
                    String trimmed = line.trim();
                    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                        parsedBullets.add(trimmed.substring(2).trim());
                    } else if (!trimmed.isEmpty()) {
                        if (!sum.isEmpty()) sum.append(" ");
                        sum.append(trimmed);
                    }
                }
                if (!sum.isEmpty() && parsedBullets.size() == 3) {
                    summaryText = sum.toString();
                    highlights = parsedBullets;
                    source = "GEMINI";
                }
            }

            InningsSummary saved = new InningsSummary();
            saved.setId(UUID.randomUUID());
            saved.setMatchId(matchId);
            saved.setInningsNumber(inningsNumber);
            saved.setSummaryText(summaryText);
            saved.setHighlightsJson(objectMapper.writeValueAsString(highlights));
            saved.setSource(source);
            saved.setCreatedAt(Instant.now());
            summaryRepository.save(saved);

            Map<String, Object> wsMsg = new LinkedHashMap<>();
            wsMsg.put("type", "innings_summary");
            wsMsg.put("matchId", matchId);
            wsMsg.put("innings", inningsNumber);
            wsMsg.put("summary", summaryText);
            wsMsg.put("highlights", highlights);
            wsMsg.put("source", source);
            eventPublisher.publishEvent(matchId, wsMsg);
        } catch (Exception e) {
            log.warn("Failed to generate innings summary for {} inn {}: {}", matchId, inningsNumber, e.getMessage());
        }
    }
}
