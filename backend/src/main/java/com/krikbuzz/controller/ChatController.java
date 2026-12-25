package com.krikbuzz.controller;

import com.krikbuzz.dto.ChatDtos.ChatHistoryResponse;
import com.krikbuzz.dto.ChatDtos.ChatMessageDto;
import com.krikbuzz.dto.ChatDtos.SendChatRequest;
import com.krikbuzz.security.AuthPrincipal;
import com.krikbuzz.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ChatHistoryResponse history(@PathVariable("id") String matchId) {
        return chatService.getHistory(matchId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChatMessageDto send(
            @PathVariable("id") String matchId,
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody SendChatRequest request) {
        return chatService.postMessage(matchId, principal, request);
    }
}
