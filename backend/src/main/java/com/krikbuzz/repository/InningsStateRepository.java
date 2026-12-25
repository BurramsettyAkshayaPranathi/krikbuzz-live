package com.krikbuzz.repository;

import com.krikbuzz.entity.InningsState;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InningsStateRepository extends JpaRepository<InningsState, UUID> {
    Optional<InningsState> findByMatchIdAndInningsNumber(String matchId, int inningsNumber);
    List<InningsState> findByMatchIdOrderByInningsNumberAsc(String matchId);
    void deleteByMatchId(String matchId);
}
