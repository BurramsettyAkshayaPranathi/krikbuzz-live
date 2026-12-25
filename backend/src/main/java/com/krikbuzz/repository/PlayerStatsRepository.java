package com.krikbuzz.repository;

import com.krikbuzz.entity.PlayerStats;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlayerStatsRepository extends JpaRepository<PlayerStats, UUID> {
    Optional<PlayerStats> findByMatchIdAndInningsNumberAndPlayerName(String matchId, int inningsNumber, String playerName);
    List<PlayerStats> findByMatchIdAndInningsNumberOrderByBattingOrderAsc(String matchId, int inningsNumber);
    List<PlayerStats> findByMatchIdOrderByInningsNumberAscBattingOrderAsc(String matchId);
    void deleteByMatchId(String matchId);
}
