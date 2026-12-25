package com.krikbuzz.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.MatchDtos.*;
import com.krikbuzz.entity.*;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.*;
import com.krikbuzz.websocket.MatchSessionRegistry;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class MatchQueryService {

    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;
    private final BallDeliveryRepository ballRepository;
    private final PlayerStatsRepository playerStatsRepository;
    private final AiCommentaryRepository commentaryRepository;
    private final InningsSummaryRepository summaryRepository;
    private final MatchSessionRegistry sessionRegistry;
    private final ObjectMapper objectMapper;

    public MatchQueryService(MatchRepository matchRepository,
                             InningsStateRepository inningsRepository,
                             BallDeliveryRepository ballRepository,
                             PlayerStatsRepository playerStatsRepository,
                             AiCommentaryRepository commentaryRepository,
                             InningsSummaryRepository summaryRepository,
                             MatchSessionRegistry sessionRegistry,
                             ObjectMapper objectMapper) {
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.playerStatsRepository = playerStatsRepository;
        this.commentaryRepository = commentaryRepository;
        this.summaryRepository = summaryRepository;
        this.sessionRegistry = sessionRegistry;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public MatchesResponse listMatches() {
        List<MatchSummaryDto> list = matchRepository.findAll().stream()
                .sorted(Comparator.comparing((Match m) -> !"demo".equals(m.getId())).thenComparing(Match::getId))
                .map(this::toMatchSummary)
                .toList();
        return new MatchesResponse(list);
    }

    @Transactional(readOnly = true)
    public MatchDetailDto getMatchDetail(String matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        List<PlayerStats> allStats = playerStatsRepository.findByMatchIdOrderByInningsNumberAscBattingOrderAsc(matchId);

        List<BatterStatDto> battingCard = allStats.stream()
                .filter(p -> p.getBallsFaced() > 0 || p.getBatRuns() > 0 || p.isOut())
                .map(p -> new BatterStatDto(
                        p.getInningsNumber(),
                        p.getTeamName(),
                        p.getPlayerName(),
                        p.getBattingOrder(),
                        p.getBatRuns(),
                        p.getBallsFaced(),
                        p.getFours(),
                        p.getSixes(),
                        CricketScoringEngine.calculateStrikeRate(p.getBatRuns(), p.getBallsFaced()),
                        p.isOut(),
                        p.getDismissalText()
                ))
                .toList();

        List<BowlerStatDto> bowlingCard = allStats.stream()
                .filter(p -> p.getBowlLegalBalls() > 0 || p.getBowlRunsConceded() > 0 || p.getBowlWickets() > 0)
                .map(p -> new BowlerStatDto(
                        p.getInningsNumber(),
                        p.getTeamName(),
                        p.getPlayerName(),
                        CricketScoringEngine.formatOvers(p.getBowlLegalBalls()),
                        p.getBowlLegalBalls(),
                        p.getBowlRunsConceded(),
                        p.getBowlWickets(),
                        CricketScoringEngine.calculateEconomy(p.getBowlRunsConceded(), p.getBowlLegalBalls())
                ))
                .toList();

        List<BallDelivery> allBalls = ballRepository.findByMatchIdOrderBySeqAsc(matchId);
        List<OverRunDto> overProgression = computeOverProgression(allBalls);

        List<InningsSummaryDto> summaries = summaryRepository.findByMatchIdOrderByInningsNumberAsc(matchId).stream()
                .map(this::toSummaryDto)
                .toList();

        List<BallDelivery> recent = ballRepository.findTop20ByMatchIdOrderBySeqDesc(matchId);
        Map<Integer, AiCommentary> commentaryMap = loadCommentaryMap(matchId,
                recent.isEmpty() ? 0 : Math.max(0, recent.get(recent.size() - 1).getSeq() - 1));
        List<BallDto> recentDtos = recent.stream()
                .map(b -> toBallDto(b, commentaryMap.get(b.getSeq())))
                .toList();

        return new MatchDetailDto(toMatchSummary(match), battingCard, bowlingCard, overProgression, summaries, recentDtos);
    }

    @Transactional(readOnly = true)
    public List<BallDto> getBallsSince(String matchId, int since) {
        int safeSince = Math.max(0, since);
        List<BallDelivery> balls = ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, safeSince);
        Map<Integer, AiCommentary> commentaryMap = loadCommentaryMap(matchId, safeSince);
        return balls.stream()
                .map(b -> toBallDto(b, commentaryMap.get(b.getSeq())))
                .toList();
    }

    @Transactional(readOnly = true)
    public BallsResponse getBallsResponse(String matchId, int since) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        List<BallDto> balls = getBallsSince(matchId, since);
        return new BallsResponse(matchId, Math.max(0, since), match.getLastSeq(), balls);
    }

    private MatchSummaryDto toMatchSummary(Match m) {
        List<InningsDto> innings = inningsRepository.findByMatchIdOrderByInningsNumberAsc(m.getId()).stream()
                .map(i -> new InningsDto(
                        i.getInningsNumber(),
                        i.getBattingTeam(),
                        i.getBattingShort(),
                        i.getBowlingTeam(),
                        i.getBowlingShort(),
                        i.getTotalRuns(),
                        i.getWickets(),
                        i.getLegalBalls(),
                        CricketScoringEngine.formatOvers(i.getLegalBalls()),
                        CricketScoringEngine.calculateRunRate(i.getTotalRuns(), i.getLegalBalls()),
                        i.getTotalExtras(),
                        i.getExtrasWide(),
                        i.getExtrasNoBall(),
                        i.getExtrasBye(),
                        i.getExtrasLegBye(),
                        i.getStrikerName(),
                        i.getNonStrikerName(),
                        i.getBowlerName(),
                        i.isCompleted()
                ))
                .toList();

        return new MatchSummaryDto(
                m.getId(),
                m.getTitle(),
                m.getSeriesName(),
                m.getFormat(),
                m.getVenue(),
                m.getTeamA(),
                m.getTeamAShort(),
                m.getTeamB(),
                m.getTeamBShort(),
                m.getTotalOvers(),
                m.getStatus(),
                m.getTossSummary(),
                m.getCurrentInnings(),
                m.getTargetRuns(),
                m.getLastSeq(),
                m.getResultSummary(),
                m.getMatchCycle(),
                sessionRegistry.countClients(m.getId()),
                innings,
                m.getUpdatedAt()
        );
    }

    private Map<Integer, AiCommentary> loadCommentaryMap(String matchId, int since) {
        return commentaryRepository.findByMatchIdAndBallSeqGreaterThanOrderByBallSeqAsc(matchId, since).stream()
                .collect(Collectors.toMap(AiCommentary::getBallSeq, c -> c, (a, b) -> b));
    }

    public static BallDto toBallDto(BallDelivery b, AiCommentary c) {
        return new BallDto(
                b.getId().toString(),
                b.getMatchId(),
                b.getSeq(),
                b.getInnings(),
                b.getOverNumber(),
                b.getBallInOver(),
                b.isLegalBall(),
                b.getExtraType(),
                b.getRunsOffBat(),
                b.getExtrasRuns(),
                b.getTotalBallRuns(),
                b.isWicket(),
                b.getWicketType(),
                b.getDismissedBatter(),
                b.getBatterName(),
                b.getNonStrikerName(),
                b.getBowlerName(),
                b.getBattingTeam(),
                b.getBowlingTeam(),
                b.getScoreRuns(),
                b.getScoreWickets(),
                b.getLegalBallsTotal(),
                b.getOversDisplay(),
                b.getRunRate(),
                b.getEventLabel(),
                b.getDescription(),
                b.isInningsCompleted(),
                b.isMatchCompleted(),
                c != null ? c.getLineText() : null,
                c != null ? c.getSource() : null,
                b.getCreatedAt()
        );
    }

    private List<OverRunDto> computeOverProgression(List<BallDelivery> balls) {
        Map<String, List<BallDelivery>> byInningsOver = new LinkedHashMap<>();
        for (BallDelivery b : balls) {
            String key = b.getInnings() + "-" + b.getOverNumber();
            byInningsOver.computeIfAbsent(key, k -> new ArrayList<>()).add(b);
        }
        List<OverRunDto> out = new ArrayList<>();
        for (List<BallDelivery> overBalls : byInningsOver.values()) {
            BallDelivery first = overBalls.get(0);
            BallDelivery last = overBalls.get(overBalls.size() - 1);
            int runs = overBalls.stream().mapToInt(BallDelivery::getTotalBallRuns).sum();
            int wickets = (int) overBalls.stream().filter(BallDelivery::isWicket).count();
            out.add(new OverRunDto(first.getInnings(), first.getOverNumber(), runs, wickets, last.getRunRate()));
        }
        return out;
    }

    public InningsSummaryDto toSummaryDto(InningsSummary s) {
        List<String> highlights;
        try {
            highlights = objectMapper.readValue(s.getHighlightsJson(), new TypeReference<>() {});
        } catch (Exception e) {
            highlights = List.of();
        }
        return new InningsSummaryDto(s.getInningsNumber(), s.getSummaryText(), highlights, s.getSource(), s.getCreatedAt());
    }
}
