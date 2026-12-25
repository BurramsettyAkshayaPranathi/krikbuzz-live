package com.krikbuzz.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure, deterministic cricket scoring math helpers.
 * Overs MUST be derived from legal ball count (integer division + modulo 6), never decimal float math.
 */
public final class CricketScoringEngine {
    private CricketScoringEngine() {}

    public enum ExtraType {
        NONE, WIDE, NO_BALL, BYE, LEG_BYE
    }

    public record DeliveryOutcome(
            ExtraType extraType,
            int runsOffBat,
            int extrasRuns,
            boolean wicket,
            String wicketType
    ) {
        public boolean isLegalBall() {
            return extraType != ExtraType.WIDE && extraType != ExtraType.NO_BALL;
        }

        public int totalBallRuns() {
            return runsOffBat + extrasRuns;
        }

        public int runsChargedToBowler() {
            return switch (extraType) {
                case NONE -> runsOffBat;
                case WIDE, NO_BALL -> runsOffBat + extrasRuns;
                case BYE, LEG_BYE -> 0;
            };
        }

        public boolean isBatterBallFaced() {
            return extraType != ExtraType.WIDE;
        }

        public boolean isBowlerWicket() {
            return wicket && wicketType != null && !"RUN_OUT".equalsIgnoreCase(wicketType);
        }

        public int runsForStrikeRotation() {
            return switch (extraType) {
                case NONE, BYE, LEG_BYE -> runsOffBat + extrasRuns;
                case WIDE -> Math.max(0, extrasRuns - 1);
                case NO_BALL -> runsOffBat;
            };
        }

        public String eventLabel() {
            if (wicket) return "W";
            return switch (extraType) {
                case WIDE -> extrasRuns > 1 ? extrasRuns + "Wd" : "Wd";
                case NO_BALL -> totalBallRuns() > 1 ? "Nb+" + runsOffBat : "Nb";
                case BYE -> extrasRuns + "B";
                case LEG_BYE -> extrasRuns + "Lb";
                case NONE -> String.valueOf(runsOffBat);
            };
        }
    }

    /** Formats legal ball count as cricket overs notation: 0 -> "0.0", 5 -> "0.5", 6 -> "1.0", 13 -> "2.1". */
    public static String formatOvers(int legalBalls) {
        int safe = Math.max(0, legalBalls);
        return (safe / 6) + "." + (safe % 6);
    }

    /** Calculates run rate = totalRuns / (legalBalls / 6.0), rounded to 2 decimals. */
    public static double calculateRunRate(int totalRuns, int legalBalls) {
        if (legalBalls <= 0) return 0.0;
        double rate = (totalRuns * 6.0) / legalBalls;
        return BigDecimal.valueOf(rate).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    /** Calculates batting strike rate = (runs / ballsFaced) * 100, rounded to 1 decimal. */
    public static double calculateStrikeRate(int runs, int ballsFaced) {
        if (ballsFaced <= 0) return 0.0;
        double sr = (runs * 100.0) / ballsFaced;
        return BigDecimal.valueOf(sr).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    /** Calculates bowling economy = runsConceded / (legalBalls / 6.0), rounded to 2 decimals. */
    public static double calculateEconomy(int runsConceded, int legalBalls) {
        return calculateRunRate(runsConceded, legalBalls);
    }

    /** Returns the 1-based over number for a ball delivered when `legalBallsBefore` legal balls are complete. */
    public static int overNumberForBall(int legalBallsBefore) {
        return (Math.max(0, legalBallsBefore) / 6) + 1;
    }

    /** Maps runs in a completed over to its prediction bucket. */
    public static String bucketForRuns(int runs) {
        if (runs <= 5) return "0-5";
        if (runs <= 10) return "6-10";
        return "11+";
    }

    /** Prediction scoring: 10 pts exact, 3 pts adjacent, 0 pts otherwise. */
    public static int scorePrediction(String predictedBucket, String actualBucket) {
        int p = bucketIndex(predictedBucket);
        int a = bucketIndex(actualBucket);
        if (p < 0 || a < 0) return 0;
        int diff = Math.abs(p - a);
        if (diff == 0) return 10;
        if (diff == 1) return 3;
        return 0;
    }

    private static int bucketIndex(String bucket) {
        if (bucket == null) return -1;
        return switch (bucket) {
            case "0-5" -> 0;
            case "6-10" -> 1;
            case "11+" -> 2;
            default -> -1;
        };
    }

    public static boolean shouldRotateStrike(DeliveryOutcome outcome, boolean overJustCompleted) {
        boolean oddRuns = (outcome.runsForStrikeRotation() % 2) == 1;
        return oddRuns ^ overJustCompleted;
    }
}
