package com.krikbuzz.external;

import com.krikbuzz.config.AppProperties;
import com.krikbuzz.dto.CricketFeedDtos.*;
import com.krikbuzz.entity.InningsState;
import com.krikbuzz.entity.Match;
import com.krikbuzz.external.SportScoreClient.CallOutcome;
import com.krikbuzz.external.SportScoreClient.ClientResult;
import com.krikbuzz.external.SportScoreDtos.*;
import com.krikbuzz.repository.InningsStateRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.service.CricketScoringEngine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Coordinates cached SportScore API reads, strict status mapping, competition derivation,
 * honest ball-by-ball reporting, and strict separation from the DEMO simulator.
 */
@Service
public class SportScoreService {
    private static final Logger log = LoggerFactory.getLogger(SportScoreService.class);
    private static final String PROVIDER_NAME = "SportScore";
    private static final String ATTRIBUTION_URL = "https://sportscore.com/";

    private final SportScoreClient client;
    private final AppProperties properties;
    private final MatchRepository matchRepository;
    private final InningsStateRepository inningsRepository;

    private final Object matchesLock = new Object();
    private volatile CachedValue<List<FeedMatchDto>> matchesCache;
    private volatile CachedValue<List<CompetitionDto>> competitionsCache;
    private final Map<String, CachedValue<FeedMatchDetailResponse>> detailCache = new ConcurrentHashMap<>();

    private final AtomicBoolean providerAvailable = new AtomicBoolean(false);
    private final AtomicReference<String> lastMessage = new AtomicReference<>("Ready");
    private final AtomicReference<Instant> lastSyncedAt = new AtomicReference<>();

    public SportScoreService(SportScoreClient client,
                             AppProperties properties,
                             MatchRepository matchRepository,
                             InningsStateRepository inningsRepository) {
        this.client = client;
        this.properties = properties;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        if (!client.isEnabled()) {
            lastMessage.set("SportScore integration disabled. Showing the always-live Demo Arena.");
        }
    }

    public FeedMatchesResponse getCategorizedMatches() {
        FeedMatchDto demoMatch = loadDemoMatchSummary();

        if (!client.isEnabled()) {
            return new FeedMatchesResponse(
                    demoMatch, demoMatch, List.of(), List.of(), List.of(), List.of(), buildStatus()
            );
        }

        List<FeedMatchDto> realMatches = getCachedRealMatches();
        List<FeedMatchDto> live = realMatches.stream()
                .filter(m -> "LIVE".equals(m.statusCategory()))
                .toList();
        List<FeedMatchDto> upcoming = realMatches.stream()
                .filter(m -> "UPCOMING".equals(m.statusCategory()))
                .toList();
        List<FeedMatchDto> completed = realMatches.stream()
                .filter(m -> "COMPLETED".equals(m.statusCategory()))
                .toList();
        List<CompetitionDto> competitions = competitionsCache != null ? competitionsCache.value() : deriveCompetitions(realMatches);

        // Featured prioritizes a popular live match with scores, else any live match, else Demo Match
        FeedMatchDto featured = live.stream()
                .filter(m -> m.popularCompetition() && !m.scores().isEmpty())
                .findFirst()
                .or(() -> live.stream().filter(m -> !m.scores().isEmpty()).findFirst())
                .or(() -> live.stream().findFirst())
                .orElse(demoMatch);

        return new FeedMatchesResponse(featured, demoMatch, live, upcoming, completed, competitions, buildStatus());
    }

