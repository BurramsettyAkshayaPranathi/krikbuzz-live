package com.krikbuzz.service;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window per-user chat rate limiter: max 5 messages per 10 seconds.
 */
@Component
public class ChatRateLimiter {
    public static final int MAX_MESSAGES = 5;
    public static final long WINDOW_MS = 10_000L;

    private final ConcurrentHashMap<UUID, Deque<Long>> userTimestamps = new ConcurrentHashMap<>();

    /**
     * Checks and records a chat send attempt.
     * @return 0 if allowed, or retry-after milliseconds (> 0) if rate-limited.
     */
    public long checkAndConsume(UUID userId, long nowMs) {
        Deque<Long> deque = userTimestamps.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (deque) {
            long cutoff = nowMs - WINDOW_MS;
            while (!deque.isEmpty() && deque.peekFirst() <= cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= MAX_MESSAGES) {
                long oldest = deque.peekFirst();
                return Math.max(100L, (oldest + WINDOW_MS) - nowMs);
            }
            deque.addLast(nowMs);
            return 0L;
        }
    }

    public void reset(UUID userId) {
        userTimestamps.remove(userId);
    }
}
