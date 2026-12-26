package com.krikbuzz.dto;

import java.time.Instant;
import java.util.List;

public final class CricketFeedDtos {
    private CricketFeedDtos() {}

    public record FeedTeamDto(
            String name,
            String shortName,
            String logoUrl
    ) {}

    public record FeedScoreDto(
            String inning,
            int runs,
            int wickets,
            String oversDisplay,
            boolean superOver
    ) {}

    public record FeedMatchDto(
            String id,                // slug for SportScore real matches, "demo" for simulator
            String providerMatchId,   // SportScore internal ID when available
            String slug,
            String dataSource,        // "REAL" | "DEMO"
            String title,
            String competition,
            String competitionLogo,
            String competitionSlug,
            boolean popularCompetition,
            String country,
            String format,            // inferred label e.g. T20 / ODI / LIST A / MATCH
            String venue,
            String dateTimeGmt,
            String statusCategory,    // "LIVE" | "UPCOMING" | "COMPLETED"
            String statusText,
            String resultText,
            String winner,
            String tossSummary,
            boolean bbbEnabled,
            String bbbStatus,         // "AVAILABLE" | "NOT_PROVIDED_BY_SPORTSCORE"
            List<FeedTeamDto> teams,
            List<FeedScoreDto> scores,
            Instant updatedAt
    ) {}

    public record ProviderStatusDto(
            String providerName,
            String attributionUrl,
            boolean enabled,
            boolean available,
            String bbbStatus,
            String message,
            Instant lastSyncedAt,
            int cachedMatches,
            int cachedCompetitions
    ) {}

    public record FeedMatchesResponse(
            FeedMatchDto featured,
            FeedMatchDto demoMatch,
            List<FeedMatchDto> live,
            List<FeedMatchDto> upcoming,
            List<FeedMatchDto> completed,
            List<CompetitionDto> competitions,
            ProviderStatusDto provider
    ) {}

    public record FeedBattingRowDto(
            String name,
            String dismissalText,
            int runs,
            int balls,
            int fours,
            int sixes,
            double strikeRate,
            boolean out
    ) {}

    public record FeedBowlingRowDto(
            String name,
            String oversDisplay,
            int maidens,
            int runs,
            int wickets,
            double economy
    ) {}

    public record FeedScorecardInningDto(
            int inningNumber,
            String inning,
            int totalRuns,
            int totalBalls,
            int extras,
            List<FeedBattingRowDto> batting,
            List<FeedBowlingRowDto> bowling
    ) {}

    public record FeedMatchDetailResponse(
            FeedMatchDto match,
            List<FeedScorecardInningDto> scorecard,
            String bbbNotice,
            boolean scorecardAvailable,
            ProviderStatusDto provider
    ) {}

    public record CompetitionDto(
            String slug,
            String name,
            String logoUrl,
            String country,
            boolean popular,
            int matchCount,
            int liveCount
    ) {}

    public record CompetitionListResponse(
            List<CompetitionDto> competitions,
            ProviderStatusDto provider
    ) {}
}
