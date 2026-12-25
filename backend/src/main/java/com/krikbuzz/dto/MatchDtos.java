package com.krikbuzz.dto;

import java.time.Instant;
import java.util.List;

public final class MatchDtos {
    private MatchDtos() {}

    public record BallDto(
            String id,
            String matchId,
            int seq,
            int innings,
            int over,
            int ballInOver,
            boolean legalBall,
            String extraType,
            int runsOffBat,
            int extrasRuns,
            int totalBallRuns,
            boolean wicket,
            String wicketType,
            String dismissedBatter,
            String batterName,
            String nonStrikerName,
            String bowlerName,
            String battingTeam,
            String bowlingTeam,
            int scoreRuns,
            int scoreWickets,
            int legalBallsTotal,
            String oversDisplay,
            double runRate,
            String eventLabel,
            String description,
            boolean inningsCompleted,
            boolean matchCompleted,
            String commentary,
            String commentarySource,
            Instant createdAt
    ) {}

    public record BallsResponse(
            String matchId,
            int since,
            int lastSeq,
            List<BallDto> balls
    ) {}

    public record InningsDto(
            int inningsNumber,
            String battingTeam,
            String battingShort,
            String bowlingTeam,
            String bowlingShort,
            int totalRuns,
            int wickets,
            int legalBalls,
            String oversDisplay,
            double runRate,
            int extrasTotal,
            int extrasWide,
            int extrasNoBall,
            int extrasBye,
            int extrasLegBye,
            String strikerName,
            String nonStrikerName,
            String bowlerName,
            boolean completed
    ) {}

    public record BatterStatDto(
            int innings,
            String teamName,
            String playerName,
            int battingOrder,
            int runs,
            int balls,
            int fours,
            int sixes,
            double strikeRate,
            boolean out,
            String dismissalText
    ) {}

    public record BowlerStatDto(
            int innings,
            String teamName,
            String playerName,
            String oversDisplay,
            int legalBalls,
            int runsConceded,
            int wickets,
            double economy
    ) {}

    public record OverRunDto(
            int innings,
            int over,
            int runs,
            int wickets,
            double cumulativeRunRate
    ) {}

    public record InningsSummaryDto(
            int innings,
            String summary,
            List<String> highlights,
            String source,
            Instant createdAt
    ) {}

    public record MatchSummaryDto(
            String id,
            String title,
            String seriesName,
            String format,
            String venue,
            String teamA,
            String teamAShort,
            String teamB,
            String teamBShort,
            int totalOvers,
            String status,
            String tossSummary,
            int currentInnings,
            Integer targetRuns,
            int lastSeq,
            String resultSummary,
            int matchCycle,
            int activeClients,
            List<InningsDto> innings,
            Instant updatedAt
    ) {}

    public record MatchDetailDto(
            MatchSummaryDto match,
            List<BatterStatDto> battingCard,
            List<BowlerStatDto> bowlingCard,
            List<OverRunDto> overProgression,
            List<InningsSummaryDto> summaries,
            List<BallDto> recentBalls
    ) {}

    public record MatchesResponse(List<MatchSummaryDto> matches) {}
}
