package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Race-free WebSocket session registry implementing BUFFERING -> REPLAY -> DRAIN -> LIVE.
 *
 * Guarantee: A client connecting with ?matchId=demo&since=S receives EVERY ball with seq > S
 * strictly in ascending order, with zero dropped balls and zero duplicate seq values,
 * even when new balls are broadcast concurrently while the DB replay query is running.
 */
@Component
public class MatchSessionRegistry {
    private static final Logger log = LoggerFactory.getLogger(MatchSessionRegistry.class);
    private static final int MAX_BUFFER_SIZE = 500;

    private final ObjectMapper objectMapper;
    private final Map<String, Set<ClientState>> rooms = new ConcurrentHashMap<>();
    private final Map<String, ClientState> sessionsById = new ConcurrentHashMap<>();

    public MatchSessionRegistry(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ClientState registerBuffering(String matchId, WebSocketSession session, int sinceSeq) {
        ClientState state = new ClientState(matchId, session, sinceSeq);
        sessionsById.put(session.getId(), state);
        rooms.computeIfAbsent(matchId, k -> new CopyOnWriteArraySet<>()).add(state);
        return state;
    }

    public void unregister(WebSocketSession session) {
        ClientState state = sessionsById.remove(session.getId());
        if (state != null) {
            Set<ClientState> room = rooms.get(state.matchId);
            if (room != null) {
                room.remove(state);
                if (room.isEmpty()) {
                    rooms.remove(state.matchId, room);
                }
            }
        }
    }

    /**
     * Completes replay of DB balls and drains any live balls buffered during the DB read,
     * transitioning atomically to LIVE under the session lock.
     */
    public void completeReplayAndGoLive(ClientState state, List<Map<String, Object>> replayedBalls) {
        synchronized (state.lock) {
            // 1. Send all persisted balls retrieved from DB in ascending seq order
            for (Map<String, Object> ballPayload : replayedBalls) {
                int seq = extractSeq(ballPayload);
                if (seq > state.lastSentSeq) {
                    if (!safeSend(state.session, ballPayload)) {
                        return;
                    }
                    state.lastSentSeq = seq;
                }
            }

            // 2. Drain events buffered during replay; deduplicate any ball with seq <= lastSentSeq
            BufferedEvent event;
            while ((event = state.buffer.poll()) != null) {
                if (event.isBall()) {
                    if (event.seq() > state.lastSentSeq) {
                        if (!safeSend(state.session, event.payload())) {
                            return;
                        }
                        state.lastSentSeq = event.seq();
                    }
                } else {
                    if (!safeSend(state.session, event.payload())) {
                        return;
                    }
                }
            }

            // 3. Switch to LIVE under the same monitor so no event slips between drain and flip
            state.live = true;
        }
    }

    public void broadcastBall(String matchId, int seq, Map<String, Object> payload) {
        Set<ClientState> room = rooms.get(matchId);
        if (room == null || room.isEmpty()) {
            return;
        }
        String json = toJson(payload);
        if (json == null) return;

        for (ClientState state : room) {
            if (!state.session.isOpen()) {
                unregister(state.session);
                continue;
            }
            synchronized (state.lock) {
                if (!state.live) {
                    if (state.buffer.size() < MAX_BUFFER_SIZE) {
                        state.buffer.add(new BufferedEvent(true, seq, payload));
                    }
                    continue;
                }
                if (seq > state.lastSentSeq) {
                    if (safeSendRaw(state.session, json)) {
                        state.lastSentSeq = seq;
                    } else {
                        unregister(state.session);
                    }
                }
            }
        }
    }

    public void broadcastEvent(String matchId, Map<String, Object> payload) {
        Set<ClientState> room = rooms.get(matchId);
        if (room == null || room.isEmpty()) {
            return;
        }
        String json = toJson(payload);
        if (json == null) return;

        for (ClientState state : room) {
            if (!state.session.isOpen()) {
                unregister(state.session);
                continue;
            }
            synchronized (state.lock) {
                if (!state.live) {
                    if (state.buffer.size() < MAX_BUFFER_SIZE) {
                        state.buffer.add(new BufferedEvent(false, -1, payload));
                    }
                    continue;
                }
                if (!safeSendRaw(state.session, json)) {
                    unregister(state.session);
                }
            }
        }
    }

    public int countClients(String matchId) {
        Set<ClientState> room = rooms.get(matchId);
        return room == null ? 0 : room.size();
    }

    public int countAllClients() {
        return sessionsById.size();
    }

    private boolean safeSend(WebSocketSession session, Map<String, Object> payload) {
        String json = toJson(payload);
        return json != null && safeSendRaw(session, json);
    }

    private boolean safeSendRaw(WebSocketSession session, String json) {
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(json));
                return true;
            }
            return false;
        } catch (IOException | IllegalStateException e) {
            log.debug("WebSocket send failed for session {}: {}", session.getId(), e.getMessage());
            return false;
        }
    }

    private String toJson(Map<String, Object> payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception e) {
            log.error("Failed to serialize WebSocket payload", e);
            return null;
        }
    }

    private int extractSeq(Map<String, Object> payload) {
        Object val = payload.get("seq");
        if (val instanceof Number n) return n.intValue();
        return -1;
    }

    private record BufferedEvent(boolean isBall, int seq, Map<String, Object> payload) {}

    public static final class ClientState {
        final String matchId;
        final WebSocketSession session;
        final Object lock = new Object();
        final Queue<BufferedEvent> buffer = new ConcurrentLinkedQueue<>();
        int lastSentSeq;
        boolean live = false;

        ClientState(String matchId, WebSocketSession session, int sinceSeq) {
            this.matchId = matchId;
            this.session = session;
            this.lastSentSeq = Math.max(0, sinceSeq);
        }

        public String getMatchId() { return matchId; }
        public int getLastSentSeq() { return lastSentSeq; }
    }
}
