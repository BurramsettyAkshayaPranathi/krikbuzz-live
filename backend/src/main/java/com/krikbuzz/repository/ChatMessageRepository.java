package com.krikbuzz.repository;

import com.krikbuzz.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findTop60ByMatchIdOrderByCreatedAtDesc(String matchId);
    long countByMatchId(String matchId);
}
