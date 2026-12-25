# Krikbuzz Live

> **Every Ball. Every Moment. Every Fan.**

A real-time cricket match centre with live ball updates, AI-powered commentary, fan predictions, interactive chat and match intelligence.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS
- **Backend:** Java 17, Spring Boot 3, Spring Security, JWT
- **Database:** Supabase PostgreSQL, Spring Data JPA, Flyway
- **Real-time:** Native WebSocket
- **AI:** Google Gemini API
- **Optional:** Redis Pub/Sub
- **Deployment:** Vercel, Render, Supabase

## Features

- **Authentication:** Signup, login, JWT and FAN/ADMIN role-based authorization.
- **Live Match:** Automatic T20 simulation with ball-by-ball scoring, wickets, extras and over calculations.
- **Real-Time Updates:** WebSocket broadcasting, sequence tracking and reconnect/replay support.
- **Predictions:** Over run predictions with automatic scoring and live leaderboard.
- **Fan Chat:** Real-time match chat, persistent history, rate limiting and AI moderation.
- **AI Commentary:** Asynchronous Gemini-generated ball commentary.
- **Ask the Match:** Match-data-grounded AI question answering.
- **Additional Features:** AI innings summary, optional Redis scaling, PWA offline scorecard, wicket notifications and voice-based Ask the Match.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id` | Match scoreboard |
| GET | `/api/matches/:id/balls?since=:seq` | Ball history |
| WS | `/ws?matchId=:id&since=:seq` | Live updates and replay |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Prediction leaderboard |
| GET | `/api/matches/:id/chat` | Chat history |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask the Match AI |
| POST | `/api/matches/:id/simulate` | Admin simulation control |

## Local Setup

### Prerequisites
- Java 17+
- Maven 3.9+
- Node.js 20+
- Supabase PostgreSQL

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Krikbuzz
```

### 2. Configure environment variables

Create `backend/.env` and `frontend/.env` using their respective `.env.example` files.

Configure database credentials, JWT secret, admin credentials and Gemini API key.

### 3. Start the backend

```bash
cd backend
mvn spring-boot:run
```

Backend: `http://localhost:8080`

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Database

- Supabase PostgreSQL stores application data.
- Flyway manages database schema migrations.
- `V1__init_schema.sql` initializes the schema.
- Subsequent migrations manage schema changes and seed data.

## Testing

Backend tests:

```bash
cd backend
mvn test
```

WebSocket load test:

```bash
node scripts/ws-load-test.mjs ws://localhost:8080 demo 50
```

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Supabase PostgreSQL

Configure production environment variables before deployment. Never commit `.env` files or expose API keys and database credentials.

## AI Usage

Google Gemini is used for:
- Ball-by-ball commentary.
- Fan chat moderation.
- Database-grounded Ask the Match.
- AI-generated innings summaries.

AI pair-programming tools assisted with development, debugging and test creation.

---

**Krikbuzz Live — Every Ball. Every Moment. Every Fan.**