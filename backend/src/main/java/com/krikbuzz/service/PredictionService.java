package com.krikbuzz.service;

import com.krikbuzz.dto.PredictionDtos.*;
import com.krikbuzz.entity.BallDelivery;
import com.krikbuzz.entity.InningsState;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.BallDeliveryRepository;
import com.krikbuzz.repository.InningsStateRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.*;

@Service
public class PredictionService {
    private static final Logger log = LoggerFactory.getLogger(PredictionService.class);

    private final PredictionRepository predictionRepository;
    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;
    private final BallDeliveryRepository ballRepository;
    private final MatchEventPublisher eventPublisher;

    public PredictionService(PredictionRepository predictionRepository,
                             MatchRepository matchRepository,
                             InningsStateRepository inningsRepository,
                             BallDeliveryRepository ballRepository,
                             MatchEventPublisher eventPublisher) {
        this.predictionRepository = predictionRepository;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public PredictionDto placePrediction(String matchId, UUID userId, CreatePredictionRequest req) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found"));

        if (req.over() > match.getTotalOvers()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OVER",
                    "Over must be between 1 and " + match.getTotalOvers());
        }

        if ("COMPLETED".equals(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "MATCH_COMPLETED",
                    "Predictions are closed because this match has completed");
        }

        // Prediction locking: locked as soon as the over starts!
        // Over N starts when legalBalls >= (N - 1) * 6 in that innings.
        if (match.getCurrentInnings() > req.innings()) {
            throw new ApiException(HttpStatus.CONFLICT, "OVER_LOCKED",
                    "Predictions for innings " + req.innings() + " over " + req.over() + " are locked");
        }

