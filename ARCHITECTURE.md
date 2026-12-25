# Krikbuzz Live — Architecture & Technical Defense Guide

This document explains the core architectural decisions, concurrency guarantees, and scaling trade-offs so any reviewer or student can trace and defend every component in a 20-minute walkthrough.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    Client["React 19 Web Client (Vercel / PWA)"] -->|REST + JWT Bearer| API["Spring Boot 3 API (Render)"]
    Client <-->|Native WebSocket /ws?matchId=demo&since=N| WS["MatchSessionRegistry WS Hub"]
    Sim["CricketSimulatorService (every 2.8s)"] -->|1. Persist Tx| DB["Supabase PostgreSQL (Flyway + HikariCP)"]
    Sim -->|2. Publish Ball| Pub["MatchEventPublisher"]
    Pub -->|Single Node| WS
    Pub -.->|Multi-Node G1| Redis["Redis Pub/Sub"]
    Redis -.-> WS
    Sim -.->|3. @Async non-blocking| AI["Gemini AI Services"]
    AI -->|Store commentary & summary| DB
    AI -.->|Publish enrichment| Pub
    API <--> DB
    API -->|Grounded facts only| AI
```

---

## 2. Database Schema (Supabase PostgreSQL via Flyway)

All tables live in `backend/src/main/resources/db/migration/V1__init_schema.sql`:

- **`users`**: UUID PK, unique lowercase `email`, BCrypt `password_hash`, `name`, `role` (`FAN` | `ADMIN`).
- **`matches`**: String PK (`demo`), teams, format, venue, `current_innings`, `target_runs`, `last_seq`, `status`, `match_cycle`.
- **`innings_states`**: Unique `(match_id, innings_number)`. Stores authoritative `total_runs`, `wickets`, `legal_balls`, extras breakdown, striker/non-striker/bowler.
- **`ball_deliveries`**: Unique `(match_id, seq)` + index `(match_id, seq)` for fast replay queries. Stores full ball snapshot (`overs_display`, `run_rate`, `legal_ball`, `extra_type`, `event_label`, `description`).
- **`player_stats`**: Unique `(match_id, innings_number, player_name)`. Accurate batting & bowling cards derived from every ball.
- **`predictions`**: Unique `(user_id, match_id, innings, over_number)` preventing duplicate picks; `scored` boolean prevents double scoring.
- **`chat_messages`**: Persistent room chat with moderation status and `(match_id, created_at DESC)` index.
- **`ai_commentary`**: Unique `(match_id, ball_seq)` populated asynchronously.
- **`innings_summaries`**: Unique `(match_id, innings_number)` storing summary + 3 JSON highlights.

---

## 3. Ball Persistence & Monotonic Sequence Numbering

Inside `CricketSimulatorService.deliverNextBall(...)`:
1. Acquire a **pessimistic write lock** on the `matches` row (`SELECT ... FOR UPDATE`).
2. Assign `seq = match.lastSeq + 1`.
3. Update `innings_states`, `player_stats`, and insert `ball_deliveries` (`uq_ball_match_seq`).
4. Update `match.lastSeq = seq` and commit the database transaction.
5. **Only after persistence succeeds**, publish the JSON ball frame over WebSocket.
6. Kick off `@Async("aiExecutor")` commentary generation (and innings summary when an innings ends).

**Why?** Even if the backend restarts or Gemini hangs for 10 seconds, no sequence number is skipped, corrupted, or delayed.

---

## 4. Race-Free WebSocket Reconnection & Replay (`BUFFERING → REPLAY → DRAIN → LIVE`)

A naive implementation that queries the DB first and then subscribes to live broadcasts has a race condition: any ball broadcast between the DB read and subscription is **lost forever**.

`MatchSessionRegistry` eliminates this race completely:

```mermaid
sequenceDiagram
    participant C as Reconnecting Client (since=5)
    participant H as MatchWebSocketHandler
    participant R as MatchSessionRegistry
    participant DB as PostgreSQL

    C->>H: Connect /ws?matchId=demo&since=5
    H->>R: 1. registerBuffering(demo, session, since=5)
    Note over R: live=false; incoming balls (e.g. seq 8) go into per-session buffer!
    H->>DB: 2. SELECT * FROM ball_deliveries WHERE seq > 5 ORDER BY seq ASC
    DB-->>H: Returns [6, 7]
    H->>R: 3. completeReplayAndGoLive(state, [6, 7])
    Note over R: Inside synchronized(state.lock):
    R-->>C: Send replayed seq=6, seq=7 (lastSentSeq=7)
    R-->>C: Drain buffer -> send seq=8 (drop any seq <= lastSentSeq)
    Note over R: Set live=true
    R-->>C: Future live broadcasts seq=9, 10...
