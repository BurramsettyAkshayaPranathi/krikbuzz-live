# Krikbuzz Live

> **Every Ball. Every Moment. Every Fan.**


> **Note for reviewers:** The backend is hosted on Render's free tier and sleeps when idle.
> The first load may take about a minute. Please wait, then refresh if needed.
> After that, the app responds normally.

A real-time cricket broadcast match centre combining **live SportScore cricket matches & scorecards** with an independent **always-live Demo Arena (`id = demo`)**, sub-second **WebSocket delivery + race-free sequence replay**, **over predictions & live leaderboard**, **rate-limited & AI-moderated fan chat**, and **grounded Gemini AI** commentary and Q&A.

Real match data is **Powered by [SportScore](https://sportscore.com/)**.

---

## Core Features

| ID | Feature | Status |
|---|---|---|
| **M1** | Auth & Roles (`signup`, `login`, `me`, BCrypt, stateless JWT, server-side `FAN`/`ADMIN` enforcement) | Done & tested |
| **M2** | Live Feed & Scoring (`id = demo`, ~2.8s/ball, legal balls/wides/no-balls/byes/leg-byes/wickets, strike rotation, overs from integer `legal_balls` only) | Done & tested |
| **M3** | Native WebSocket Hub (`/ws?matchId=<id>&since=<seq>`, race-free `BUFFERING → REPLAY → DRAIN → LIVE` replay) | Done & tested (50 clients `< 1s`) |
| **M4** | Over Predictions (`0-5`, `6-10`, `11+`, locked when over starts, 1 pick/user/over, `10` exact / `3` adjacent pts, live leaderboard) | Done & tested |
| **M5** | Real-Time Fan Chat (match rooms, 5 msgs / 10s sliding-window rate limiter → `429`, rule + Gemini moderation → `422`) | Done & tested |
| **M6** | Gemini AI (async one-line commentary never blocking WS feed; DB-grounded Ask the Match for demo & SportScore-grounded for real matches with refusals) | Done & tested |
| **M7** | **Night Stadium** responsive UI (`Space Grotesk` + `Barlow Condensed` + `JetBrains Mono`, electric lime & teal accents, accessible controls, loading/empty/error states) | Done & built |
| **SportScore** | Live, upcoming & completed cricket matches, team logos, competitions & batting/bowling scorecards via keyless public widget API (45s TTL cache, strict real/demo separation) | Done & live-schema verified |
| **G1** | Optional Redis Pub/Sub multi-instance WS scaling (`REDIS_ENABLED=true`) | Implemented (not multi-instance live-tested) |
| **G2** | Async AI Innings Summary with 3 grounded highlights on innings end | Implemented |
| **Bonus** | Offline scorecard PWA (`sw.js` + `manifest.json`), browser wicket push alerts, voice Ask the Match | Implemented |

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, React Router, Axios, Lucide React, Native WebSocket API, PWA
- **Backend:** Java 17, Spring Boot 3.4, Spring Security, JWT (`jjwt`), BCrypt, Spring Data JPA, Hibernate, Spring WebSocket, Maven
- **Database:** Supabase PostgreSQL (Session Pooler IPv4), Flyway (`V1`, `V2`, `V3`), HikariCP
- **AI:** Google Gemini API (server-side only via Java `HttpClient`)
- **Real Cricket Data:** SportScore Public Widget API (`https://sportscore.com/api/widget/`) — no API key required
- **Optional Scaling:** Redis Pub/Sub (`REDIS_ENABLED=true`)
- **Deployment:** Vercel (frontend) · Render native Java runtime (`render.yaml`) · Supabase (PostgreSQL)

---

## API Contract (All Evaluation Endpoints Preserved)

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | `{ "status": "ok" }` |
| `POST` | `/api/auth/signup` | Public | `{ email, password, name }` → `{ token, user }` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| `GET` | `/api/auth/me` | Bearer | Current authenticated user |
| `GET` | `/api/matches` | Public | List matches (includes `demo`) |
| `GET` | `/api/matches/{id}/balls?since={seq}` | Public | `{ balls: [...] }` strictly ascending after `since` |
| `WS` | `/ws?matchId={id}&since={seq}` | Public | Replay + live `{ "type": "ball", "seq": N, "ball": {...} }` |
| `POST` | `/api/matches/{id}/predictions` | Bearer | `{ innings, over, bucket }` (`0-5`, `6-10`, `11+`) |
| `GET` | `/api/matches/{id}/leaderboard` | Public/Bearer | Live standings + caller's predictions |
| `GET` | `/api/matches/{id}/chat` | Public | Match chat history |
| `POST` | `/api/matches/{id}/chat` | Bearer | `{ text }` — rate-limited (`429`), moderated (`422`) |
| `POST` | `/api/matches/{id}/ask` | Public | `{ question }` → `{ answer, grounded, refused, source, factsUsed }` |
| `POST` | `/api/matches/{id}/simulate` | **ADMIN** | Deliver next simulated ball (`401` unauth, `403` fan, `400` on real matches) |
| `GET` | `/api/feed/matches` | Public | Live/upcoming/completed SportScore matches + Demo Arena + competitions |
| `GET` | `/api/feed/matches/{id}` | Public | Real match details + batting/bowling scorecard (`bbbNotice` transparent) |
| `GET` | `/api/feed/competitions` | Public | Active cricket competitions derived from live SportScore feed |
| `GET` | `/api/feed/status` | Public | SportScore provider health & cache metadata |
| `GET` | `/api/admin/overview` | **ADMIN** | WS clients, counts, simulator, Gemini & SportScore status |

---

## Local Setup

1. **Copy env templates** (`backend/.env` and `frontend/.env` are gitignored):
   - Backend (`backend/.env.example`): Supabase PostgreSQL Session Pooler URL (`port 5432`, `?sslmode=require`), `JWT_SECRET`, `ADMIN_EMAIL` / `ADMIN_PASSWORD`, optional `GEMINI_API_KEY`, `SPORTSCORE_ENABLED=true`.
   - Frontend (`frontend/.env.example`): `VITE_API_URL=http://localhost:8080`, `VITE_WS_URL=ws://localhost:8080`.
2. **Run backend tests:**
   ```bash
   cd backend
   mvn -B test
   ```
3. **Run backend:**
   ```bash
   cd backend
   mvn spring-boot:run
   ```
4. **Run frontend:**
   ```bash
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```
5. **Run 50-client WS load test:**
   ```bash
   node scripts/ws-load-test.mjs ws://localhost:8080 demo 50
   ```

---

## Attribution

Real cricket match listings, scores, team logos, competitions, and scorecards are **Powered by [SportScore](https://sportscore.com/)**. SportScore does not expose delivery-level ball-by-ball commentary; Krikbuzz Live never fabricates deliveries for real matches.
