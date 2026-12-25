package com.krikbuzz.service;

import com.krikbuzz.config.AppProperties;
import com.krikbuzz.entity.*;
import com.krikbuzz.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

/**
 * Idempotent startup seeder for realistic sample FAN users, upcoming predictions,
 * and match chat messages.
 *
 * - Uses Spring Security's existing BCrypt PasswordEncoder (no plaintext/hardcoded secrets).
 * - Never inserts static ball_deliveries or fake ai_commentary.
 * - Preserves all existing data and never creates duplicate rows on restart.
 */
@Component
@Order(2)
public class SampleDataSeedService implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SampleDataSeedService.class);

    private record SampleFan(String email, String name) {}

    private static final List<SampleFan> SAMPLE_FANS = List.of(
            new SampleFan("aarav.fan@krikbuzz.live", "Aarav Sharma"),
            new SampleFan("diya.fan@krikbuzz.live", "Diya Nair"),
            new SampleFan("kabir.fan@krikbuzz.live", "Kabir Verma"),
            new SampleFan("meera.fan@krikbuzz.live", "Meera Iyer")
    );

    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;
    private final PredictionRepository predictionRepository;
    private final ChatMessageRepository chatRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public SampleDataSeedService(UserRepository userRepository,
                                 MatchRepository matchRepository,
                                 InningsStateRepository inningsRepository,
                                 PredictionRepository predictionRepository,
                                 ChatMessageRepository chatRepository,
                                 PasswordEncoder passwordEncoder,
                                 AppProperties properties) {
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.predictionRepository = predictionRepository;
        this.chatRepository = chatRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (properties.seed() != null && !properties.seed().enabled()) {
            return;
        }

        // 1. Seed sample FAN accounts using existing BCrypt PasswordEncoder
        List<User> fans = seedSampleFans();

        String demoMatchId = properties.simulator().demoMatchId();
        Match demoMatch = matchRepository.findById(demoMatchId).orElse(null);
        if (demoMatch == null) {
            log.debug("Demo match '{}' not yet present; skipping sample predictions and chat.", demoMatchId);
            return;
        }

        // 2. Seed rule-compliant sample predictions on upcoming unlocked overs
        seedSamplePredictions(demoMatch, fans);

        // 3. Seed realistic cricket fan chat messages (only when room is empty)
        seedSampleChat(demoMatchId, fans);
    }

    private List<User> seedSampleFans() {
        String configuredPassword = properties.seed() != null ? properties.seed().sampleFanPassword() : null;
        boolean hasConfiguredPassword = configuredPassword != null && !configuredPassword.isBlank();
        int created = 0;

        List<User> resolved = new ArrayList<>(SAMPLE_FANS.size());
        for (SampleFan spec : SAMPLE_FANS) {
            Optional<User> existing = userRepository.findByEmailIgnoreCase(spec.email());
            if (existing.isPresent()) {
                resolved.add(existing.get());
                continue;
            }
            // Never hardcode real credentials: use optional env var or generate an unguessable random secret.
            String rawPassword = hasConfiguredPassword ? configuredPassword : UUID.randomUUID().toString();
            User user = new User(
                    UUID.randomUUID(),
                    spec.email(),
                    passwordEncoder.encode(rawPassword),
                    spec.name(),
                    Role.FAN,
                    Instant.now()
            );
            resolved.add(userRepository.save(user));
            created++;
        }

        if (created > 0) {
            log.info("Seeded {} sample FAN account(s) with BCrypt-hashed passwords.", created);
        }
        return resolved;
    }

    private void seedSamplePredictions(Match match, List<User> fans) {
        if (fans.size() < 4 || "COMPLETED".equals(match.getStatus())) {
            return;
        }
        // Idempotent across restarts: if any sample fan already has predictions for this match, skip.
        boolean alreadySeeded = fans.stream().anyMatch(fan ->
                !predictionRepository.findByMatchIdAndUserIdOrderByInningsDescOverNumberDesc(
                        match.getId(), fan.getId()).isEmpty());
        if (alreadySeeded) {
            return;
        }

        int inningsNum = match.getCurrentInnings();
        InningsState inn = inningsRepository.findByMatchIdAndInningsNumber(match.getId(), inningsNum).orElse(null);
        if (inn == null || inn.isCompleted()) {
            return;
        }

        // Pick the next unstarted over so predictions strictly satisfy locking rules.
        int nextUnlockedOver = (match.getLastSeq() == 0 && inn.getLegalBalls() == 0)
                ? 1
                : (inn.getLegalBalls() / 6) + 2;

        if (nextUnlockedOver > match.getTotalOvers()) {
            return;
        }

        List<PredictionSeed> seeds = List.of(
                new PredictionSeed(fans.get(0), nextUnlockedOver, "6-10"),
                new PredictionSeed(fans.get(1), nextUnlockedOver, "11+"),
                new PredictionSeed(fans.get(2), nextUnlockedOver, "0-5"),
                new PredictionSeed(fans.get(3), Math.min(match.getTotalOvers(), nextUnlockedOver + 1), "6-10")
        );

        int created = 0;
        Instant now = Instant.now();
        for (PredictionSeed s : seeds) {
            boolean exists = predictionRepository
                    .findByUserIdAndMatchIdAndInningsAndOverNumber(s.user().getId(), match.getId(), inningsNum, s.over())
                    .isPresent();
            if (exists) {
                continue;
            }
            Prediction p = new Prediction();
            p.setId(UUID.randomUUID());
            p.setMatchId(match.getId());
            p.setUserId(s.user().getId());
            p.setInnings(inningsNum);
            p.setOverNumber(s.over());
            p.setPredictedBucket(s.bucket());
            p.setScored(false);
            p.setCreatedAt(now);
            predictionRepository.save(p);
            created++;
        }

        if (created > 0) {
            log.info("Seeded {} upcoming sample prediction(s) for match '{}' innings {} starting at over {}.",
                    created, match.getId(), inningsNum, nextUnlockedOver);
        }
    }

    private void seedSampleChat(String matchId, List<User> fans) {
        if (fans.size() < 4 || chatRepository.countByMatchId(matchId) > 0) {
            return;
        }
        Instant base = Instant.now().minusSeconds(45);
        List<ChatSeed> seeds = List.of(
                new ChatSeed(fans.get(0), "Huge T20 clash at Chinnaswamy! India batting first should be a high-scoring game.", base),
                new ChatSeed(fans.get(1), "Mitchell Starc with the new ball against Rohit Sharma is always box office!", base.plusSeconds(10)),
                new ChatSeed(fans.get(2), "Locked in 0-5 for the opening over — expecting tight swing bowling early on.", base.plusSeconds(19)),
                new ChatSeed(fans.get(3), "Short boundaries here though, one pull shot and the over goes past 10 easily!", base.plusSeconds(28)),
                new ChatSeed(fans.get(0), "Drop your over predictions before the ball is bowled — good luck everyone!", base.plusSeconds(36))
        );

        for (ChatSeed s : seeds) {
            ChatMessage msg = new ChatMessage();
            msg.setId(UUID.randomUUID());
            msg.setMatchId(matchId);
            msg.setUserId(s.user().getId());
            msg.setUsername(s.user().getName());
            msg.setMessageText(s.text());
            msg.setModerationStatus("APPROVED");
            msg.setCreatedAt(s.createdAt());
            chatRepository.save(msg);
        }
        log.info("Seeded {} realistic fan chat messages for match '{}'.", seeds.size(), matchId);
    }

    private record PredictionSeed(User user, int over, String bucket) {}
    private record ChatSeed(User user, String text, Instant createdAt) {}
}
