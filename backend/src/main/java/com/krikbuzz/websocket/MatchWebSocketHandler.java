package com.krikbuzz.websocket;

import com.krikbuzz.dto.MatchDtos.BallDto;
import com.krikbuzz.service.MatchQueryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.*;

@Component
public class MatchWebSocketHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketHandler.class);

    private final MatchSessionRegistry registry;
    private final MatchQueryService matchQueryService;

    public MatchWebSocketHandler(MatchSessionRegistry registry, MatchQueryService matchQueryService) {
        this.registry = registry;
        this.matchQueryService = matchQueryService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        URI uri = session.getUri();
        Map<String, String> params = parseQueryParams(uri);
        String matchId = params.getOrDefault("matchId", "demo").trim();
        if (matchId.isEmpty()) matchId = "demo";

        int since = 0;
        String sinceRaw = params.get("since");
        if (sinceRaw != null && !sinceRaw.isBlank()) {
            try {
                since = Math.max(0, Integer.parseInt(sinceRaw.trim()));
            } catch (NumberFormatException ignored) {
                since = 0;
            }
        }

        // Step 1: Register in BUFFERING mode BEFORE reading from DB (race-free!)
        MatchSessionRegistry.ClientState state = registry.registerBuffering(matchId, session, since);

        try {
            // Step 2: Query missed balls strictly ascending from persistent storage
            List<BallDto> missed = matchQueryService.getBallsSince(matchId, since);
            List<Map<String, Object>> replayPayloads = new ArrayList<>(missed.size() + 1);

            for (BallDto ball : missed) {
                replayPayloads.add(toBallWsMessage(ball, true));
            }

            // Step 3: Replay missed balls, drain concurrent live buffer, switch to LIVE
            registry.completeReplayAndGoLive(state, replayPayloads);

            log.debug("WS connected session={} matchId={} since={} replayed={}",
                    session.getId(), matchId, since, missed.size());
        } catch (Exception e) {
            log.error("Failed to replay balls for WS session={} matchId={}", session.getId(), matchId, e);
            registry.unregister(session);
            try { session.close(CloseStatus.SERVER_ERROR); } catch (Exception ignored) {}
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        registry.unregister(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        registry.unregister(session);
    }

    public static Map<String, Object> toBallWsMessage(BallDto ball, boolean replayed) {
        Map<String, Object> msg = new LinkedHashMap<>();
        msg.put("type", "ball");
        msg.put("seq", ball.seq());
        msg.put("replayed", replayed);
        msg.put("matchId", ball.matchId());
        msg.put("ball", ball);
        return msg;
    }

    private Map<String, String> parseQueryParams(URI uri) {
        if (uri == null) return Map.of();
        Map<String, String> result = new HashMap<>();
        UriComponentsBuilder.fromUri(uri).build().getQueryParams()
                .forEach((k, v) -> {
                    if (v != null && !v.isEmpty()) result.put(k, v.get(0));
                });
        return result;
    }
}
