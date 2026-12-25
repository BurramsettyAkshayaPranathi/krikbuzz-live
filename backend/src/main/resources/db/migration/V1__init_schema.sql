-- Krikbuzz Live - Initial PostgreSQL Schema (Supabase compatible)

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    name            VARCHAR(120) NOT NULL,
    role            VARCHAR(20)  NOT NULL CHECK (role IN ('FAN', 'ADMIN')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE TABLE IF NOT EXISTS matches (
    id                  VARCHAR(64) PRIMARY KEY,
    title               VARCHAR(160) NOT NULL,
    series_name         VARCHAR(160) NOT NULL,
    format              VARCHAR(20)  NOT NULL DEFAULT 'T20',
    venue               VARCHAR(160) NOT NULL,
    team_a              VARCHAR(80)  NOT NULL,
    team_a_short        VARCHAR(12)  NOT NULL,
    team_b              VARCHAR(80)  NOT NULL,
    team_b_short        VARCHAR(12)  NOT NULL,
    total_overs         INT          NOT NULL DEFAULT 20,
    status              VARCHAR(30)  NOT NULL DEFAULT 'LIVE',
    toss_summary        VARCHAR(200) NOT NULL,
    current_innings     INT          NOT NULL DEFAULT 1,
    target_runs         INT,
    last_seq            INT          NOT NULL DEFAULT 0,
    result_summary      VARCHAR(240),
    match_cycle         INT          NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS innings_states (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number      INT          NOT NULL CHECK (innings_number IN (1, 2)),
    batting_team        VARCHAR(80)  NOT NULL,
    batting_short       VARCHAR(12)  NOT NULL,
    bowling_team        VARCHAR(80)  NOT NULL,
    bowling_short       VARCHAR(12)  NOT NULL,
    total_runs          INT          NOT NULL DEFAULT 0,
    wickets             INT          NOT NULL DEFAULT 0,
    legal_balls         INT          NOT NULL DEFAULT 0,
    extras_wide         INT          NOT NULL DEFAULT 0,
    extras_no_ball      INT          NOT NULL DEFAULT 0,
    extras_bye          INT          NOT NULL DEFAULT 0,
    extras_leg_bye      INT          NOT NULL DEFAULT 0,
    striker_name        VARCHAR(100) NOT NULL,
    non_striker_name    VARCHAR(100) NOT NULL,
    bowler_name         VARCHAR(100) NOT NULL,
    next_batter_index   INT          NOT NULL DEFAULT 2,
    completed           BOOLEAN      NOT NULL DEFAULT FALSE,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_innings_match_num UNIQUE (match_id, innings_number)
);

CREATE TABLE IF NOT EXISTS ball_deliveries (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq                 INT          NOT NULL,
    innings             INT          NOT NULL CHECK (innings IN (1, 2)),
    over_number         INT          NOT NULL,
    ball_in_over        INT          NOT NULL,
    legal_ball          BOOLEAN      NOT NULL,
    extra_type          VARCHAR(20)  NOT NULL DEFAULT 'NONE',
    runs_off_bat        INT          NOT NULL DEFAULT 0,
    extras_runs         INT          NOT NULL DEFAULT 0,
    total_ball_runs     INT          NOT NULL DEFAULT 0,
    wicket              BOOLEAN      NOT NULL DEFAULT FALSE,
    wicket_type         VARCHAR(40),
    dismissed_batter    VARCHAR(100),
    batter_name         VARCHAR(100) NOT NULL,
    non_striker_name    VARCHAR(100) NOT NULL,
    bowler_name         VARCHAR(100) NOT NULL,
    batting_team        VARCHAR(80)  NOT NULL,
    bowling_team        VARCHAR(80)  NOT NULL,
    score_runs          INT          NOT NULL,
    score_wickets       INT          NOT NULL,
    legal_balls_total   INT          NOT NULL,
    overs_display       VARCHAR(16)  NOT NULL,
    run_rate            DOUBLE PRECISION NOT NULL,
    event_label         VARCHAR(20)  NOT NULL,
    description         VARCHAR(280) NOT NULL,
    innings_completed   BOOLEAN      NOT NULL DEFAULT FALSE,
    match_completed     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ball_match_seq UNIQUE (match_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_balls_match_seq ON ball_deliveries (match_id, seq);
CREATE INDEX IF NOT EXISTS idx_balls_match_innings_over ON ball_deliveries (match_id, innings, over_number);

CREATE TABLE IF NOT EXISTS player_stats (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number      INT          NOT NULL CHECK (innings_number IN (1, 2)),
    team_name           VARCHAR(80)  NOT NULL,
    player_name         VARCHAR(100) NOT NULL,
    batting_order       INT          NOT NULL DEFAULT 0,
    bat_runs            INT          NOT NULL DEFAULT 0,
    balls_faced         INT          NOT NULL DEFAULT 0,
    fours               INT          NOT NULL DEFAULT 0,
    sixes               INT          NOT NULL DEFAULT 0,
    is_out              BOOLEAN      NOT NULL DEFAULT FALSE,
    dismissal_text      VARCHAR(120),
    bowl_legal_balls    INT          NOT NULL DEFAULT 0,
    bowl_runs_conceded  INT          NOT NULL DEFAULT 0,
    bowl_wickets        INT          NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_player_stats UNIQUE (match_id, innings_number, player_name)
);

CREATE INDEX IF NOT EXISTS idx_player_stats_match ON player_stats (match_id, innings_number);

CREATE TABLE IF NOT EXISTS ai_commentary (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    ball_seq            INT          NOT NULL,
    line_text           VARCHAR(400) NOT NULL,
    source              VARCHAR(20)  NOT NULL DEFAULT 'FALLBACK',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_commentary_match_seq UNIQUE (match_id, ball_seq)
);

CREATE INDEX IF NOT EXISTS idx_commentary_match_seq ON ai_commentary (match_id, ball_seq);

CREATE TABLE IF NOT EXISTS predictions (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    innings             INT          NOT NULL CHECK (innings IN (1, 2)),
    over_number         INT          NOT NULL,
    predicted_bucket    VARCHAR(10)  NOT NULL CHECK (predicted_bucket IN ('0-5', '6-10', '11+')),
    actual_runs         INT,
    actual_bucket       VARCHAR(10),
    points_awarded      INT,
    scored              BOOLEAN      NOT NULL DEFAULT FALSE,
    scored_at           TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_prediction_user_over UNIQUE (user_id, match_id, innings, over_number)
);

CREATE INDEX IF NOT EXISTS idx_predictions_match_innings_over ON predictions (match_id, innings, over_number, scored);
CREATE INDEX IF NOT EXISTS idx_predictions_match_user ON predictions (match_id, user_id);

CREATE TABLE IF NOT EXISTS chat_messages (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    username            VARCHAR(120) NOT NULL,
    message_text        VARCHAR(500) NOT NULL,
    moderation_status   VARCHAR(20)  NOT NULL DEFAULT 'APPROVED',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_match_created ON chat_messages (match_id, created_at DESC);

CREATE TABLE IF NOT EXISTS innings_summaries (
    id                  UUID PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number      INT          NOT NULL CHECK (innings_number IN (1, 2)),
    summary_text        TEXT         NOT NULL,
    highlights_json     TEXT         NOT NULL,
    source              VARCHAR(20)  NOT NULL DEFAULT 'FALLBACK',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_innings_summary UNIQUE (match_id, innings_number)
);
