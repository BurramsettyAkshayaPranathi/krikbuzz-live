package com.krikbuzz.simulator;

import com.krikbuzz.ai.CommentaryService;
import com.krikbuzz.ai.InningsSummaryService;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.dto.MatchDtos.BallDto;
import com.krikbuzz.entity.*;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.*;
import com.krikbuzz.service.CricketScoringEngine;
import com.krikbuzz.service.CricketScoringEngine.DeliveryOutcome;
import com.krikbuzz.service.CricketScoringEngine.ExtraType;
import com.krikbuzz.service.MatchEventPublisher;
import com.krikbuzz.service.MatchQueryService;
import com.krikbuzz.service.PredictionService;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Always-live T20 demo match simulator (`id = demo`).
 * Persists EVERY ball to PostgreSQL BEFORE broadcasting over WebSocket.
 * Handles legal deliveries, wides, no-balls, byes, leg-byes, wickets,
 * strike rotation, over completion, prediction scoring, innings transitions, and auto-looping.
 */
@Service
public class CricketSimulatorService {
    private static final Logger log = LoggerFactory.getLogger(CricketSimulatorService.class);

    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;
    private final BallDeliveryRepository ballRepository;
    private final PlayerStatsRepository playerStatsRepository;
    private final AiCommentaryRepository commentaryRepository;
    private final InningsSummaryRepository summaryRepository;
    private final PredictionRepository predictionRepository;
    private final PredictionService predictionService;
    private final CommentaryService commentaryService;
    private final InningsSummaryService inningsSummaryService;
    private final MatchEventPublisher eventPublisher;
    private final AppProperties properties;
    private final TransactionTemplate transactionTemplate;

    private final Random random = new SecureRandom();
    private final AtomicBoolean paused = new AtomicBoolean(false);
    private volatile long lastCompletedAtMs = 0L;

    public CricketSimulatorService(MatchRepository matchRepository,
                                   InningsStateRepository inningsRepository,
                                   BallDeliveryRepository ballRepository,
                                   PlayerStatsRepository playerStatsRepository,
                                   AiCommentaryRepository commentaryRepository,
                                   InningsSummaryRepository summaryRepository,
                                   PredictionRepository predictionRepository,
                                   PredictionService predictionService,
                                   CommentaryService commentaryService,
                                   InningsSummaryService inningsSummaryService,
                                   MatchEventPublisher eventPublisher,
                                   AppProperties properties,
                                   PlatformTransactionManager transactionManager) {
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.playerStatsRepository = playerStatsRepository;
        this.commentaryRepository = commentaryRepository;
        this.summaryRepository = summaryRepository;
        this.predictionRepository = predictionRepository;
        this.predictionService = predictionService;
        this.commentaryService = commentaryService;
        this.inningsSummaryService = inningsSummaryService;
        this.eventPublisher = eventPublisher;
        this.properties = properties;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void ensureDemoMatchExists() {
        String demoId = properties.simulator().demoMatchId();
        transactionTemplate.executeWithoutResult(status -> {
            if (!matchRepository.existsById(demoId)) {
                createFreshMatch(demoId, 1);
                log.info("Initialized always-live demo match with id='{}'", demoId);
            }
        });
    }

    @Scheduled(fixedDelayString = "${app.simulator.interval-ms:2800}", initialDelay = 1500)
    public void tick() {
        if (!properties.simulator().enabled() || paused.get()) {
            return;
        }
        String demoId = properties.simulator().demoMatchId();
        try {
            Match match = matchRepository.findById(demoId).orElse(null);
            if (match == null) {
                ensureDemoMatchExists();
                return;
            }
            if ("COMPLETED".equals(match.getStatus())) {
                if (lastCompletedAtMs == 0L) {
                    lastCompletedAtMs = System.currentTimeMillis();
                }
                if (System.currentTimeMillis() - lastCompletedAtMs >= properties.simulator().loopDelayMs()) {
                    resetMatch(demoId, match.getMatchCycle() + 1);
                    lastCompletedAtMs = 0L;
                }
                return;
            }
            deliverNextBall(demoId, null);
        } catch (Exception e) {
            log.error("Simulator tick failed for match '{}': {}", demoId, e.getMessage(), e);
        }
    }

    /**
     * Generates, persists, scores, and broadcasts a single delivery.
     * Uses TransactionTemplate so self-invocation from @Scheduled tick() always runs
     * inside a real transaction, and WebSocket / async AI tasks fire ONLY AFTER commit.
     */
    public BallDto deliverNextBall(String matchId, DeliveryOutcome forcedOutcome) {
        DeliveryResult result = transactionTemplate.execute(status ->
                deliverNextBallInTransaction(matchId, forcedOutcome));
        if (result == null) {
            throw new IllegalStateException("Simulator transaction returned no delivery result for match: " + matchId);
        }

        // If the match had just completed and was auto-reset inside the transaction, broadcast reset first.
        if (result.resetToCycle() != null) {
            publishResetAfterCommit(matchId, result.resetToCycle());
        }

        // Transaction has committed (or joined an outer tx): publish WS & async AI strictly after commit.
        runAfterCommit(() -> {
            eventPublisher.publishBall(matchId, result.dto().seq(),
                    MatchWebSocketHandler.toBallWsMessage(result.dto(), false));
            commentaryService.generateAndPublishAsync(result.ball());
            if (result.inningsCompleted()) {
                inningsSummaryService.generateSummaryAsync(matchId, result.inningsNum());
            }
        });

        return result.dto();
    }

    private DeliveryResult deliverNextBallInTransaction(String matchId, DeliveryOutcome forcedOutcome) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        if ("REAL".equalsIgnoreCase(match.getDataSource())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REAL_MATCH_SIMULATION_FORBIDDEN",
                    "Cannot generate simulated deliveries for a real SportScore match.");
        }

