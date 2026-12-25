package com.krikbuzz.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class PredictionDtos {
    private PredictionDtos() {}

    public record CreatePredictionRequest(
            @Min(value = 1, message = "Innings must be 1 or 2")
            @Max(value = 2, message = "Innings must be 1 or 2")
            int innings,

            @Min(value = 1, message = "Over must be at least 1")
            @Max(value = 20, message = "Over cannot exceed match overs")
            int over,

            @NotBlank(message = "Bucket is required")
            @Pattern(regexp = "0-5|6-10|11\\+", message = "Bucket must be one of: 0-5, 6-10, 11+")
            String bucket
    ) {}

    public record PredictionDto(
            UUID id,
            String matchId,
            int innings,
            int over,
            String bucket,
            Integer actualRuns,
            String actualBucket,
            Integer pointsAwarded,
            boolean scored,
            Instant scoredAt,
            Instant createdAt
    ) {}

    public record LeaderboardEntryDto(
            int rank,
            UUID userId,
            String name,
            long totalPoints,
            long totalPredictions,
            long exactHits,
            long adjacentHits
    ) {}

    public record LeaderboardResponse(
            String matchId,
            List<LeaderboardEntryDto> leaderboard,
            List<PredictionDto> myPredictions
    ) {}
}
