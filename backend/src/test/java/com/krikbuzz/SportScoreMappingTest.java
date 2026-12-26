package com.krikbuzz;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.CricketFeedDtos.FeedMatchDto;
import com.krikbuzz.external.SportScoreDtos.MatchesResponse;
import com.krikbuzz.external.SportScoreService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SportScoreMappingTest {

    @Test
    void classifiesSportScoreStatusesCorrectly() {
        assertEquals("COMPLETED", SportScoreService.classifyStatus("finished", "Finished", "Sydney Sixers won by 27 runs"));
        assertEquals("COMPLETED", SportScoreService.classifyStatus("abandoned", "", ""));
        assertEquals("COMPLETED", SportScoreService.classifyStatus("", "", "Australia won by 4 runs"));
        assertEquals("LIVE", SportScoreService.classifyStatus("live", "1st innings (away)", ""));
        assertEquals("LIVE", SportScoreService.classifyStatus("inprogress", "2nd innings", ""));
        assertEquals("UPCOMING", SportScoreService.classifyStatus("upcoming", "Not started", ""));
        assertEquals("UPCOMING", SportScoreService.classifyStatus(null, null, null));
    }

    @Test
    void extractsSlugFromSportScoreUrlOrFallback() {
        assertEquals("perth-scorchers-vs-melbourne-stars",
                SportScoreService.extractSlugFromUrl("/cricket/match/perth-scorchers-vs-melbourne-stars/", "perth-scorchers", "melbourne-stars"));
        assertEquals("india-vs-australia",
                SportScoreService.extractSlugFromUrl("", "india", "australia"));
    }

    @Test
    void parsesVerifiedSportScorePayloadSafelyWithNullAndMissingFields() throws Exception {
        String sample = """
                {
                  "sport": "cricket",
                  "count": 2,
                  "matches": [
                    {
                      "home": "Perth Scorchers",
                      "away": "Melbourne Stars",
                      "home_logo": "https://img.thesports.com/v2/team/a.png",
                      "away_logo": "",
                      "status": "live",
                      "status_text": "1st innings (away)",
                      "time": "2026-12-26T10:15:00+00:00",
                      "competition": "Big Bash League",
                      "competition_slug": "big-bash-league",
                      "competition_popular": true,
                      "country": "Australia",
                      "url": "/cricket/match/perth-scorchers-vs-melbourne-stars/",
                      "home_innings": [{"runs":0,"wickets":0,"overs":"0","super_over":false}],
                      "away_innings": [{"runs":78,"wickets":0,"overs":"8.5","super_over":false}],
                      "result_text": ""
                    },
                    {
                      "home": "Fortune",
                      "away": "Blue Star",
                      "status": "upcoming",
                      "status_text": "Not started",
                      "home_innings": [],
                      "away_innings": []
                    }
                  ]
                }
                """;
        ObjectMapper mapper = new ObjectMapper();
        MatchesResponse parsed = mapper.readValue(sample, MatchesResponse.class);
        assertEquals(2, parsed.matches().size());
        assertEquals("Perth Scorchers", parsed.matches().get(0).home());
        assertEquals(78, parsed.matches().get(0).awayInnings().get(0).runs());
        assertEquals("8.5", parsed.matches().get(0).awayInnings().get(0).overs());
        assertEquals("Fortune", parsed.matches().get(1).home());
        assertTrue(parsed.matches().get(1).homeInnings().isEmpty());
        assertNull(parsed.matches().get(1).venue());
    }
}
