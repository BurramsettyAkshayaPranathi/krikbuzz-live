package com.krikbuzz.repository;

import com.krikbuzz.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PredictionRepository extends JpaRepository<Prediction, UUID> {
    Optional<Prediction> findByUserIdAndMatchIdAndInningsAndOverNumber(UUID userId, String matchId, int innings, int overNumber);
    List<Prediction> findByMatchIdAndInningsAndOverNumberAndScoredFalse(String matchId, int innings, int overNumber);
    List<Prediction> findByMatchIdAndUserIdOrderByInningsDescOverNumberDesc(String matchId, UUID userId);
    List<Prediction> findByMatchId(String matchId);
    long countByMatchId(String matchId);
    void deleteByMatchId(String matchId);

    @Query("""
        SELECT p.userId AS userId,
               u.name AS name,
               u.email AS email,
               COALESCE(SUM(p.pointsAwarded), 0) AS totalPoints,
               COUNT(p.id) AS totalPredictions,
               SUM(CASE WHEN p.pointsAwarded = 10 THEN 1 ELSE 0 END) AS exactHits,
               SUM(CASE WHEN p.pointsAwarded = 3 THEN 1 ELSE 0 END) AS adjacentHits
        FROM Prediction p
        JOIN User u ON u.id = p.userId
        WHERE p.matchId = :matchId AND p.scored = true
        GROUP BY p.userId, u.name, u.email
        ORDER BY COALESCE(SUM(p.pointsAwarded), 0) DESC,
                 SUM(CASE WHEN p.pointsAwarded = 10 THEN 1 ELSE 0 END) DESC,
                 u.name ASC
        """)
    List<LeaderboardRow> findLeaderboardByMatchId(@Param("matchId") String matchId);

    interface LeaderboardRow {
        UUID getUserId();
        String getName();
        String getEmail();
        Long getTotalPoints();
        Long getTotalPredictions();
        Long getExactHits();
        Long getAdjacentHits();
    }
}
