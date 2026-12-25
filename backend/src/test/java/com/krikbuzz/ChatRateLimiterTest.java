package com.krikbuzz;

import com.krikbuzz.service.ChatRateLimiter;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ChatRateLimiterTest {

    @Test
    void allowsFiveMessagesWithinTenSecondsAndBlocksSixth() {
        ChatRateLimiter limiter = new ChatRateLimiter();
        UUID user = UUID.randomUUID();
        long t = 1_000_000L;

        for (int i = 0; i < 5; i++) {
            assertEquals(0L, limiter.checkAndConsume(user, t + i * 500L), "Message " + (i + 1) + " should be allowed");
        }
        assertTrue(limiter.checkAndConsume(user, t + 3_000L) > 0, "6th message within 10s must be blocked");
        // After oldest expires (>10s after t), next message succeeds
        assertEquals(0L, limiter.checkAndConsume(user, t + 10_001L));
    }

    @Test
    void rateLimitsAreIndependentPerUser() {
        ChatRateLimiter limiter = new ChatRateLimiter();
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        long t = 5_000_000L;

        for (int i = 0; i < 5; i++) {
            assertEquals(0L, limiter.checkAndConsume(userA, t));
        }
        assertTrue(limiter.checkAndConsume(userA, t + 100L) > 0);
        assertEquals(0L, limiter.checkAndConsume(userB, t + 100L));
    }
}
