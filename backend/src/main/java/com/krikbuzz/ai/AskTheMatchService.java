package com.krikbuzz.ai;

import com.krikbuzz.dto.AskDtos.AskResponse;
import com.krikbuzz.dto.CricketFeedDtos.*;
import com.krikbuzz.entity.BallDelivery;
import com.krikbuzz.entity.InningsState;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.PlayerStats;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.external.SportScoreService;
import com.krikbuzz.repository.BallDeliveryRepository;
import com.krikbuzz.repository.InningsStateRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PlayerStatsRepository;
import com.krikbuzz.service.CricketScoringEngine;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Grounded "Ask the Match" AI assistant.
 *
 * Anti-hallucination guarantees:
 *  1) Rejects obviously out-of-scope questions BEFORE calling the LLM.
 *  2) Retrieves authoritative stats exclusively from PostgreSQL.
 *  3) Instructs Gemini to answer using ONLY those facts and refuse anything missing.
 *  4) Includes a deterministic grounded responder when Gemini is unavailable.
 */
@Service
public class AskTheMatchService {

    private static final String SYSTEM_PROMPT = """
            You are Krikbuzz Live's grounded Match Analyst.
            Answer the user's question using ONLY the JSON/text facts provided under MATCH_FACTS.
            STRICT RULES:
            1. NEVER invent, estimate, or recall any number, player name, venue detail, weather, pitch report, toss winner detail not explicitly written, historical record, or future prediction.
            2. If the question cannot be answered strictly from MATCH_FACTS, start your response with "REFUSE:" and politely state that the requested information is not available in the current match database.
            3. Keep answers concise (1 to 3 sentences), exact, and factual.
            """;

    private static final List<String> UNSUPPORTED_KEYWORDS = List.of(
            "weather", "rain", "humidity", "temperature", "pitch", "umpire", "referee",
            "wife", "girlfriend", "salary", "net worth", "age", "height", "birthday",
            "who will win", "predict who", "world cup 20", "ipl 20", "head to head",
            "last year", "career", "odi record", "test record", "recipe", "joke",
            "python", "javascript", "stock", "bitcoin", "president", "prime minister",
            "capital of", "ticket price", "streaming", "tv channel"
    );

    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;
    private final PlayerStatsRepository playerStatsRepository;
    private final BallDeliveryRepository ballRepository;
    private final SportScoreService sportScoreService;
    private final GeminiClient geminiClient;

    public AskTheMatchService(MatchRepository matchRepository,
                              InningsStateRepository inningsRepository,
                              PlayerStatsRepository playerStatsRepository,
                              BallDeliveryRepository ballRepository,
                              SportScoreService sportScoreService,
                              GeminiClient geminiClient) {
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.playerStatsRepository = playerStatsRepository;
        this.ballRepository = ballRepository;
        this.sportScoreService = sportScoreService;
        this.geminiClient = geminiClient;
    }

    public AskResponse ask(String matchId, String rawQuestion) {
        String question = rawQuestion.trim();
        String q = question.toLowerCase(Locale.ROOT);

        // Guardrail 1: Fast deterministic refusal for out-of-scope topics
        for (String kw : UNSUPPORTED_KEYWORDS) {
            if (q.contains(kw)) {
                return new AskResponse(
                        "I can only answer questions using stored live match statistics (scores, wickets, run rate, top scorer, bowling figures, last over, and match events). That information is unavailable in the match database.",
                        true, true, "GUARDRAIL", List.of()
                );
            }
        }

        Match match = matchRepository.findById(matchId).orElse(null);

        // Real SportScore match: ground strictly in verified scorecard & match info (no simulated data!)
        if (match == null || "REAL".equalsIgnoreCase(match.getDataSource())) {
            return askRealMatch(matchId, question, q);
        }

        List<InningsState> inningsList = inningsRepository.findByMatchIdOrderByInningsNumberAsc(matchId);
        List<PlayerStats> allStats = playerStatsRepository.findByMatchIdOrderByInningsNumberAscBattingOrderAsc(matchId);
        List<BallDelivery> allBalls = ballRepository.findByMatchIdOrderBySeqAsc(matchId);

        if (allBalls.isEmpty()) {
            return new AskResponse(
                    "No balls have been bowled yet in " + match.getTitle() + ", so live match statistics are not available yet.",
                    true, true, "DATABASE", List.of("match.lastSeq=0")
            );
        }

        // Build authoritative fact bundle from PostgreSQL
        MatchFacts facts = buildFacts(match, inningsList, allStats, allBalls);

        // Guardrail 2: Gemini grounded generation when API key is present
        if (geminiClient.isConfigured()) {
            String prompt = "MATCH_FACTS:\n" + facts.contextText() + "\n\nUSER_QUESTION: " + question;
            Optional<String> reply = geminiClient.generate(SYSTEM_PROMPT, prompt, 0.0, 180);
            if (reply.isPresent()) {
                String answer = reply.get().trim();
                boolean refused = answer.toUpperCase(Locale.ROOT).startsWith("REFUSE:");
                if (refused) {
                    answer = answer.substring("REFUSE:".length()).trim();
                }
                return new AskResponse(answer, true, refused, "GEMINI", facts.usedTags());
            }
        }

        // Guardrail 3: Deterministic grounded fallback answerer (zero hallucination!)
        return deterministicAnswer(q, facts);
    }