    public FeedMatchDetailResponse getRealMatchDetail(String matchIdOrSlug) {
        if (!client.isEnabled()) {
            return new FeedMatchDetailResponse(
                    null, List.of(),
                    "SportScore integration is disabled on the backend.",
                    false, buildStatus()
            );
        }

        int ttl = Math.max(30, properties.sportScore().detailCacheTtlSeconds());
        CachedValue<FeedMatchDetailResponse> cached = detailCache.get(matchIdOrSlug);
        if (cached != null && !cached.isExpired(ttl)) {
            return cached.value();
        }

        // SportScore list items expose URL slug; detail endpoint supports both slug= and id=.
        ClientResult<MatchDetailEnvelope> res = matchIdOrSlug.contains("-")
                ? client.fetchMatchBySlug(matchIdOrSlug)
                : client.fetchMatchById(matchIdOrSlug);

        if (!res.isOk() && res.outcome() != CallOutcome.DISABLED) {
            // Secondary lookup with alternate parameter in case caller passed an ID with hyphens or slug without
            res = matchIdOrSlug.contains("-")
                    ? client.fetchMatchById(matchIdOrSlug)
                    : client.fetchMatchBySlug(matchIdOrSlug);
        }

        if (res.isOk() && res.data().match() != null) {
            RawMatch raw = res.data().match();
            providerAvailable.set(true);
            lastSyncedAt.set(Instant.now());
            lastMessage.set("Synced live from SportScore");

            FeedMatchDto matchDto = mapRawMatch(raw, matchIdOrSlug);
            List<FeedScorecardInningDto> scorecard = mapScorecard(raw.scorecard());

            // Persist lightweight REAL match header row so Fan Arena chat FK works without modifying schema
            ensureRealMatchHeaderExists(matchDto);

            String bbbNotice = "SportScore provides real-time scores, innings totals, and batting/bowling scorecards, " +
                    "but does not provide delivery-level ball-by-ball commentary. No simulated deliveries are generated for real matches.";

            FeedMatchDetailResponse response = new FeedMatchDetailResponse(
                    matchDto, scorecard, bbbNotice, !scorecard.isEmpty(), buildStatus()
            );
            detailCache.put(matchIdOrSlug, new CachedValue<>(response, Instant.now()));
            return response;
        }

        providerAvailable.set(false);
        if (res.message() != null && !res.message().isBlank()) {
            lastMessage.set(res.message());
        }
        if (cached != null) {
            return cached.value();
        }
        return new FeedMatchDetailResponse(
                null, List.of(), res.message(), false, buildStatus()
        );
    }

    public CompetitionListResponse getCompetitions() {
        if (!client.isEnabled()) {
            return new CompetitionListResponse(List.of(), buildStatus());
        }
        List<FeedMatchDto> matches = getCachedRealMatches();
        List<CompetitionDto> comps = deriveCompetitions(matches);
        return new CompetitionListResponse(comps, buildStatus());
    }

    public ProviderStatusDto buildStatus() {
        return new ProviderStatusDto(
                PROVIDER_NAME,
                ATTRIBUTION_URL,
                client.isEnabled(),
                client.isEnabled() && providerAvailable.get(),
                "NOT_PROVIDED_BY_SPORTSCORE",
                lastMessage.get(),
                lastSyncedAt.get(),
                matchesCache != null ? matchesCache.value().size() : 0,
                competitionsCache != null ? competitionsCache.value().size() : 0
        );
    }

    private List<FeedMatchDto> getCachedRealMatches() {
        int ttl = Math.max(30, properties.sportScore().matchesCacheTtlSeconds());
        CachedValue<List<FeedMatchDto>> current = matchesCache;
        if (current != null && !current.isExpired(ttl)) {
            return current.value();
        }

        synchronized (matchesLock) {
            if (matchesCache != null && !matchesCache.isExpired(ttl)) {
                return matchesCache.value();
            }

            ClientResult<MatchesResponse> res = client.fetchMatches(50);
            if (res.isOk() && res.data().matches() != null) {
                List<FeedMatchDto> mapped = res.data().matches().stream()
                        .filter(Objects::nonNull)
                        .map(r -> mapRawMatch(r, null))
                        .filter(m -> m.id() != null && !m.id().isBlank() && !"demo".equalsIgnoreCase(m.id()))
                        .toList();

                providerAvailable.set(true);
                lastSyncedAt.set(Instant.now());
                lastMessage.set("Synced " + mapped.size() + " matches from SportScore");

                matchesCache = new CachedValue<>(mapped, Instant.now());
                competitionsCache = new CachedValue<>(deriveCompetitions(mapped), Instant.now());
                return mapped;
            }

            providerAvailable.set(false);
            if (res.message() != null && !res.message().isBlank()) {
                lastMessage.set(res.message());
            }
            return current != null ? current.value() : List.of();
        }
    }

    public static String classifyStatus(String rawStatus, String statusText, String resultText) {
        String s = rawStatus == null ? "" : rawStatus.trim().toLowerCase(Locale.ROOT);
        if (s.equals("finished") || s.equals("ended") || s.equals("completed") || s.equals("cancelled") || s.equals("abandoned")) {
            return "COMPLETED";
        }
        if (s.equals("live") || s.equals("inprogress") || s.equals("in_progress") || s.equals("started")) {
            return "LIVE";
        }
        if (resultText != null && !resultText.isBlank()) {
            String r = resultText.toLowerCase(Locale.ROOT);
            if (r.contains("won by") || r.contains("tied") || r.contains("no result") || r.contains("abandoned")) {
                return "COMPLETED";
            }
        }
        if (statusText != null) {
            String st = statusText.toLowerCase(Locale.ROOT);
            if (st.contains("innings") || st.contains("live") || st.contains("day ")) {
                return "LIVE";
            }
            if (st.contains("finished") || st.contains("ended") || st.contains("complete")) {
                return "COMPLETED";
            }
        }
        return "UPCOMING";
    }

