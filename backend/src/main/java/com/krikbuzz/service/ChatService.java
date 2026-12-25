package com.krikbuzz.service;

import com.krikbuzz.ai.ModerationService;
import com.krikbuzz.ai.ModerationService.ModerationResult;
import com.krikbuzz.dto.ChatDtos.ChatHistoryResponse;
import com.krikbuzz.dto.ChatDtos.ChatMessageDto;
import com.krikbuzz.dto.ChatDtos.SendChatRequest;
import com.krikbuzz.entity.ChatMessage;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.ChatMessageRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.security.AuthPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class ChatService {

    private final ChatMessageRepository chatRepository;
    private final MatchRepository matchRepository;
    private final ChatRateLimiter rateLimiter;
    private final ModerationService moderationService;
    private final MatchEventPublisher eventPublisher;

    public ChatService(ChatMessageRepository chatRepository,
                       MatchRepository matchRepository,
                       ChatRateLimiter rateLimiter,
                       ModerationService moderationService,
                       MatchEventPublisher eventPublisher) {
        this.chatRepository = chatRepository;
        this.matchRepository = matchRepository;
        this.rateLimiter = rateLimiter;
        this.moderationService = moderationService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ChatMessageDto postMessage(String matchId, AuthPrincipal user, SendChatRequest req) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found");
        }

        String text = req.text().trim();
        if (text.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_MESSAGE", "Message cannot be empty");
        }

        // 1. Server-side sliding-window rate limit (5 messages per 10s per user)
        long retryAfterMs = rateLimiter.checkAndConsume(user.id(), System.currentTimeMillis());
        if (retryAfterMs > 0) {
            long seconds = Math.max(1, (retryAfterMs + 999) / 1000);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Rate limit exceeded (max 5 messages per 10 seconds). Try again in " + seconds + "s.");
        }

        // 2. AI Moderation (Gemini with safe fallback) -> HTTP 422 for abusive content
        ModerationResult mod = moderationService.moderate(text);
        if (!mod.allowed()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "MESSAGE_BLOCKED",
                    "Message blocked by moderation: " + mod.reason());
        }

        // 3. Persist approved message
        ChatMessage msg = new ChatMessage();
        msg.setId(UUID.randomUUID());
        msg.setMatchId(matchId);
        msg.setUserId(user.id());
        msg.setUsername(user.name());
        msg.setMessageText(text);
        msg.setModerationStatus("APPROVED");
        msg.setCreatedAt(Instant.now());
        chatRepository.save(msg);

        ChatMessageDto dto = toDto(msg);

        // 4. Real-time fan-out over WebSocket
        Map<String, Object> wsMsg = new LinkedHashMap<>();
        wsMsg.put("type", "chat");
        wsMsg.put("matchId", matchId);
        wsMsg.put("message", dto);
        eventPublisher.publishEvent(matchId, wsMsg);

        return dto;
    }

    @Transactional(readOnly = true)
    public ChatHistoryResponse getHistory(String matchId) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found");
        }
        List<ChatMessage> rows = new ArrayList<>(chatRepository.findTop60ByMatchIdOrderByCreatedAtDesc(matchId));
        Collections.reverse(rows);
        return new ChatHistoryResponse(matchId, rows.stream().map(this::toDto).toList());
    }

    private ChatMessageDto toDto(ChatMessage m) {
        return new ChatMessageDto(
                m.getId(),
                m.getMatchId(),
                m.getUserId(),
                m.getUsername(),
                m.getMessageText(),
                m.getModerationStatus(),
                m.getCreatedAt()
        );
    }
}
