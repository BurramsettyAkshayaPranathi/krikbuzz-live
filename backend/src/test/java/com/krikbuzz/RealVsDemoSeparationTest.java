package com.krikbuzz;

import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.simulator.CricketSimulatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RealVsDemoSeparationTest {

    @Autowired private MatchRepository matchRepository;
    @Autowired private CricketSimulatorService simulatorService;
    @Autowired private MockMvc mockMvc;

    @Test
    void simulatorRefusesToGenerateBallsForRealMatches() {
        Match real = new Match();
        real.setId("real-sportscore-test-1");
        real.setTitle("Real SportScore Fixture");
        real.setSeriesName("Big Bash League");
        real.setFormat("T20");
        real.setVenue("Optus Stadium, Perth");
        real.setTeamA("Perth Scorchers");
        real.setTeamAShort("PS");
        real.setTeamB("Melbourne Stars");
        real.setTeamBShort("MS");
        real.setTotalOvers(20);
        real.setStatus("LIVE");
        real.setTossSummary("1st innings");
        real.setCurrentInnings(1);
        real.setLastSeq(0);
        real.setMatchCycle(1);
        real.setDataSource("REAL");
        real.setBbbEnabled(false);
        real.setCreatedAt(Instant.now());
        real.setUpdatedAt(Instant.now());
        matchRepository.saveAndFlush(real);

        ApiException ex = assertThrows(ApiException.class,
                () -> simulatorService.deliverNextBall("real-sportscore-test-1", null));
        assertEquals("REAL_MATCH_SIMULATION_FORBIDDEN", ex.getCode());

        matchRepository.deleteById("real-sportscore-test-1");
    }

    @Test
    void feedEndpointReturnsDemoMatchAndSportScoreAttributionWhenDisabled() throws Exception {
        mockMvc.perform(get("/api/feed/matches"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demoMatch.id").value("demo"))
                .andExpect(jsonPath("$.demoMatch.dataSource").value("DEMO"))
                .andExpect(jsonPath("$.provider.providerName").value("SportScore"))
                .andExpect(jsonPath("$.provider.attributionUrl").value("https://sportscore.com/"))
                .andExpect(jsonPath("$.provider.bbbStatus").value("NOT_PROVIDED_BY_SPORTSCORE"));
    }
}