    public static String extractSlugFromUrl(String url, String homeSlug, String awaySlug) {
        if (url != null && !url.isBlank()) {
            String clean = url.trim().replaceAll("/+$", "");
            int idx = clean.lastIndexOf('/');
            if (idx >= 0 && idx + 1 < clean.length()) {
                return clean.substring(idx + 1);
            }
        }
        if (homeSlug != null && !homeSlug.isBlank() && awaySlug != null && !awaySlug.isBlank()) {
            return homeSlug.trim() + "-vs-" + awaySlug.trim();
        }
        return null;
    }

    public FeedMatchDto mapRawMatch(RawMatch r, String fallbackId) {
        String slug = extractSlugFromUrl(r.url(), r.homeSlug(), r.awaySlug());
        String routeId = (slug != null && !slug.isBlank()) ? slug
                : (r.id() != null && !r.id().isBlank() ? r.id() : fallbackId);

        String homeName = nonBlank(r.home(), "Home Team");
        String awayName = nonBlank(r.away(), "Away Team");
        List<FeedTeamDto> teams = List.of(
                new FeedTeamDto(homeName, shortCode(homeName), nonEmptyOrNull(r.homeLogo())),
                new FeedTeamDto(awayName, shortCode(awayName), nonEmptyOrNull(r.awayLogo()))
        );

        List<FeedScoreDto> scores = buildScores(homeName, awayName, r);
        String category = classifyStatus(r.status(), r.statusText(), r.resultText());
        String statusDisplay = nonBlank(r.resultText(), nonBlank(r.statusText(), category));

        String venueText = buildVenue(r.venue(), r.venueCity(), r.country());
        String competition = nonBlank(r.competition(), "International Cricket");
        String format = inferFormat(competition);

        return new FeedMatchDto(
                routeId,
                nonEmptyOrNull(r.id()),
                slug,
                "REAL",
                homeName + " vs " + awayName,
                competition,
                nonEmptyOrNull(r.competitionLogo()),
                nonEmptyOrNull(r.competitionSlug()),
                Boolean.TRUE.equals(r.competitionPopular()),
                nonEmptyOrNull(r.country()),
                format,
                venueText,
                nonEmptyOrNull(r.time()),
                category,
                statusDisplay,
                nonEmptyOrNull(r.resultText()),
                nonEmptyOrNull(r.winner()),
                null,
                false,
                "NOT_PROVIDED_BY_SPORTSCORE",
                teams,
                scores,
                Instant.now()
        );
    }

    private List<FeedScoreDto> buildScores(String homeName, String awayName, RawMatch r) {
        List<FeedScoreDto> list = new ArrayList<>();
        if (r.homeInnings() != null && !r.homeInnings().isEmpty()) {
            for (int i = 0; i < r.homeInnings().size(); i++) {
                RawInningSummary inn = r.homeInnings().get(i);
                int runs = inn.runs() != null ? inn.runs() : 0;
                int wkts = inn.wickets() != null ? inn.wickets() : 0;
                String overs = nonBlank(inn.overs(), "0");
                if (runs == 0 && wkts == 0 && "0".equals(overs)) continue;
                list.add(new FeedScoreDto(
                        r.homeInnings().size() > 1 ? homeName + " Inn " + (i + 1) : homeName,
                        runs, wkts, overs, Boolean.TRUE.equals(inn.superOver())
                ));
            }
        }
        if (r.awayInnings() != null && !r.awayInnings().isEmpty()) {
            for (int i = 0; i < r.awayInnings().size(); i++) {
                RawInningSummary inn = r.awayInnings().get(i);
                int runs = inn.runs() != null ? inn.runs() : 0;
                int wkts = inn.wickets() != null ? inn.wickets() : 0;
                String overs = nonBlank(inn.overs(), "0");
                if (runs == 0 && wkts == 0 && "0".equals(overs)) continue;
                list.add(new FeedScoreDto(
                        r.awayInnings().size() > 1 ? awayName + " Inn " + (i + 1) : awayName,
                        runs, wkts, overs, Boolean.TRUE.equals(inn.superOver())
                ));
            }
        }
        return list;
    }

