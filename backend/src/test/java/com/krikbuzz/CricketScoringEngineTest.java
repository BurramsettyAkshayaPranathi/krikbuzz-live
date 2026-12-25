package com.krikbuzz;

import com.krikbuzz.service.CricketScoringEngine;
import com.krikbuzz.service.CricketScoringEngine.DeliveryOutcome;
import com.krikbuzz.service.CricketScoringEngine.ExtraType;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CricketScoringEngineTest {

    @Test
    void formatsOversUsingLegalBallsOnly() {
        assertEquals("0.0", CricketScoringEngine.formatOvers(0));
        assertEquals("0.1", CricketScoringEngine.formatOvers(1));
        assertEquals("0.5", CricketScoringEngine.formatOvers(5));
        assertEquals("1.0", CricketScoringEngine.formatOvers(6));
        assertEquals("1.5", CricketScoringEngine.formatOvers(11));
        assertEquals("2.0", CricketScoringEngine.formatOvers(12));
        assertEquals("19.5", CricketScoringEngine.formatOvers(119));
        assertEquals("20.0", CricketScoringEngine.formatOvers(120));
    }

    @Test
    void calculatesRunRateCorrectly() {
        assertEquals(0.0, CricketScoringEngine.calculateRunRate(0, 0));
        assertEquals(6.0, CricketScoringEngine.calculateRunRate(6, 6));
        assertEquals(9.0, CricketScoringEngine.calculateRunRate(9, 6));
        assertEquals(12.0, CricketScoringEngine.calculateRunRate(6, 3));
        assertEquals(8.57, CricketScoringEngine.calculateRunRate(10, 7));
    }

    @Test
    void illegalDeliveriesDoNotCountAsLegalBalls() {
        DeliveryOutcome wide = new DeliveryOutcome(ExtraType.WIDE, 0, 1, false, null);
        assertFalse(wide.isLegalBall());
        assertFalse(wide.isBatterBallFaced());
        assertEquals(1, wide.runsChargedToBowler());
        assertEquals("Wd", wide.eventLabel());

        DeliveryOutcome noBallWithFour = new DeliveryOutcome(ExtraType.NO_BALL, 4, 1, false, null);
        assertFalse(noBallWithFour.isLegalBall());
        assertTrue(noBallWithFour.isBatterBallFaced());
        assertEquals(5, noBallWithFour.totalBallRuns());
        assertEquals(5, noBallWithFour.runsChargedToBowler());
        assertEquals("Nb+4", noBallWithFour.eventLabel());

        DeliveryOutcome bye = new DeliveryOutcome(ExtraType.BYE, 0, 2, false, null);
        assertTrue(bye.isLegalBall());
        assertEquals(0, bye.runsChargedToBowler());
        assertEquals("2B", bye.eventLabel());

        DeliveryOutcome legBye = new DeliveryOutcome(ExtraType.LEG_BYE, 0, 1, false, null);
        assertTrue(legBye.isLegalBall());
        assertEquals(0, legBye.runsChargedToBowler());
        assertEquals("1Lb", legBye.eventLabel());
    }

    @Test
    void strikeRotationHandlesOddRunsAndOverCompletion() {
        DeliveryOutcome dot = new DeliveryOutcome(ExtraType.NONE, 0, 0, false, null);
        DeliveryOutcome single = new DeliveryOutcome(ExtraType.NONE, 1, 0, false, null);
        DeliveryOutcome two = new DeliveryOutcome(ExtraType.NONE, 2, 0, false, null);

        assertFalse(CricketScoringEngine.shouldRotateStrike(dot, false));
        assertTrue(CricketScoringEngine.shouldRotateStrike(single, false));
        assertFalse(CricketScoringEngine.shouldRotateStrike(two, false));
        // End of over flips rotation rule
        assertTrue(CricketScoringEngine.shouldRotateStrike(dot, true));
        assertFalse(CricketScoringEngine.shouldRotateStrike(single, true));
        assertTrue(CricketScoringEngine.shouldRotateStrike(two, true));
    }

    @Test
    void predictionBucketsAndScoringAreExact() {
        assertEquals("0-5", CricketScoringEngine.bucketForRuns(0));
        assertEquals("0-5", CricketScoringEngine.bucketForRuns(5));
        assertEquals("6-10", CricketScoringEngine.bucketForRuns(6));
        assertEquals("6-10", CricketScoringEngine.bucketForRuns(10));
        assertEquals("11+", CricketScoringEngine.bucketForRuns(11));
        assertEquals("11+", CricketScoringEngine.bucketForRuns(24));

        assertEquals(10, CricketScoringEngine.scorePrediction("0-5", "0-5"));
        assertEquals(10, CricketScoringEngine.scorePrediction("6-10", "6-10"));
        assertEquals(10, CricketScoringEngine.scorePrediction("11+", "11+"));
        assertEquals(3, CricketScoringEngine.scorePrediction("0-5", "6-10"));
        assertEquals(3, CricketScoringEngine.scorePrediction("6-10", "0-5"));
        assertEquals(3, CricketScoringEngine.scorePrediction("6-10", "11+"));
        assertEquals(3, CricketScoringEngine.scorePrediction("11+", "6-10"));
        assertEquals(0, CricketScoringEngine.scorePrediction("0-5", "11+"));
        assertEquals(0, CricketScoringEngine.scorePrediction("11+", "0-5"));
    }
}
