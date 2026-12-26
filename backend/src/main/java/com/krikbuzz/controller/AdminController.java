package com.krikbuzz.controller;

import com.krikbuzz.ai.GeminiClient;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.external.SportScoreService;
import com.krikbuzz.repository.*;
import com.krikbuzz.simulator.CricketSimulatorService;
import com.krikbuzz.websocket.MatchSessionRegistry;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final BallDeliveryRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final ChatMessageRepository chatRepository;
    private final MatchSessionRegistry sessionRegistry;
    private final CricketSimulatorService simulatorService;
    private final GeminiClient geminiClient;
    private final SportScoreService sportScoreService;
    private final AppProperties properties;

    public AdminController(UserRepository userRepository,
                           MatchRepository matchRepository,
                           BallDeliveryRepository ballRepository,
                           PredictionRepository predictionRepository,
                           ChatMessageRepository chatRepository,
                           MatchSessionRegistry sessionRegistry,
                           CricketSimulatorService simulatorService,
                           GeminiClient geminiClient,
                           SportScoreService sportScoreService,
                           AppProperties properties) {
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
        this.predictionRepository = predictionRepository;
        this.chatRepository = chatRepository;
        this.sessionRegistry = sessionRegistry;
        this.simulatorService = simulatorService;
        this.geminiClient = geminiClient;
        this.sportScoreService = sportScoreService;
        this.properties = properties;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        String demoId = properties.simulator().demoMatchId();
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("usersCount", userRepository.count());
        data.put("matchesCount", matchRepository.count());
        data.put("ballsCount", ballRepository.countByMatchId(demoId));
        data.put("predictionsCount", predictionRepository.countByMatchId(demoId));
        data.put("chatMessagesCount", chatRepository.countByMatchId(demoId));
        data.put("activeWebSocketClients", sessionRegistry.countAllClients());
        data.put("simulatorEnabled", properties.simulator().enabled());
        data.put("simulatorPaused", simulatorService.isPaused());
        data.put("simulatorIntervalMs", properties.simulator().intervalMs());
        data.put("geminiConfigured", geminiClient.isConfigured());
        data.put("redisEnabled", properties.redis().enabled());
        data.put("sportScore", sportScoreService.buildStatus());
        return data;
    }

    @PostMapping("/matches/{id}/simulator")
    public Map<String, Object> controlSimulator(
            @PathVariable("id") String matchId,
            @RequestBody Map<String, String> body) {
        String action = body.getOrDefault("action", "ball").toLowerCase();
        return switch (action) {
            case "pause" -> {
                simulatorService.setPaused(true);
                yield Map.of("status", "ok", "paused", true);
            }
            case "resume" -> {
                simulatorService.setPaused(false);
                yield Map.of("status", "ok", "paused", false);
            }
            case "reset" -> {
                int cycle = matchRepository.findById(matchId).map(m -> m.getMatchCycle() + 1).orElse(1);
                simulatorService.resetMatch(matchId, cycle);
                yield Map.of("status", "ok", "action", "reset", "cycle", cycle);
            }
            default -> {
                var ball = simulatorService.deliverNextBall(matchId, null);
                yield Map.of("status", "ok", "ball", ball);
            }
        };
    }
}