        if (match.getCurrentInnings() == req.innings()) {
            InningsState innings = inningsRepository.findByMatchIdAndInningsNumber(matchId, req.innings())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "INNINGS_NOT_FOUND", "Innings not found"));
            int currentOverNumber = CricketScoringEngine.overNumberForBall(innings.getLegalBalls());
            // Over 1 is locked once any ball has been bowled; Over N is locked once legalBalls >= (N-1)*6
            if (req.over() < currentOverNumber
                    || (req.over() == currentOverNumber && innings.getLegalBalls() > (req.over() - 1) * 6)
                    || (req.over() == 1 && innings.getLegalBalls() == 0 && match.getLastSeq() > 0 && req.innings() == 1)) {
                throw new ApiException(HttpStatus.CONFLICT, "OVER_LOCKED",
                        "Over " + req.over() + " has already started. Predictions are locked for this over.");
            }
            // Strict rule: if current over has started (even with a wide/no-ball in that over), lock it.
            List<BallDelivery> existingOverBalls = ballRepository
                    .findByMatchIdAndInningsAndOverNumberOrderBySeqAsc(matchId, req.innings(), req.over());
            if (!existingOverBalls.isEmpty() || innings.isCompleted()) {
                throw new ApiException(HttpStatus.CONFLICT, "OVER_LOCKED",
                        "Over " + req.over() + " has already started. Predictions are locked.");
            }
        }

        // Check duplicate prediction per user, match, innings, and over
        if (predictionRepository.findByUserIdAndMatchIdAndInningsAndOverNumber(
                userId, matchId, req.innings(), req.over()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                    "You have already submitted a prediction for innings " + req.innings() + " over " + req.over());
        }

        Prediction prediction = new Prediction();
        prediction.setId(UUID.randomUUID());
        prediction.setMatchId(matchId);
        prediction.setUserId(userId);
        prediction.setInnings(req.innings());
        prediction.setOverNumber(req.over());
        prediction.setPredictedBucket(req.bucket());
        prediction.setScored(false);
        prediction.setCreatedAt(Instant.now());

        try {
            prediction = predictionRepository.saveAndFlush(prediction);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                    "You have already submitted a prediction for innings " + req.innings() + " over " + req.over());
        }

        return toDto(prediction);
    }

    /**
     * Atomically scores all unscored predictions for a completed over.
     * Protected by `scored = false` filter inside the match-locked transaction.
     */
    @Transactional
    public int scoreCompletedOver(String matchId, int innings, int overNumber) {
        List<Prediction> pending = predictionRepository
                .findByMatchIdAndInningsAndOverNumberAndScoredFalse(matchId, innings, overNumber);
        if (pending.isEmpty()) {
            return 0;
        }

        List<BallDelivery> overBalls = ballRepository
                .findByMatchIdAndInningsAndOverNumberOrderBySeqAsc(matchId, innings, overNumber);
        int actualRuns = overBalls.stream().mapToInt(BallDelivery::getTotalBallRuns).sum();
        String actualBucket = CricketScoringEngine.bucketForRuns(actualRuns);
        Instant now = Instant.now();

        for (Prediction p : pending) {
            if (p.isScored()) continue;
            int points = CricketScoringEngine.scorePrediction(p.getPredictedBucket(), actualBucket);
            p.setActualRuns(actualRuns);
            p.setActualBucket(actualBucket);
            p.setPointsAwarded(points);
            p.setScored(true);
            p.setScoredAt(now);
        }
        predictionRepository.saveAllAndFlush(pending);

        log.info("Scored {} predictions for match={} innings={} over={} (actual={} runs, bucket={})",
                pending.size(), matchId, innings, overNumber, actualRuns, actualBucket);

        // Broadcast updated leaderboard over WebSocket strictly AFTER the DB transaction commits
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", "leaderboard");
        event.put("matchId", matchId);
        event.put("innings", innings);
        event.put("over", overNumber);
        event.put("actualRuns", actualRuns);
        event.put("actualBucket", actualBucket);
        event.put("leaderboard", buildLeaderboardEntries(matchId));
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    eventPublisher.publishEvent(matchId, event);
                }
            });
        } else {
            eventPublisher.publishEvent(matchId, event);
        }

        return pending.size();
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse getLeaderboard(String matchId, UUID currentUserId) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found");
        }
        List<LeaderboardEntryDto> entries = buildLeaderboardEntries(matchId);
        List<PredictionDto> mine = currentUserId == null
                ? List.of()
                : predictionRepository.findByMatchIdAndUserIdOrderByInningsDescOverNumberDesc(matchId, currentUserId)
                        .stream().map(this::toDto).toList();
        return new LeaderboardResponse(matchId, entries, mine);
    }

    @Transactional(readOnly = true)
    public List<PredictionDto> getMyPredictions(String matchId, UUID userId) {
        return predictionRepository.findByMatchIdAndUserIdOrderByInningsDescOverNumberDesc(matchId, userId)
                .stream().map(this::toDto).toList();
    }

    private List<LeaderboardEntryDto> buildLeaderboardEntries(String matchId) {
        List<PredictionRepository.LeaderboardRow> rows = predictionRepository.findLeaderboardByMatchId(matchId);
        List<LeaderboardEntryDto> result = new ArrayList<>(rows.size());
        int rank = 1;
        for (PredictionRepository.LeaderboardRow r : rows) {
            result.add(new LeaderboardEntryDto(
                    rank++,
                    r.getUserId(),
                    r.getName(),
                    r.getTotalPoints() != null ? r.getTotalPoints() : 0L,
                    r.getTotalPredictions() != null ? r.getTotalPredictions() : 0L,
                    r.getExactHits() != null ? r.getExactHits() : 0L,
                    r.getAdjacentHits() != null ? r.getAdjacentHits() : 0L
            ));
        }
        return result;
    }

    private PredictionDto toDto(Prediction p) {
        return new PredictionDto(
                p.getId(),
                p.getMatchId(),
                p.getInnings(),
                p.getOverNumber(),
                p.getPredictedBucket(),
                p.getActualRuns(),
                p.getActualBucket(),
                p.getPointsAwarded(),
                p.isScored(),
                p.getScoredAt(),
                p.getCreatedAt()
        );
    }
}
