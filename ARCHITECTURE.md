# Krikbuzz Live — Architecture & Technical Defense Guide

This document explains the core architectural decisions, concurrency
behavior, and scaling trade-offs so any reviewer or student can trace
and defend every component in a 20-minute walkthrough.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    Client["React 19 Web Client (PWA)"] -->|"REST + JWT Bearer"| API["Spring Boot 3 API (Render)"]
    Client <-->|"Native WebSocket /ws?matchId=demo&since=N"| WS["WebSocket Handler + MatchSessionRegistry"]
    Sim["CricketSimulatorService (2.8s delay)"] -->|"1. Persist Tx"| DB["PostgreSQL (Flyway + HikariCP)"]
    Sim -->|"2. Publish Ball after commit"| Pub["MatchEventPublisher"]
    Pub -->|"Single Node"| WS
    Pub -.->|"Multi-Node G1"| Redis["Redis Pub/Sub"]
    Redis -.-> WS
    WS -->|"Replay query"| DB
    Sim -.->|"3. @Async non-blocking"| AI["Gemini AI Services"]
    AI -->|"Store commentary & summary"| DB
    AI -.->|"Publish enrichment"| Pub
    API <--> DB
    API -->|"Ask the Match + moderation"| AI
    API -->|"Chat events"| Pub
    API -->|"Real match data"| SS["SportScore API"]
```

---

## 2. Database Schema (PostgreSQL via Flyway)

Tables are created in
`backend/src/main/resources/db/migration/V1__init_schema.sql`.
`V2` seeds the demo match and `V3` adds two columns to `matches`.

- **`users`**: UUID PK, unique lowercase `email`, BCrypt
  `password_hash`, `name`, `role` (`FAN` | `ADMIN`).
- **`matches`**: String PK (`demo`), teams, format, venue,
  `current_innings`, `target_runs`, `last_seq`, `status`,
  `match_cycle`, `data_source`, `bbb_enabled`.
- **`innings_states`**: Unique `(match_id, innings_number)`. Stores
  authoritative `total_runs`, `wickets`, `legal_balls`, extras
  breakdown, striker/non-striker/bowler.
- **`ball_deliveries`**: Unique `(match_id, seq)` + index
  `(match_id, seq)` for fast replay queries. Stores full ball snapshot
  (`overs_display`, `run_rate`, `legal_ball`, `extra_type`,
  `event_label`, `description`).
- **`player_stats`**: Unique
  `(match_id, innings_number, player_name)`. Batting and bowling
  cards updated on every ball.
- **`predictions`**: Unique
  `(user_id, match_id, innings, over_number)` preventing duplicate
  picks; `scored` boolean prevents double scoring.
- **`chat_messages`**: Room chat with moderation status and
  `(match_id, created_at DESC)` index.
- **`ai_commentary`**: Unique `(match_id, ball_seq)` populated
  asynchronously.
- **`innings_summaries`**: Unique `(match_id, innings_number)` storing
  summary + 3 JSON highlights.

**Match reset:** when the demo match restarts, its balls, stats,
predictions, chat, commentary and summaries are deleted.

---

## 3. Ball Persistence & Monotonic Sequence Numbering

Inside `CricketSimulatorService.deliverNextBall(...)`:

1. Acquire a **pessimistic write lock** on the `matches` row
   (`SELECT ... FOR UPDATE`).
2. Assign `seq = match.lastSeq + 1`.
3. Update `innings_states`, `player_stats`, and insert `ball_deliveries`
   (`uq_ball_match_seq`).
4. Update `match.lastSeq = seq` and commit the database transaction.
5. **Only after the commit succeeds**, publish the JSON ball frame over
   WebSocket.
6. Kick off `@Async("aiExecutor")` commentary generation (and innings
   summary when an innings ends).

**Why?** A ball is never broadcast before it is saved, and a slow Gemini
call for commentary does not hold the scoring transaction. After a
backend restart, clients recover saved balls through replay.

---

## 4. Race-Free WebSocket Reconnection & Replay (`BUFFERING → REPLAY → DRAIN → LIVE`)

A naive implementation that queries the DB first and then subscribes to
live broadcasts has a race condition: any ball broadcast between the DB
read and subscription is **missed**.

`MatchSessionRegistry` closes this gap by registering first:

```mermaid
sequenceDiagram
    participant C as Reconnecting Client (since=5)
    participant H as MatchWebSocketHandler
    participant R as MatchSessionRegistry
    participant DB as PostgreSQL

    C->>H: Connect /ws?matchId=demo&since=5
    H->>R: 1. registerBuffering(demo, session, since=5)
    Note over R: live=false. Incoming balls go into per-session buffer.
    H->>DB: 2. SELECT balls WHERE seq > 5 ORDER BY seq ASC
    DB-->>H: Returns [6, 7]
    H->>R: 3. completeReplayAndGoLive(state, [6, 7])
    Note over R: Inside synchronized state lock
    R-->>C: Send replayed seq=6 and seq=7
    R-->>C: Drain buffer and send seq=8
    Note over R: Drop duplicates and set live=true
    R-->>C: Future live broadcasts seq=9, 10...
