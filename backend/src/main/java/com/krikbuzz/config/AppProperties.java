package com.krikbuzz.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Cors cors,
        Admin admin,
        Gemini gemini,
        SportScore sportScore,
        Simulator simulator,
        Redis redis,
        Seed seed
) {
    public record Jwt(String secret, long expirationMs) {}

    public record Cors(String allowedOrigins) {
        public List<String> originList() {
            if (allowedOrigins == null || allowedOrigins.isBlank()) {
                return List.of("http://localhost:5173");
            }
            return Arrays.stream(allowedOrigins.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
        }
    }

    public record Admin(String email, String password, String name) {}

    public record Gemini(String apiKey, String model, String baseUrl, int timeoutMs) {
        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank() && !apiKey.startsWith("YOUR_");
        }
    }

    public record SportScore(
            String baseUrl,
            boolean enabled,
            int timeoutMs,
            int matchesCacheTtlSeconds,
            int detailCacheTtlSeconds
    ) {}

    public record Simulator(
            boolean enabled,
            long intervalMs,
            String demoMatchId,
            int totalOvers,
            long loopDelayMs
    ) {}

    public record Redis(boolean enabled, String channel) {}

    public record Seed(boolean enabled, String sampleFanPassword) {}
}
