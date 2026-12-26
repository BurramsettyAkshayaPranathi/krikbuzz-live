package com.krikbuzz;

import com.krikbuzz.entity.BallDelivery;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.BallDeliveryRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.simulator.CricketSimulatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Regression test for the @Scheduled tick() -> deliverNextBall() self-invocation transaction bug.
 * Previously, calling tick() failed with:
 *   "Query requires transaction be in progress, but no transaction is known to be in progress"
 */
@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.simulator.enabled=true",
        "app.simulator.interval-ms=600000"
})
class CricketSimulatorTickTransactionTest {

    @Autowired private CricketSimulatorService simulatorService;
    @Autowired private MatchRepository matchRepository;
    @Autowired private BallDeliveryRepository ballRepository;

    @Test
    void consecutiveSimulatorTicksPersistStrictlyIncreasingBallsWithoutTransactionError() {
        simulatorService.resetMatch("demo", 1);

        int before = ballRepository.findByMatchIdOrderBySeqAsc("demo").size();
        int ticks = 8;
        for (int i = 0; i < ticks; i++) {
            simulatorService.tick();
        }

        List<BallDelivery> balls = ballRepository.findByMatchIdOrderBySeqAsc("demo");
        assertTrue(balls.size() >= before + ticks, "Every consecutive tick() must persist a ball delivery");
        for (int i = 0; i < balls.size(); i++) {
            assertEquals(i + 1, balls.get(i).getSeq(), "Ball sequence numbers must be strictly increasing");
        }

        Match match = matchRepository.findById("demo").orElseThrow();
        assertEquals(balls.size(), match.getLastSeq(), "Match lastSeq must match number of persisted deliveries");
    }
}