    private AskResponse askRealMatch(String matchId, String question, String q) {
        FeedMatchDetailResponse detail = sportScoreService.getRealMatchDetail(matchId);
        if (detail.match() == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND",
                    "Match not found or unavailable from SportScore.");
        }
        FeedMatchDto m = detail.match();
        StringBuilder sb = new StringBuilder();
        List<String> tags = new ArrayList<>();
        sb.append(String.format("Real Match (SportScore): %s | Competition: %s | Venue: %s | Status: %s (%s)\n",
                m.title(), m.competition(), m.venue(), m.statusCategory(), m.statusText()));
        if (m.resultText() != null) sb.append("Result: ").append(m.resultText()).append("\n");
        tags.add("sportscore_match_info");

        if (!m.scores().isEmpty()) {
            for (FeedScoreDto s : m.scores()) {
                sb.append(String.format("Score: %s — %d/%d (%s ov)\n", s.inning(), s.runs(), s.wickets(), s.oversDisplay()));
            }
            tags.add("sportscore_scores");
        }

        FeedBattingRowDto topBatter = null;
        FeedBowlingRowDto topBowler = null;
        if (detail.scorecardAvailable()) {
            tags.add("sportscore_scorecard");
            for (FeedScorecardInningDto inn : detail.scorecard()) {
                sb.append("Innings ").append(inn.inningNumber()).append(" Scorecard (")
                  .append(inn.totalRuns()).append(" runs, extras ").append(inn.extras()).append("):\n");
                for (FeedBattingRowDto b : inn.batting()) {
                    if (topBatter == null || b.runs() > topBatter.runs()) topBatter = b;
                }
                for (FeedBowlingRowDto bw : inn.bowling()) {
                    if (topBowler == null || bw.wickets() > topBowler.wickets()
                            || (bw.wickets() == topBowler.wickets() && bw.runs() < topBowler.runs())) {
                        topBowler = bw;
                    }
                }
                String batSummary = inn.batting().stream()
                        .sorted(Comparator.comparingInt(FeedBattingRowDto::runs).reversed())
                        .limit(5)
                        .map(b -> String.format("%s %d(%d)", b.name(), b.runs(), b.balls()))
                        .collect(Collectors.joining(", "));
                String bowlSummary = inn.bowling().stream()
                        .sorted(Comparator.comparingInt(FeedBowlingRowDto::wickets).reversed())
                        .limit(4)
                        .map(bw -> String.format("%s %d/%d(%s)", bw.name(), bw.wickets(), bw.runs(), bw.oversDisplay()))
                        .collect(Collectors.joining(", "));
                if (!batSummary.isEmpty()) sb.append("Top Batters: ").append(batSummary).append("\n");
                if (!bowlSummary.isEmpty()) sb.append("Top Bowlers: ").append(bowlSummary).append("\n");
            }
        }
        sb.append("Delivery-level data: unavailable from SportScore.\n");

        if (geminiClient.isConfigured()) {
            String prompt = "MATCH_FACTS:\n" + sb + "\n\nUSER_QUESTION: " + question;
            Optional<String> reply = geminiClient.generate(SYSTEM_PROMPT, prompt, 0.0, 180);
            if (reply.isPresent()) {
                String answer = reply.get().trim();
                boolean refused = answer.toUpperCase(Locale.ROOT).startsWith("REFUSE:");
                if (refused) answer = answer.substring("REFUSE:".length()).trim();
                return new AskResponse(answer, true, refused, "GEMINI", tags);
            }
        }