        Integer resetToCycle = null;
        if ("COMPLETED".equals(match.getStatus())) {
            int nextCycle = match.getMatchCycle() + 1;
            resetMatchInTransaction(matchId, nextCycle);
            resetToCycle = nextCycle;
            match = matchRepository.findByIdForUpdate(matchId).orElseThrow();
        }

        int inningsNum = match.getCurrentInnings();
        InningsState inn = inningsRepository.findByMatchIdAndInningsNumber(matchId, inningsNum)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "INNINGS_MISSING", "Innings state missing"));

        DeliveryOutcome outcome = forcedOutcome != null ? forcedOutcome : generateRealisticOutcome();

        int seq = match.getLastSeq() + 1;
        int overNumber = CricketScoringEngine.overNumberForBall(inn.getLegalBalls());
        int ballInOverBefore = inn.getLegalBalls() % 6;
        int displayBallInOver = outcome.isLegalBall() ? ballInOverBefore + 1 : ballInOverBefore;

        String striker = inn.getStrikerName();
        String nonStriker = inn.getNonStrikerName();
        String bowler = inn.getBowlerName();

        // Update extras tallies
        switch (outcome.extraType()) {
            case WIDE -> inn.setExtrasWide(inn.getExtrasWide() + outcome.extrasRuns());
            case NO_BALL -> inn.setExtrasNoBall(inn.getExtrasNoBall() + outcome.extrasRuns());
            case BYE -> inn.setExtrasBye(inn.getExtrasBye() + outcome.extrasRuns());
            case LEG_BYE -> inn.setExtrasLegBye(inn.getExtrasLegBye() + outcome.extrasRuns());
            case NONE -> {}
        }

        // Update innings score & legal ball count
        inn.setTotalRuns(inn.getTotalRuns() + outcome.totalBallRuns());
        if (outcome.isLegalBall()) {
            inn.setLegalBalls(inn.getLegalBalls() + 1);
        }
        if (outcome.wicket()) {
            inn.setWickets(inn.getWickets() + 1);
        }

        // Update player stats (batter + bowler)
        PlayerStats batterStats = getOrCreateStats(matchId, inningsNum, inn.getBattingTeam(), striker,
                MatchRoster.battersFor(inn.getBattingTeam()).indexOf(striker) + 1);
        batterStats.setBatRuns(batterStats.getBatRuns() + outcome.runsOffBat());
        if (outcome.isBatterBallFaced()) {
            batterStats.setBallsFaced(batterStats.getBallsFaced() + 1);
        }
        if (outcome.runsOffBat() == 4) batterStats.setFours(batterStats.getFours() + 1);
        if (outcome.runsOffBat() == 6) batterStats.setSixes(batterStats.getSixes() + 1);

        PlayerStats bowlerStats = getOrCreateStats(matchId, inningsNum, inn.getBowlingTeam(), bowler,
                20 + MatchRoster.bowlersFor(inn.getBowlingTeam()).indexOf(bowler));
        if (outcome.isLegalBall()) {
            bowlerStats.setBowlLegalBalls(bowlerStats.getBowlLegalBalls() + 1);
        }
        bowlerStats.setBowlRunsConceded(bowlerStats.getBowlRunsConceded() + outcome.runsChargedToBowler());
        if (outcome.isBowlerWicket()) {
            bowlerStats.setBowlWickets(bowlerStats.getBowlWickets() + 1);
        }

        String dismissedBatter = null;
        if (outcome.wicket()) {
            dismissedBatter = striker;
            batterStats.setOut(true);
            batterStats.setDismissalText(formatDismissal(outcome.wicketType(), bowler));
        }

        Instant now = Instant.now();
        batterStats.setUpdatedAt(now);
        bowlerStats.setUpdatedAt(now);
        playerStatsRepository.save(batterStats);
        playerStatsRepository.save(bowlerStats);

        boolean overJustCompleted = outcome.isLegalBall() && (inn.getLegalBalls() % 6 == 0);
        boolean allOut = inn.getWickets() >= 10;
        boolean oversExhausted = inn.getLegalBalls() >= match.getTotalOvers() * 6;
        boolean targetChased = inningsNum == 2 && match.getTargetRuns() != null && inn.getTotalRuns() >= match.getTargetRuns();
        boolean inningsCompleted = allOut || oversExhausted || targetChased;
        boolean matchCompleted = inningsCompleted && inningsNum == 2;

        String oversDisplay = CricketScoringEngine.formatOvers(inn.getLegalBalls());
        double runRate = CricketScoringEngine.calculateRunRate(inn.getTotalRuns(), inn.getLegalBalls());
        String description = buildDescription(bowler, striker, outcome, dismissedBatter);

        // Persist delivery FIRST before broadcasting!
        BallDelivery ball = new BallDelivery();
        ball.setId(UUID.randomUUID());
        ball.setMatchId(matchId);
        ball.setSeq(seq);
        ball.setInnings(inningsNum);
        ball.setOverNumber(overNumber);
        ball.setBallInOver(displayBallInOver);
        ball.setLegalBall(outcome.isLegalBall());
        ball.setExtraType(outcome.extraType().name());
        ball.setRunsOffBat(outcome.runsOffBat());
        ball.setExtrasRuns(outcome.extrasRuns());
        ball.setTotalBallRuns(outcome.totalBallRuns());
        ball.setWicket(outcome.wicket());
        ball.setWicketType(outcome.wicketType());
        ball.setDismissedBatter(dismissedBatter);
        ball.setBatterName(striker);
        ball.setNonStrikerName(nonStriker);
        ball.setBowlerName(bowler);
        ball.setBattingTeam(inn.getBattingTeam());
        ball.setBowlingTeam(inn.getBowlingTeam());
        ball.setScoreRuns(inn.getTotalRuns());
        ball.setScoreWickets(inn.getWickets());
        ball.setLegalBallsTotal(inn.getLegalBalls());
        ball.setOversDisplay(oversDisplay);
        ball.setRunRate(runRate);
        ball.setEventLabel(outcome.eventLabel());
        ball.setDescription(description);
        ball.setInningsCompleted(inningsCompleted);
        ball.setMatchCompleted(matchCompleted);
        ball.setCreatedAt(now);
        ballRepository.saveAndFlush(ball);

        // Rotate strike & bring next batter / bowler
        if (outcome.wicket() && !allOut) {
            List<String> roster = MatchRoster.battersFor(inn.getBattingTeam());
            int idx = inn.getNextBatterIndex();
            String nextBatter = idx < roster.size() ? roster.get(idx) : "Tailender " + idx;
            inn.setNextBatterIndex(idx + 1);
            inn.setStrikerName(nextBatter);
            if (overJustCompleted) {
                String tmp = inn.getStrikerName();
                inn.setStrikerName(inn.getNonStrikerName());
                inn.setNonStrikerName(tmp);
            }
        } else if (CricketScoringEngine.shouldRotateStrike(outcome, overJustCompleted)) {
            String tmp = inn.getStrikerName();
            inn.setStrikerName(inn.getNonStrikerName());
            inn.setNonStrikerName(tmp);
        }

        if (overJustCompleted && !inningsCompleted) {
            List<String> bowlers = MatchRoster.bowlersFor(inn.getBowlingTeam());
            int completedOvers = inn.getLegalBalls() / 6;
            inn.setBowlerName(bowlers.get(completedOvers % bowlers.size()));
        }

        inn.setCompleted(inningsCompleted);
        inn.setUpdatedAt(now);
        inningsRepository.save(inn);

        // Update match header & handle innings transition
        match.setLastSeq(seq);
        match.setUpdatedAt(now);

        if (inningsCompleted && inningsNum == 1) {
            int target = inn.getTotalRuns() + 1;
            match.setTargetRuns(target);
            match.setCurrentInnings(2);
            match.setStatus("LIVE");
            ensureSecondInningsInitialized(match);
        } else if (matchCompleted) {
            match.setStatus("COMPLETED");
            match.setResultSummary(buildResultSummary(match, inn));
            lastCompletedAtMs = System.currentTimeMillis();
        }
        matchRepository.saveAndFlush(match);

        // Score predictions for the completed over (atomic & idempotent)
        if (overJustCompleted) {
            predictionService.scoreCompletedOver(matchId, inningsNum, overNumber);
        }

        BallDto dto = MatchQueryService.toBallDto(ball, null);
        return new DeliveryResult(ball, dto, inningsCompleted, inningsNum, resetToCycle);
    }

    public void resetMatch(String matchId, int nextCycle) {
        transactionTemplate.executeWithoutResult(status -> resetMatchInTransaction(matchId, nextCycle));
        publishResetAfterCommit(matchId, nextCycle);
    }

    private void resetMatchInTransaction(String matchId, int nextCycle) {
        commentaryRepository.deleteByMatchId(matchId);
        summaryRepository.deleteByMatchId(matchId);
        predictionRepository.deleteByMatchId(matchId);
        ballRepository.deleteByMatchId(matchId);
        playerStatsRepository.deleteByMatchId(matchId);
        inningsRepository.deleteByMatchId(matchId);
        matchRepository.deleteById(matchId);
        matchRepository.flush();
        createFreshMatch(matchId, nextCycle);
        log.info("Reset match '{}' for cycle #{}", matchId, nextCycle);
    }

    private void publishResetAfterCommit(String matchId, int cycle) {
        runAfterCommit(() -> {
            Map<String, Object> resetEvent = new LinkedHashMap<>();
            resetEvent.put("type", "match_reset");
            resetEvent.put("matchId", matchId);
            resetEvent.put("cycle", cycle);
            eventPublisher.publishEvent(matchId, resetEvent);
        });
    }

    private void runAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    private record DeliveryResult(
            BallDelivery ball,
            BallDto dto,
            boolean inningsCompleted,
            int inningsNum,
            Integer resetToCycle
    ) {}

    public boolean isPaused() {
        return paused.get();
    }

    public void setPaused(boolean value) {
        this.paused.set(value);
    }

    private void createFreshMatch(String matchId, int cycle) {
        Instant now = Instant.now();
        Match match = new Match();
        match.setId(matchId);
        match.setTitle("India vs Australia");
        match.setSeriesName("Krikbuzz Champions T20 Live");
        match.setFormat("T20");
        match.setVenue("M. Chinnaswamy Stadium, Bengaluru");
        match.setTeamA(MatchRoster.TEAM_A);
        match.setTeamAShort(MatchRoster.TEAM_A_SHORT);
        match.setTeamB(MatchRoster.TEAM_B);
        match.setTeamBShort(MatchRoster.TEAM_B_SHORT);
        match.setTotalOvers(properties.simulator().totalOvers());
        match.setStatus("LIVE");
        match.setTossSummary("India won the toss and elected to bat first");
        match.setCurrentInnings(1);
        match.setTargetRuns(null);
        match.setLastSeq(0);
        match.setResultSummary(null);
        match.setMatchCycle(cycle);
        match.setCreatedAt(now);
        match.setUpdatedAt(now);
        matchRepository.saveAndFlush(match);

        InningsState inn1 = new InningsState();
        inn1.setId(UUID.randomUUID());
        inn1.setMatchId(matchId);
        inn1.setInningsNumber(1);
        inn1.setBattingTeam(MatchRoster.TEAM_A);
        inn1.setBattingShort(MatchRoster.TEAM_A_SHORT);
        inn1.setBowlingTeam(MatchRoster.TEAM_B);
        inn1.setBowlingShort(MatchRoster.TEAM_B_SHORT);
        inn1.setStrikerName(MatchRoster.TEAM_A_BATTERS.get(0));
        inn1.setNonStrikerName(MatchRoster.TEAM_A_BATTERS.get(1));
        inn1.setBowlerName(MatchRoster.TEAM_B_BOWLERS.get(0));
        inn1.setNextBatterIndex(2);
        inn1.setCompleted(false);
        inn1.setUpdatedAt(now);
        inningsRepository.saveAndFlush(inn1);
    }

    private void ensureSecondInningsInitialized(Match match) {
        if (inningsRepository.findByMatchIdAndInningsNumber(match.getId(), 2).isPresent()) {
            return;
        }
        InningsState inn2 = new InningsState();
        inn2.setId(UUID.randomUUID());
        inn2.setMatchId(match.getId());
        inn2.setInningsNumber(2);
        inn2.setBattingTeam(MatchRoster.TEAM_B);
        inn2.setBattingShort(MatchRoster.TEAM_B_SHORT);
        inn2.setBowlingTeam(MatchRoster.TEAM_A);
        inn2.setBowlingShort(MatchRoster.TEAM_A_SHORT);
        inn2.setStrikerName(MatchRoster.TEAM_B_BATTERS.get(0));
        inn2.setNonStrikerName(MatchRoster.TEAM_B_BATTERS.get(1));
        inn2.setBowlerName(MatchRoster.TEAM_A_BOWLERS.get(0));
        inn2.setNextBatterIndex(2);
        inn2.setCompleted(false);
        inn2.setUpdatedAt(Instant.now());
        inningsRepository.saveAndFlush(inn2);
    }

    private PlayerStats getOrCreateStats(String matchId, int innings, String team, String player, int order) {
        return playerStatsRepository.findByMatchIdAndInningsNumberAndPlayerName(matchId, innings, player)
                .orElseGet(() -> {
                    PlayerStats p = new PlayerStats();
                    p.setId(UUID.randomUUID());
                    p.setMatchId(matchId);
                    p.setInningsNumber(innings);
                    p.setTeamName(team);
                    p.setPlayerName(player);
                    p.setBattingOrder(order);
                    p.setUpdatedAt(Instant.now());
                    return p;
                });
    }

    private DeliveryOutcome generateRealisticOutcome() {
        int roll = random.nextInt(100);
        if (roll < 28) return new DeliveryOutcome(ExtraType.NONE, 0, 0, false, null);
        if (roll < 56) return new DeliveryOutcome(ExtraType.NONE, 1, 0, false, null);
        if (roll < 68) return new DeliveryOutcome(ExtraType.NONE, 2, 0, false, null);
        if (roll < 70) return new DeliveryOutcome(ExtraType.NONE, 3, 0, false, null);
        if (roll < 82) return new DeliveryOutcome(ExtraType.NONE, 4, 0, false, null);
        if (roll < 88) return new DeliveryOutcome(ExtraType.NONE, 6, 0, false, null);
        if (roll < 92) {
            String[] types = {"CAUGHT", "BOWLED", "LBW", "RUN_OUT"};
            return new DeliveryOutcome(ExtraType.NONE, 0, 0, true, types[random.nextInt(types.length)]);
        }
        if (roll < 95) return new DeliveryOutcome(ExtraType.WIDE, 0, 1, false, null);
        if (roll < 97) return new DeliveryOutcome(ExtraType.NO_BALL, random.nextBoolean() ? 1 : 0, 1, false, null);
        if (roll < 99) return new DeliveryOutcome(ExtraType.LEG_BYE, 0, 1, false, null);
        return new DeliveryOutcome(ExtraType.BYE, 0, 1, false, null);
    }

    private String formatDismissal(String wicketType, String bowler) {
        if (wicketType == null) return "b " + bowler;
        return switch (wicketType) {
            case "CAUGHT" -> "c field b " + bowler;
            case "BOWLED" -> "b " + bowler;
            case "LBW" -> "lbw b " + bowler;
            case "RUN_OUT" -> "run out";
            default -> "out b " + bowler;
        };
    }

    private String buildDescription(String bowler, String batter, DeliveryOutcome o, String dismissed) {
        if (o.wicket()) {
            return String.format("WICKET! %s out (%s) off %s.", dismissed, o.wicketType().replace('_', ' ').toLowerCase(), bowler);
        }
        return switch (o.extraType()) {
            case WIDE -> String.format("Wide by %s to %s (+%d)", bowler, batter, o.extrasRuns());
            case NO_BALL -> String.format("No-ball by %s to %s (%d off bat + %d extra)", bowler, batter, o.runsOffBat(), o.extrasRuns());
            case BYE -> String.format("%d bye(s) off %s", o.extrasRuns(), bowler);
            case LEG_BYE -> String.format("%d leg-bye(s) off %s", o.extrasRuns(), bowler);
            case NONE -> switch (o.runsOffBat()) {
                case 0 -> String.format("%s to %s, no run", bowler, batter);
                case 4 -> String.format("%s to %s, FOUR!", bowler, batter);
                case 6 -> String.format("%s to %s, SIX!", bowler, batter);
                default -> String.format("%s to %s, %d run(s)", bowler, batter, o.runsOffBat());
            };
        };
    }

    private String buildResultSummary(Match match, InningsState inn2) {
        int target = match.getTargetRuns() != null ? match.getTargetRuns() : 0;
        if (inn2.getTotalRuns() >= target) {
            return String.format("%s won by %d wicket(s)", inn2.getBattingTeam(), 10 - inn2.getWickets());
        }
        int diff = (target - 1) - inn2.getTotalRuns();
        if (diff == 0) return "Match tied!";
        return String.format("%s won by %d run(s)", inn2.getBowlingTeam(), diff);
    }
}
