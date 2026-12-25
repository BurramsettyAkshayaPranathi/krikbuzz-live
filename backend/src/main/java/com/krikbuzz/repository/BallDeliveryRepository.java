package com.krikbuzz.repository;

import com.krikbuzz.entity.BallDelivery;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface BallDeliveryRepository extends JpaRepository<BallDelivery, UUID> {
    List<BallDelivery> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, int since);
    List<BallDelivery> findByMatchIdOrderBySeqAsc(String matchId);
    List<BallDelivery> findByMatchIdAndInningsAndOverNumberOrderBySeqAsc(String matchId, int innings, int overNumber);
    List<BallDelivery> findTop20ByMatchIdOrderBySeqDesc(String matchId);
    void deleteByMatchId(String matchId);
    long countByMatchId(String matchId);
}
