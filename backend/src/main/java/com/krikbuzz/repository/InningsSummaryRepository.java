package com.krikbuzz.repository;

import com.krikbuzz.entity.InningsSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InningsSummaryRepository extends JpaRepository<InningsSummary, UUID> {
    Optional<InningsSummary> findByMatchIdAndInningsNumber(String matchId, int inningsNumber);
    List<InningsSummary> findByMatchIdOrderByInningsNumberAsc(String matchId);
    void deleteByMatchId(String matchId);
}
