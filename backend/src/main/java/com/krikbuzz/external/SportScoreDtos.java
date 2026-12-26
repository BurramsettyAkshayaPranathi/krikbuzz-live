package com.krikbuzz.external;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/**
 * Verified response models for SportScore public widget API (https://sportscore.com/developers/).
 * Endpoints:
 *   GET https://sportscore.com/api/widget/matches/?sport=cricket&limit=50
 *   GET https://sportscore.com/api/widget/match/?sport=cricket&slug={slug}  (or &id={id})
 */
public final class SportScoreDtos {
    private SportScoreDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record MatchesResponse(
            String sport,
            Integer count,
            List<RawMatch> matches,
            String updated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record MatchDetailEnvelope(
            String sport,
            RawMatch match,
            String updated
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawInningSummary(
            Integer runs,
            Integer wickets,
            String overs,
            @JsonProperty("super_over") Boolean superOver
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawBattingEntry(
            String name,
            Integer runs,
            Integer balls,
            Integer fours,
            Integer sixes,
            String sr,
            Boolean out,
            String dismissal
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawBowlingEntry(
            String name,
            Double overs,
            Integer maidens,
            Integer runs,
            Integer wickets,
            String econ
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawScorecardInning(
            Integer inning,
            @JsonProperty("batting_runs") Integer battingRuns,
            @JsonProperty("batting_balls") Integer battingBalls,
            Integer extras,
            List<RawBattingEntry> batting,
            List<RawBowlingEntry> bowling
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawScorecard(
            List<RawScorecardInning> innings
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RawMatch(
            String id,
            String home,
            String away,
            @JsonProperty("home_logo") String homeLogo,
            @JsonProperty("away_logo") String awayLogo,
            @JsonProperty("home_score") String homeScore,
            @JsonProperty("away_score") String awayScore,
            @JsonProperty("home_score_text") String homeScoreText,
            @JsonProperty("away_score_text") String awayScoreText,
            @JsonProperty("home_slug") String homeSlug,
            @JsonProperty("away_slug") String awaySlug,
            String status,
            @JsonProperty("status_text") String statusText,
            String time,
            String competition,
            @JsonProperty("competition_logo") String competitionLogo,
            @JsonProperty("competition_slug") String competitionSlug,
            @JsonProperty("competition_popular") Boolean competitionPopular,
            String country,
            @JsonProperty("country_slug") String countrySlug,
            @JsonProperty("country_logo") String countryLogo,
            String url,
            String venue,
            @JsonProperty("venue_city") String venueCity,
            @JsonProperty("home_innings") List<RawInningSummary> homeInnings,
            @JsonProperty("away_innings") List<RawInningSummary> awayInnings,
            @JsonProperty("result_text") String resultText,
            String winner,
            RawScorecard scorecard
    ) {}
}
