package com.krikbuzz.controller;

import com.krikbuzz.dto.MatchDtos.*;
import com.krikbuzz.service.MatchQueryService;
import com.krikbuzz.simulator.CricketSimulatorService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchQueryService matchQueryService;
    private final CricketSimulatorService simulatorService;

    public MatchController(MatchQueryService matchQueryService, CricketSimulatorService simulatorService) {
        this.matchQueryService = matchQueryService;
        this.simulatorService = simulatorService;
    }

    @GetMapping
    public MatchesResponse listMatches() {
        return matchQueryService.listMatches();
    }

    @GetMapping("/{id}")
    public MatchDetailDto getMatch(@PathVariable("id") String id) {
        return matchQueryService.getMatchDetail(id);
    }

    @GetMapping("/{id}/balls")
    public BallsResponse getBalls(
            @PathVariable("id") String id,
            @RequestParam(name = "since", defaultValue = "0") int since) {
        return matchQueryService.getBallsResponse(id, since);
    }

    /**
     * Mandatory contract: ADMIN-only endpoint to trigger a simulated ball immediately.
     */
    @PostMapping("/{id}/simulate")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> simulateBall(@PathVariable("id") String id) {
        BallDto ball = simulatorService.deliverNextBall(id, null);
        return Map.of("status", "ok", "ball", ball);
    }
}