    private List<FeedScorecardInningDto> mapScorecard(RawScorecard sc) {
        if (sc == null || sc.innings() == null || sc.innings().isEmpty()) return List.of();
        List<FeedScorecardInningDto> out = new ArrayList<>();
        for (RawScorecardInning inn : sc.innings()) {
            int num = inn.inning() != null ? inn.inning() : out.size() + 1;
            List<FeedBattingRowDto> batting = inn.batting() == null ? List.of() : inn.batting().stream()
                    .map(b -> new FeedBattingRowDto(
                            nonBlank(b.name(), "Batter"),
                            nonBlank(b.dismissal(), Boolean.TRUE.equals(b.out()) ? "out" : "not out"),
                            b.runs() != null ? b.runs() : 0,
                            b.balls() != null ? b.balls() : 0,
                            b.fours() != null ? b.fours() : 0,
                            b.sixes() != null ? b.sixes() : 0,
                            parseDoubleSafe(b.sr()),
                            Boolean.TRUE.equals(b.out())
                    )).toList();

            List<FeedBowlingRowDto> bowling = inn.bowling() == null ? List.of() : inn.bowling().stream()
                    .map(bw -> new FeedBowlingRowDto(
                            nonBlank(bw.name(), "Bowler"),
                            bw.overs() != null ? formatOversNumber(bw.overs()) : "0",
                            bw.maidens() != null ? bw.maidens() : 0,
                            bw.runs() != null ? bw.runs() : 0,
                            bw.wickets() != null ? bw.wickets() : 0,
                            parseDoubleSafe(bw.econ())
                    )).toList();

            out.add(new FeedScorecardInningDto(
                    num,
                    "Innings " + num,
                    inn.battingRuns() != null ? inn.battingRuns() : 0,
                    inn.battingBalls() != null ? inn.battingBalls() : 0,
                    inn.extras() != null ? inn.extras() : 0,
                    batting,
                    bowling
            ));
        }
        return out;
    }

    private List<CompetitionDto> deriveCompetitions(List<FeedMatchDto> matches) {
        Map<String, List<FeedMatchDto>> grouped = new LinkedHashMap<>();
        for (FeedMatchDto m : matches) {
            String key = nonBlank(m.competitionSlug(), m.competition());
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(m);
        }
        return grouped.entrySet().stream()
                .map(e -> {
                    FeedMatchDto sample = e.getValue().get(0);
                    int liveCount = (int) e.getValue().stream().filter(m -> "LIVE".equals(m.statusCategory())).count();
                    return new CompetitionDto(
                            e.getKey(),
                            sample.competition(),
                            sample.competitionLogo(),
                            sample.country(),
                            sample.popularCompetition(),
                            e.getValue().size(),
                            liveCount
                    );
                })
                .sorted(Comparator.comparing(CompetitionDto::popular).reversed()
                        .thenComparing(Comparator.comparingInt(CompetitionDto::liveCount).reversed())
                        .thenComparing(Comparator.comparingInt(CompetitionDto::matchCount).reversed()))
                .limit(12)
                .toList();
    }

    private FeedMatchDto loadDemoMatchSummary() {
        Match m = matchRepository.findById(properties.simulator().demoMatchId()).orElse(null);
        if (m == null) return null;
        List<InningsState> innings = inningsRepository.findByMatchIdOrderByInningsNumberAsc(m.getId());
        List<FeedScoreDto> scores = innings.stream()
                .map(i -> new FeedScoreDto(
                        i.getBattingTeam(),
                        i.getTotalRuns(),
                        i.getWickets(),
                        CricketScoringEngine.formatOvers(i.getLegalBalls()),
                        false
                )).toList();

        return new FeedMatchDto(
                m.getId(),
                m.getId(),
                m.getId(),
                "DEMO",
                m.getTitle(),
                m.getSeriesName(),
                null,
                "krikbuzz-demo-arena",
                true,
                "India",
                m.getFormat(),
                m.getVenue(),
                m.getUpdatedAt().toString(),
                "COMPLETED".equals(m.getStatus()) ? "COMPLETED" : "LIVE",
                m.getResultSummary() != null ? m.getResultSummary() : "Live ball-by-ball simulation (~2.8s/ball)",
                m.getResultSummary(),
                null,
                m.getTossSummary(),
                true,
                "AVAILABLE",
                List.of(
                        new FeedTeamDto(m.getTeamA(), m.getTeamAShort(), null),
                        new FeedTeamDto(m.getTeamB(), m.getTeamBShort(), null)
                ),
                scores,
                m.getUpdatedAt()
        );
    }

