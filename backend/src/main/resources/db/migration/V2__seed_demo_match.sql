-- ==============================================================================
-- Krikbuzz Live - Incremental Seed Data Migration (Idempotent)
-- Seeds the India vs Australia T20 demo match (`demo`), initial innings state,
-- and 11-player rosters per team matching MatchRoster.java exactly.
--
-- Deliberately DOES NOT insert:
--   * ball_deliveries  (simulator owns sequence numbering starting at seq = 1)
--   * ai_commentary    (CommentaryService generates lines from real deliveries)
--   * users/passwords  (AdminSeedService & SampleDataSeedService hash via BCrypt)
-- ==============================================================================

-- 1. Demo Match (`id = 'demo'`)
INSERT INTO matches (
    id,
    title,
    series_name,
    format,
    venue,
    team_a,
    team_a_short,
    team_b,
    team_b_short,
    total_overs,
    status,
    toss_summary,
    current_innings,
    target_runs,
    last_seq,
    result_summary,
    match_cycle,
    created_at,
    updated_at
) VALUES (
    'demo',
    'India vs Australia',
    'Krikbuzz Champions T20 Live',
    'T20',
    'M. Chinnaswamy Stadium, Bengaluru',
    'India',
    'IND',
    'Australia',
    'AUS',
    20,
    'LIVE',
    'India won the toss and elected to bat first',
    1,
    NULL,
    0,
    NULL,
    1,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

-- 2. Initial Innings 1 State (ready for simulator to bowl seq = 1)
INSERT INTO innings_states (
    id,
    match_id,
    innings_number,
    batting_team,
    batting_short,
    bowling_team,
    bowling_short,
    total_runs,
    wickets,
    legal_balls,
    extras_wide,
    extras_no_ball,
    extras_bye,
    extras_leg_bye,
    striker_name,
    non_striker_name,
    bowler_name,
    next_batter_index,
    completed,
    updated_at
) VALUES (
    '11111111-1111-4111-8111-111111111101',
    'demo',
    1,
    'India',
    'IND',
    'Australia',
    'AUS',
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    'Rohit Sharma',
    'Shubman Gill',
    'Mitchell Starc',
    2,
    FALSE,
    CURRENT_TIMESTAMP
)
ON CONFLICT (match_id, innings_number) DO NOTHING;

-- 3. India Playing XI (11 players, Innings 1 batting roster - zeroed stats)
INSERT INTO player_stats (
    id, match_id, innings_number, team_name, player_name, batting_order,
    bat_runs, balls_faced, fours, sixes, is_out, dismissal_text,
    bowl_legal_balls, bowl_runs_conceded, bowl_wickets, updated_at
) VALUES
    ('22222222-2222-4222-8222-000000000101', 'demo', 1, 'India', 'Rohit Sharma',     1,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000102', 'demo', 1, 'India', 'Shubman Gill',     2,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000103', 'demo', 1, 'India', 'Virat Kohli',      3,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000104', 'demo', 1, 'India', 'Suryakumar Yadav', 4,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000105', 'demo', 1, 'India', 'Rishabh Pant',     5,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000106', 'demo', 1, 'India', 'Hardik Pandya',    6,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000107', 'demo', 1, 'India', 'Ravindra Jadeja',  7,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000108', 'demo', 1, 'India', 'Axar Patel',       8,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000109', 'demo', 1, 'India', 'Kuldeep Yadav',    9,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000110', 'demo', 1, 'India', 'Jasprit Bumrah',   10, 0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('22222222-2222-4222-8222-000000000111', 'demo', 1, 'India', 'Arshdeep Singh',   11, 0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP)
ON CONFLICT (match_id, innings_number, player_name) DO NOTHING;

-- 4. Australia Playing XI (11 players, Innings 2 batting roster - zeroed stats)
-- Stored under innings_number = 2 so they do not collide with Australia bowling rows in Innings 1.
INSERT INTO player_stats (
    id, match_id, innings_number, team_name, player_name, batting_order,
    bat_runs, balls_faced, fours, sixes, is_out, dismissal_text,
    bowl_legal_balls, bowl_runs_conceded, bowl_wickets, updated_at
) VALUES
    ('33333333-3333-4333-8333-000000000201', 'demo', 2, 'Australia', 'Travis Head',     1,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000202', 'demo', 2, 'Australia', 'David Warner',    2,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000203', 'demo', 2, 'Australia', 'Mitchell Marsh',  3,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000204', 'demo', 2, 'Australia', 'Glenn Maxwell',   4,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000205', 'demo', 2, 'Australia', 'Marcus Stoinis',  5,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000206', 'demo', 2, 'Australia', 'Tim David',       6,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000207', 'demo', 2, 'Australia', 'Matthew Wade',    7,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000208', 'demo', 2, 'Australia', 'Pat Cummins',     8,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000209', 'demo', 2, 'Australia', 'Mitchell Starc',  9,  0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000210', 'demo', 2, 'Australia', 'Adam Zampa',      10, 0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP),
    ('33333333-3333-4333-8333-000000000211', 'demo', 2, 'Australia', 'Josh Hazlewood',  11, 0, 0, 0, 0, FALSE, NULL, 0, 0, 0, CURRENT_TIMESTAMP)
ON CONFLICT (match_id, innings_number, player_name) DO NOTHING;