```

Result: **Zero lost balls, zero duplicates, strictly ascending `seq`.**

---

## 5. Accurate Cricket Scoring

Implemented as pure static functions in `CricketScoringEngine`:
- **Overs:** Never use float math (`0.5 + 0.1 = 0.6`). Always store integer `legal_balls` and format as `(legalBalls / 6) + "." + (legalBalls % 6)`.
- **Wides & No-balls:** Increment runs/extras and bowler runs conceded, **do not** increment `legal_balls`. Wides also do not increment `balls_faced`.
- **Byes & Leg-byes:** Count as legal balls, add to team total, **do not** charge bowler runs conceded.
- **Strike rotation:** `oddRuns XOR overJustCompleted`.
- **Run rate:** `(totalRuns * 6.0) / legalBalls` rounded `HALF_UP` to 2 decimals.

---

## 6. Prediction Locking & Scoring

- Bucket mapping: `0–5` → `"0-5"`, `6–10` → `"6-10"`, `11+` → `"11+"`.
- Locking: rejected with HTTP `409` if `currentInnings > innings`, or the target over has already started (any ball exists for `(match, innings, over)`).
- Uniqueness: DB constraint `uq_prediction_user_over (user_id, match_id, innings, over_number)`.
- Scoring: runs atomically when `overJustCompleted` is true, filtering `scored = false` inside the match-locked transaction (`10` exact, `3` adjacent, `0` opposite).

---

## 7. Grounding Gemini & Preventing Hallucinations

`AskTheMatchService` applies 3 layers:
1. **Pre-LLM Guardrail:** Immediately refuses out-of-scope questions (weather, pitch, trivia, future predictions, general knowledge) without wasting tokens.
2. **Retrieval-Augmented Context:** Queries PostgreSQL for exact match summary, innings scores, top batters, top bowlers, and last over ball-by-ball events. Passes *only* those facts inside `MATCH_FACTS`.
3. **Strict Prompt + Fallback:** Gemini is instructed to answer strictly from `MATCH_FACTS` or reply `REFUSE: ...`. If `GEMINI_API_KEY` is missing or times out, a deterministic SQL-backed responder answers accurately with zero hallucination.

---

## 8. Scaling Strategy: What Breaks First at 100,000 Fans?

1. **First bottleneck — Single-Node WebSocket Memory & Broadcast Loop:**
   - 100k concurrent TCP/WS sockets exceed a single free/small instance's file descriptors and heap.
   - Iterating `for (ClientState s : room)` synchronously on one thread stalls tail latency.
   - *Fix:* Run multiple stateless backend nodes behind an L7 load balancer using **Redis Pub/Sub (G1)** (already wired behind `REDIS_ENABLED=true`) so each node holds ~5–10k sockets and fans out asynchronously on bounded sender executors.
2. **Second bottleneck — Database Read Storm on Reconnect Thundering Herd:**
   - If 50k clients drop and reconnect simultaneously, 50k identical `SELECT ... WHERE seq > N` queries hammer PostgreSQL.
   - *Fix:* Keep a hot ring buffer of the last 200 balls in **Redis / in-memory cache** (with PostgreSQL as cold fallback) and enforce jittered exponential backoff on the client (`useMatchSocket.ts`).
3. **Third bottleneck — Per-Ball Match Detail Polling:**
   - On every ball, clients currently refresh `/api/matches/:id` for batting/bowling tables. At 100k fans, push the compact scoreboard delta inside the WebSocket ball frame and cache `/api/matches/:id` at CDN/Redis for 1–2s.
4. **Fourth bottleneck — LLM Rate Limits / Cost:**
   - Generate commentary & summaries once per ball/innings (already done — NOT per fan!). Cache `Ask the Match` answers briefly per `(matchId, seq, normalizedQuestion)`.
