package com.krikbuzz.external;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.external.SportScoreDtos.MatchDetailEnvelope;
import com.krikbuzz.external.SportScoreDtos.MatchesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Server-side HTTP client for SportScore's public cricket widget API.
 * Attribution: https://sportscore.com/
 */
@Component
public class SportScoreClient {
    private static final Logger log = LoggerFactory.getLogger(SportScoreClient.class);

    public enum CallOutcome { OK, DISABLED, PROVIDER_ERROR, NETWORK_ERROR }

    public record ClientResult<T>(CallOutcome outcome, T data, String message) {
        public boolean isOk() { return outcome == CallOutcome.OK && data != null; }
    }

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public SportScoreClient(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        int timeoutMs = Math.max(2000, properties.sportScore().timeoutMs());
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(timeoutMs))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public boolean isEnabled() {
        return properties.sportScore().enabled();
    }

    public ClientResult<MatchesResponse> fetchMatches(int limit) {
        int bounded = Math.max(1, Math.min(50, limit));
        String path = "/api/widget/matches/?sport=cricket&limit=" + bounded;
        return get(path, MatchesResponse.class);
    }

    public ClientResult<MatchDetailEnvelope> fetchMatchBySlug(String slug) {
        String encoded = URLEncoder.encode(slug.trim(), StandardCharsets.UTF_8);
        String path = "/api/widget/match/?sport=cricket&slug=" + encoded;
        return get(path, MatchDetailEnvelope.class);
    }

    public ClientResult<MatchDetailEnvelope> fetchMatchById(String id) {
        String encoded = URLEncoder.encode(id.trim(), StandardCharsets.UTF_8);
        String path = "/api/widget/match/?sport=cricket&id=" + encoded;
        return get(path, MatchDetailEnvelope.class);
    }

    private <T> ClientResult<T> get(String pathAndQuery, Class<T> responseType) {
        if (!isEnabled()) {
            return new ClientResult<>(CallOutcome.DISABLED, null, "SportScore integration is disabled.");
        }

        String baseUrl = properties.sportScore().baseUrl().replaceAll("/+$", "");
        URI uri = URI.create(baseUrl + pathAndQuery);
        int timeoutMs = Math.max(2000, properties.sportScore().timeoutMs());

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(uri)
                    .header("Accept", "application/json")
                    .header("User-Agent", "KrikbuzzLive/1.0 (+https://sportscore.com/)")
                    .timeout(Duration.ofMillis(timeoutMs))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("SportScore API {} returned HTTP {}", pathAndQuery, response.statusCode());
                return new ClientResult<>(CallOutcome.PROVIDER_ERROR, null,
                        "SportScore API returned HTTP " + response.statusCode() + ".");
            }

            T parsed = objectMapper.readValue(response.body(), responseType);
            return new ClientResult<>(CallOutcome.OK, parsed, "ok");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new ClientResult<>(CallOutcome.NETWORK_ERROR, null, "SportScore request interrupted.");
        } catch (Exception e) {
            log.warn("SportScore API {} failed ({}): {}", pathAndQuery, e.getClass().getSimpleName(), e.getMessage());
            return new ClientResult<>(CallOutcome.NETWORK_ERROR, null,
                    "Unable to reach SportScore API right now.");
        }
    }
}
