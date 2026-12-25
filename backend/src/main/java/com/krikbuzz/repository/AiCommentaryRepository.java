package com.krikbuzz.repository;

import com.krikbuzz.entity.AiCommentary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AiCommentaryRepository extends JpaRepository<AiCommentary, UUID> {
    Optional<AiCommentary> findByMatchIdAndBallSeq(String matchId, int ballSeq);
    List<AiCommentary> findByMatchIdAndBallSeqGreaterThanOrderByBallSeqAsc(String matchId, int since);
    void deleteByMatchId(String matchId);
}
