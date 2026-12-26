package com.krikbuzz.controller;

import com.krikbuzz.dto.CricketFeedDtos.*;
import com.krikbuzz.external.SportScoreService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/feed")
public class CricketFeedController {

    private final SportScoreService sportScoreService;

    public CricketFeedController(SportScoreService sportScoreService) {
        this.sportScoreService = sportScoreService;
    }

    @GetMapping("/matches")
    public FeedMatchesResponse matches() {
        return sportScoreService.getCategorizedMatches();
    }

    @GetMapping("/matches/{id}")
    public FeedMatchDetailResponse matchDetail(@PathVariable("id") String id) {
        return sportScoreService.getRealMatchDetail(id);
    }

    @GetMapping("/competitions")
    public CompetitionListResponse competitions() {
        return sportScoreService.getCompetitions();
    }

    @GetMapping("/status")
    public ProviderStatusDto status() {
        return sportScoreService.buildStatus();
    }
}