```

Result: within one match cycle, **no duplicates and ascending `seq`**,
with missed balls replayed (the pre-live buffer holds 500 events).

**Known limitation:** after a match reset `seq` restarts at 1, but the
server keeps each session's old `lastSentSeq`. Connected clients need a
refresh to receive live balls again.

---

## 5. Accurate Cricket Scoring

Implemented as pure static functions in `CricketScoringEngine`:

- **Overs:** Never use float math. Always store integer `legal_balls`
  and format as `(legalBalls / 6) + "." + (legalBalls % 6)`.
- **Wides & No-balls:** Increment runs/extras and bowler runs conceded,
  **do not** increment `legal_balls`. Wides also do not increment
  `balls_faced`.
- **Byes & Leg-byes:** Count as legal balls, add to team total, **do
  not** charge bowler runs conceded.
- **Strike rotation:** `oddRuns XOR overJustCompleted` (the wide penalty
  run is not counted; wickets are handled separately).
- **Run rate:** `(totalRuns * 6.0) / legalBalls` rounded `HALF_UP` to 2
  decimals.

---

## 6. Prediction Locking & Scoring

- Bucket mapping: `0–5` → `"0-5"`, `6–10` → `"6-10"`, `11+` → `"11+"`.
- Locking: rejected with HTTP `409` if the match is completed,
  `currentInnings > innings`, or the target over has already started.
- Uniqueness: DB constraint
  `uq_prediction_user_over (user_id, match_id, innings, over_number)`.
- Scoring: runs atomically when `overJustCompleted` is true, filtering
  `scored = false` inside the match-locked transaction (`10` exact,
  `3` adjacent, `0` otherwise). An over cut short by the end of an
  innings is not scored.

---

## 7. Grounding Gemini & Reducing Hallucinations

`AskTheMatchService` applies 3 layers:

1. **Pre-LLM Guardrail:** Refuses questions containing blocked keywords
   (for example weather, pitch, salary) without spending tokens.
2. **Retrieval-Augmented Context:** Queries PostgreSQL for match
   summary, innings scores, top batters, top bowlers, and last-over
   events, and passes those facts inside `MATCH_FACTS`. Real matches use
   SportScore data instead.
3. **Strict Prompt + Fallback:** Gemini is instructed to answer only
   from `MATCH_FACTS` or reply `REFUSE: ...`. If `GEMINI_API_KEY` is
   missing or the call fails, a rule-based responder answers from the
   same facts.

---

## 8. Scaling Strategy: What Breaks First at 100,000 Fans?

These are proposals, not the current deployment.

1. **Single-node WebSocket memory and broadcast loop**
   - 100k concurrent sockets are too many for one small instance.
   - Sending to each client in a synchronous loop raises latency.
   - *Fix:* Run multiple backend nodes behind an L7 load balancer using
     **Redis Pub/Sub (G1)** (`REDIS_ENABLED=true`), with the simulator
     on one node only and bounded sender executors.
2. **Database read storm on mass reconnect**
   - 50k reconnecting clients mean 50k similar `seq > N` queries.
   - *Fix:* Keep recent balls in a Redis or in-memory ring buffer
     (PostgreSQL as cold fallback) and add jitter to the client backoff
     (`useMatchSocket.ts`).
3. **Match detail refresh on every ball**
   - Clients call `/api/matches/:id` after each ball.
   - *Fix:* Send a compact scoreboard delta in the ball frame and cache
     the endpoint for 1–2s.
4. **LLM rate limits and cost**
   - Commentary and summaries are already generated once per ball or
     innings, not per fan.
   - *Fix:* Cache `Ask the Match` answers briefly by
     `(matchId, seq, normalizedQuestion)`.