    @Transactional
    protected void ensureRealMatchHeaderExists(FeedMatchDto dto) {
        if (dto == null || "demo".equalsIgnoreCase(dto.id())) return;
        try {
            String safeId = trim(dto.id(), 64);
            Match existing = matchRepository.findById(safeId).orElse(null);
            if (existing != null) {
                if ("REAL".equals(existing.getDataSource())) {
                    existing.setStatus(dto.statusCategory());
                    existing.setUpdatedAt(Instant.now());
                    matchRepository.save(existing);
                }
                return;
            }
            Instant now = Instant.now();
            Match m = new Match();
            m.setId(safeId);
            m.setTitle(trim(dto.title(), 160));
            m.setSeriesName(trim(dto.competition(), 160));
            m.setFormat(trim(dto.format(), 20));
            m.setVenue(trim(dto.venue(), 160));
            FeedTeamDto t1 = dto.teams().size() > 0 ? dto.teams().get(0) : new FeedTeamDto("Home", "HOM", null);
            FeedTeamDto t2 = dto.teams().size() > 1 ? dto.teams().get(1) : new FeedTeamDto("Away", "AWY", null);
            m.setTeamA(trim(t1.name(), 80));
            m.setTeamAShort(trim(t1.shortName(), 12));
            m.setTeamB(trim(t2.name(), 80));
            m.setTeamBShort(trim(t2.shortName(), 12));
            m.setTotalOvers("ODI".equalsIgnoreCase(dto.format()) ? 50 : ("TEST".equalsIgnoreCase(dto.format()) ? 90 : 20));
            m.setStatus(dto.statusCategory());
            m.setTossSummary(trim(dto.statusText(), 200));
            m.setCurrentInnings(Math.max(1, dto.scores().size()));
            m.setLastSeq(0);
            m.setMatchCycle(1);
            m.setDataSource("REAL");
            m.setBbbEnabled(false);
            m.setCreatedAt(now);
            m.setUpdatedAt(now);
            matchRepository.save(m);
        } catch (Exception e) {
            log.debug("Could not upsert REAL match header '{}': {}", dto.id(), e.getMessage());
        }
    }

    private String inferFormat(String competition) {
        String c = competition.toLowerCase(Locale.ROOT);
        if (c.contains("t20") || c.contains("bbl") || c.contains("big bash") || c.contains("ipl") || c.contains("psl") || c.contains("sa20") || c.contains("ilt20")) return "T20";
        if (c.contains("test") || c.contains("trophy") && c.contains("ranji") || c.contains("shield") || c.contains("championship")) return "TEST";
        if (c.contains("odi") || c.contains("one-day") || c.contains("one day") || c.contains("list a") || c.contains("super50")) return "ODI";
        if (c.contains("t10")) return "T10";
        return "CRICKET";
    }

    private String buildVenue(String venue, String city, String country) {
        List<String> parts = new ArrayList<>();
        if (venue != null && !venue.isBlank()) parts.add(venue.trim());
        if (city != null && !city.isBlank()) parts.add(city.trim());
        if (parts.isEmpty() && country != null && !country.isBlank()) parts.add(country.trim());
        return parts.isEmpty() ? "Venue TBA" : String.join(", ", parts);
    }

    private String shortCode(String name) {
        if (name == null || name.isBlank()) return "TM";
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) return parts[0].substring(0, Math.min(3, parts[0].length())).toUpperCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(3, parts.length); i++) {
            if (!parts[i].isEmpty()) sb.append(parts[i].charAt(0));
        }
        return sb.toString().toUpperCase(Locale.ROOT);
    }

    private double parseDoubleSafe(String raw) {
        if (raw == null || raw.isBlank()) return 0.0;
        try { return Double.parseDouble(raw.trim()); } catch (NumberFormatException e) { return 0.0; }
    }

    private String formatOversNumber(double ov) {
        if (ov == Math.rint(ov)) return String.valueOf((int) ov);
        return String.valueOf(ov);
    }

    private String nonBlank(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }

    private String nonEmptyOrNull(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }

    private String trim(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max) : s;
    }

    private record CachedValue<T>(T value, Instant cachedAt) {
        boolean isExpired(int ttlSeconds) {
            return Instant.now().isAfter(cachedAt.plusSeconds(ttlSeconds));
        }
    }
}
