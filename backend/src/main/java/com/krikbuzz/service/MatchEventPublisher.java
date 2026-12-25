package com.krikbuzz.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.websocket.MatchSessionRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Publishes match events to the local WebSocket hub, and optionally fans out across
 * multiple backend instances via Redis Pub/Sub when app.redis.enabled=true (G1).
 */
@Service
public class MatchEventPublisher {
    private static final Logger log = LoggerFactory.getLogger(MatchEventPublisher.class);

    private final MatchSessionRegistry registry;
    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate redisTemplate;

    public MatchEventPublisher(MatchSessionRegistry registry,
                               AppProperties properties,
                               ObjectMapper objectMapper,
                               ObjectProvider<StringRedisTemplate> redisTemplateProvider) {
        this.registry = registry;
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.redisTemplate = properties.redis().enabled() ? redisTemplateProvider.getIfAvailable() : null;
    }

    public void publishBall(String matchId, int seq, Map<String, Object> payload) {
        if (redisTemplate != null) {
            publishToRedis(matchId, "ball", seq, payload);
        } else {
            registry.broadcastBall(matchId, seq, payload);
        }
    }

    public void publishEvent(String matchId, Map<String, Object> payload) {
        if (redisTemplate != null) {
            publishToRedis(matchId, "event", -1, payload);
        } else {
            registry.broadcastEvent(matchId, payload);
        }
    }

    public void handleRedisMessage(String rawJson) {
        try {
            Map<String, Object> envelope = objectMapper.readValue(rawJson, new TypeReference<>() {});
            String matchId = String.valueOf(envelope.get("matchId"));
            String kind = String.valueOf(envelope.get("kind"));
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = (Map<String, Object>) envelope.get("payload");
            if ("ball".equals(kind)) {
                int seq = ((Number) envelope.get("seq")).intValue();
                registry.broadcastBall(matchId, seq, payload);
            } else {
                registry.broadcastEvent(matchId, payload);
            }
        } catch (Exception e) {
            log.warn("Failed to process Redis pub/sub message: {}", e.getMessage());
        }
    }

    private void publishToRedis(String matchId, String kind, int seq, Map<String, Object> payload) {
        try {
            Map<String, Object> envelope = new LinkedHashMap<>();
            envelope.put("matchId", matchId);
            envelope.put("kind", kind);
            envelope.put("seq", seq);
            envelope.put("payload", payload);
            redisTemplate.convertAndSend(properties.redis().channel(), objectMapper.writeValueAsString(envelope));
        } catch (Exception e) {
            log.warn("Redis publish failed; falling back to local broadcast: {}", e.getMessage());
            if ("ball".equals(kind)) {
                registry.broadcastBall(matchId, seq, payload);
            } else {
                registry.broadcastEvent(matchId, payload);
            }
        }
    }
}
