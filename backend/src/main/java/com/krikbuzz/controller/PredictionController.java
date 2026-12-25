package com.krikbuzz.controller;

import com.krikbuzz.dto.PredictionDtos.CreatePredictionRequest;
import com.krikbuzz.dto.PredictionDtos.LeaderboardResponse;
import com.krikbuzz.dto.PredictionDtos.PredictionDto;
import com.krikbuzz.security.AuthPrincipal;
import com.krikbuzz.service.PredictionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/matches/{id}")
public class PredictionController {

    private final PredictionService predictionService;

    public PredictionController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/predictions")
    @ResponseStatus(HttpStatus.CREATED)
    public PredictionDto placePrediction(
            @PathVariable("id") String matchId,
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody CreatePredictionRequest request) {
        return predictionService.placePrediction(matchId, principal.id(), request);
    }

    @GetMapping("/predictions/me")
    public List<PredictionDto> myPredictions(
            @PathVariable("id") String matchId,
            @AuthenticationPrincipal AuthPrincipal principal) {
        return predictionService.getMyPredictions(matchId, principal.id());
    }

    @GetMapping("/leaderboard")
    public LeaderboardResponse leaderboard(
            @PathVariable("id") String matchId,
            @AuthenticationPrincipal AuthPrincipal principal) {
        UUID userId = principal != null ? principal.id() : null;
        return predictionService.getLeaderboard(matchId, userId);
    }
}