        if (q.contains("last over") || q.contains("previous over") || q.contains("ball by ball") || q.contains("commentary")) {
            return new AskResponse(
                    "Delivery-level ball-by-ball details are not provided by SportScore for this real match. Verified scorecard data only is shown.",
                    true, true, "SPORTSCORE_GROUNDED", tags);
        }
        if ((q.contains("top scorer") || q.contains("highest") || q.contains("most runs")) && topBatter != null) {
            return new AskResponse(
                    String.format("Top scorer from the verified SportScore scorecard is %s with %d runs off %d balls (%dx4, %dx6, %s).",
                            topBatter.name(), topBatter.runs(), topBatter.balls(), topBatter.fours(), topBatter.sixes(), topBatter.dismissalText()),
                    true, false, "SPORTSCORE_GROUNDED", tags);
        }
        if ((q.contains("top bowler") || q.contains("most wickets") || q.contains("best bowler")) && topBowler != null) {
            return new AskResponse(
                    String.format("Leading bowler from the verified SportScore scorecard is %s with %d/%d in %s overs (Econ %.2f).",
                            topBowler.name(), topBowler.wickets(), topBowler.runs(), topBowler.oversDisplay(), topBowler.economy()),
                    true, false, "SPORTSCORE_GROUNDED", tags);
        }
        if (!m.scores().isEmpty() && (q.contains("score") || q.contains("status") || q.contains("match") || q.contains("runs") || q.contains("wicket"))) {
            String scoreLine = m.scores().stream()
                    .map(s -> s.inning() + ": " + s.runs() + "/" + s.wickets() + " (" + s.oversDisplay() + " ov)")
                    .collect(Collectors.joining(" · "));
            return new AskResponse(m.title() + " — " + scoreLine + ". Status: " + m.statusText() + ".",
                    true, false, "SPORTSCORE_GROUNDED", tags);
        }
        return new AskResponse(
                "Based on verified SportScore data for " + m.title() + ": " + m.statusText() + ". Delivery-level stats are unavailable.",
                true, !detail.scorecardAvailable(), "SPORTSCORE_GROUNDED", tags);
    }

    private MatchFacts buildFacts(Match match, List<InningsState> inningsList,
                                  List<PlayerStats> allStats, List<BallDelivery> allBalls) {
        StringBuilder sb = new StringBuilder();
        List<String> tags = new ArrayList<>();

        InningsState current = inningsList.stream()
                .filter(i -> i.getInningsNumber() == match.getCurrentInnings())
                .findFirst()
                .orElse(inningsList.get(inningsList.size() - 1));

        double crr = CricketScoringEngine.calculateRunRate(current.getTotalRuns(), current.getLegalBalls());
        String overs = CricketScoringEngine.formatOvers(current.getLegalBalls());

        sb.append(String.format("Match: %s (%s) at %s | Status: %s | Toss: %s\n",
                match.getTitle(), match.getFormat(), match.getVenue(), match.getStatus(), match.getTossSummary()));
        if (match.getTargetRuns() != null) {
            sb.append("Target: ").append(match.getTargetRuns()).append("\n");
        }
        if (match.getResultSummary() != null) {
            sb.append("Result: ").append(match.getResultSummary()).append("\n");
        }
        tags.add("match_summary");

        for (InningsState inn : inningsList) {
            sb.append(String.format("Innings %d: %s batting %d/%d in %s overs (RR %.2f, extras %d). Crease: %s (striker), %s (non-striker), Bowler: %s.\n",
                    inn.getInningsNumber(), inn.getBattingTeam(), inn.getTotalRuns(), inn.getWickets(),
                    CricketScoringEngine.formatOvers(inn.getLegalBalls()),
                    CricketScoringEngine.calculateRunRate(inn.getTotalRuns(), inn.getLegalBalls()),
                    inn.getTotalExtras(), inn.getStrikerName(), inn.getNonStrikerName(), inn.getBowlerName()));
        }
        tags.add("innings_states");

        PlayerStats topScorer = allStats.stream()
                .max(Comparator.comparingInt(PlayerStats::getBatRuns)
                        .thenComparing(Comparator.comparingInt(PlayerStats::getBallsFaced).reversed()))
                .orElse(null);

        PlayerStats topBowler = allStats.stream()
                .filter(p -> p.getBowlLegalBalls() > 0 || p.getBowlWickets() > 0)
                .max(Comparator.comparingInt(PlayerStats::getBowlWickets)
                        .thenComparing(Comparator.comparingInt(PlayerStats::getBowlRunsConceded).reversed()))
                .orElse(null);

        List<PlayerStats> battersSorted = allStats.stream()
                .filter(p -> p.getBallsFaced() > 0 || p.getBatRuns() > 0 || p.isOut())
                .sorted(Comparator.comparingInt(PlayerStats::getBatRuns).reversed())
                .limit(6)
                .toList();
        if (!battersSorted.isEmpty()) {
            sb.append("Top Batters: ")
                    .append(battersSorted.stream()
                            .map(p -> String.format("%s (%s, Inn %d): %d off %d balls (%dx4, %dx6, %s)",
                                    p.getPlayerName(), p.getTeamName(), p.getInningsNumber(),
                                    p.getBatRuns(), p.getBallsFaced(), p.getFours(), p.getSixes(),
                                    p.isOut() ? "out" : "not out"))
                            .collect(Collectors.joining("; ")))
                    .append("\n");
            tags.add("batting_stats");
        }

        List<PlayerStats> bowlersSorted = allStats.stream()
                .filter(p -> p.getBowlLegalBalls() > 0)
                .sorted(Comparator.comparingInt(PlayerStats::getBowlWickets).reversed()
                        .thenComparingInt(PlayerStats::getBowlRunsConceded))
                .limit(5)
                .toList();
        if (!bowlersSorted.isEmpty()) {
            sb.append("Top Bowlers: ")
                    .append(bowlersSorted.stream()
                            .map(p -> String.format("%s (%s, Inn %d): %d/%d in %s ov",
                                    p.getPlayerName(), p.getTeamName(), p.getInningsNumber(),
                                    p.getBowlWickets(), p.getBowlRunsConceded(),
                                    CricketScoringEngine.formatOvers(p.getBowlLegalBalls())))
                            .collect(Collectors.joining("; ")))
                    .append("\n");
            tags.add("bowling_stats");
        }

        // Last over facts
        BallDelivery latestBall = allBalls.get(allBalls.size() - 1);
        int lastOverNum = latestBall.getOverNumber();
        int lastInn = latestBall.getInnings();
        List<BallDelivery> lastOverBalls = allBalls.stream()
                .filter(b -> b.getInnings() == lastInn && b.getOverNumber() == lastOverNum)
                .toList();
        int lastOverRuns = lastOverBalls.stream().mapToInt(BallDelivery::getTotalBallRuns).sum();
        int lastOverWkts = (int) lastOverBalls.stream().filter(BallDelivery::isWicket).count();
        String lastOverSeq = lastOverBalls.stream().map(BallDelivery::getEventLabel).collect(Collectors.joining(", "));
        sb.append(String.format("Latest Over (Inn %d, Over %d): %d runs, %d wicket(s), deliveries [%s].\n",
                lastInn, lastOverNum, lastOverRuns, lastOverWkts, lastOverSeq));
        tags.add("last_over");

        // Boundaries & wickets totals
        long totalFours = allBalls.stream().filter(b -> b.getRunsOffBat() == 4).count();
        long totalSixes = allBalls.stream().filter(b -> b.getRunsOffBat() == 6).count();
        long totalWickets = allBalls.stream().filter(BallDelivery::isWicket).count();
        sb.append(String.format("Match Totals: %d deliveries logged, %d fours, %d sixes, %d total wickets.\n",
                allBalls.size(), totalFours, totalSixes, totalWickets));

        return new MatchFacts(sb.toString(), tags, match, current, overs, crr,
                topScorer, topBowler, lastInn, lastOverNum, lastOverRuns, lastOverWkts, lastOverSeq,
                totalFours, totalSixes, allBalls.size(), latestBall);
    }

    private AskResponse deterministicAnswer(String q, MatchFacts f) {
        if (q.contains("top scorer") || q.contains("highest scorer") || q.contains("most runs") || q.contains("leading scorer") || q.contains("who scored")) {
            if (f.topScorer() == null) {
                return refused("No batting statistics are available yet.");
            }
            PlayerStats p = f.topScorer();
            return new AskResponse(
                    String.format("The top scorer so far is %s (%s) with %d runs off %d balls (%d fours, %d sixes, %s).",
                            p.getPlayerName(), p.getTeamName(), p.getBatRuns(), p.getBallsFaced(),
                            p.getFours(), p.getSixes(), p.isOut() ? "out" : "not out"),
                    true, false, "DATABASE_GROUNDED", List.of("batting_stats"));
        }
        if (q.contains("top bowler") || q.contains("most wickets") || q.contains("best bowler") || q.contains("leading wicket")) {
            if (f.topBowler() == null) {
                return refused("No bowling statistics are available yet.");
            }
            PlayerStats p = f.topBowler();
            return new AskResponse(
                    String.format("The leading bowler is %s (%s) with %d wicket(s) for %d runs in %s overs.",
                            p.getPlayerName(), p.getTeamName(), p.getBowlWickets(),
                            p.getBowlRunsConceded(), CricketScoringEngine.formatOvers(p.getBowlLegalBalls())),
                    true, false, "DATABASE_GROUNDED", List.of("bowling_stats"));
        }
        if (q.contains("last over") || q.contains("previous over") || q.contains("this over")) {
            return new AskResponse(
                    String.format("Innings %d, Over %d: %d runs and %d wicket(s). Ball-by-ball: %s.",
                            f.lastInn(), f.lastOverNum(), f.lastOverRuns(), f.lastOverWkts(), f.lastOverSeq()),
                    true, false, "DATABASE_GROUNDED", List.of("last_over"));
        }
        if (q.contains("run rate") || q.contains("crr")) {
            return new AskResponse(
                    String.format("%s's current run rate is %.2f (%d/%d in %s overs).",
                            f.current().getBattingTeam(), f.crr(), f.current().getTotalRuns(),
                            f.current().getWickets(), f.overs()),
                    true, false, "DATABASE_GROUNDED", List.of("innings_states"));
        }
        if (q.contains("batting team") || q.contains("who is batting") || q.contains("batting now")) {
            return new AskResponse(
                    String.format("%s is currently batting in Innings %d (%d/%d in %s overs), with %s on strike and %s at the non-striker's end.",
                            f.current().getBattingTeam(), f.current().getInningsNumber(),
                            f.current().getTotalRuns(), f.current().getWickets(), f.overs(),
                            f.current().getStrikerName(), f.current().getNonStrikerName()),
                    true, false, "DATABASE_GROUNDED", List.of("innings_states"));
        }
        if (q.contains("bowler") || q.contains("who is bowling")) {
            return new AskResponse(
                    String.format("%s is currently bowling for %s in Innings %d.",
                            f.current().getBowlerName(), f.current().getBowlingTeam(), f.current().getInningsNumber()),
                    true, false, "DATABASE_GROUNDED", List.of("innings_states"));
        }
        if (q.contains("six") || q.contains("four") || q.contains("boundar")) {
            return new AskResponse(
                    String.format("Across %d logged deliveries in this match, there have been %d fours and %d sixes.",
                            f.ballCount(), f.totalFours(), f.totalSixes()),
                    true, false, "DATABASE_GROUNDED", List.of("match_summary"));
        }
        if (q.contains("wicket")) {
            return new AskResponse(
                    String.format("%s has lost %d wicket(s) in Innings %d (%d/%d in %s overs).",
                            f.current().getBattingTeam(), f.current().getWickets(),
                            f.current().getInningsNumber(), f.current().getTotalRuns(),
                            f.current().getWickets(), f.overs()),
                    true, false, "DATABASE_GROUNDED", List.of("innings_states"));
        }
        if (q.contains("score") || q.contains("total run") || q.contains("runs") || q.contains("over") || q.contains("status") || q.contains("match")) {
            return new AskResponse(
                    String.format("%s (Innings %d): %s are %d/%d in %s overs (RR %.2f). Latest event: %s.",
                            f.match().getTitle(), f.current().getInningsNumber(),
                            f.current().getBattingTeam(), f.current().getTotalRuns(),
                            f.current().getWickets(), f.overs(), f.crr(), f.latestBall().getDescription()),
                    true, false, "DATABASE_GROUNDED", List.of("match_summary", "innings_states"));
        }

        return refused("I can only answer questions backed by stored live match stats (score, wickets, overs, run rate, top scorer, top bowler, last over, batting team, and boundaries).");
    }

    private AskResponse refused(String message) {
        return new AskResponse(message, true, true, "GUARDRAIL", List.of());
    }

    private record MatchFacts(
            String contextText,
            List<String> usedTags,
            Match match,
            InningsState current,
            String overs,
            double crr,
            PlayerStats topScorer,
            PlayerStats topBowler,
            int lastInn,
            int lastOverNum,
            int lastOverRuns,
            int lastOverWkts,
            String lastOverSeq,
            long totalFours,
            long totalSixes,
            int ballCount,
            BallDelivery latestBall
    ) {}
}
