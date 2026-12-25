package com.krikbuzz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ChatDtos {
    private ChatDtos() {}

    public record SendChatRequest(
            @NotBlank(message = "Message text cannot be empty")
            @Size(max = 400, message = "Message must be 400 characters or fewer")
            String text
    ) {}

    public record ChatMessageDto(
            UUID id,
            String matchId,
            UUID userId,
            String username,
            String text,
            String moderationStatus,
            Instant createdAt
    ) {}

    public record ChatHistoryResponse(
            String matchId,
            List<ChatMessageDto> messages
    ) {}
}
