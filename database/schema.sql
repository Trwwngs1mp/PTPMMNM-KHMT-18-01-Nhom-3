PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS competitions (
    competition_id INTEGER PRIMARY KEY,
    competition_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seasons (
    competition_id INTEGER NOT NULL,
    season_id INTEGER NOT NULL,
    season_name TEXT NOT NULL,
    PRIMARY KEY (competition_id, season_id),
    FOREIGN KEY (competition_id) REFERENCES competitions (competition_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS matches (
    match_id INTEGER PRIMARY KEY,
    competition_id INTEGER NOT NULL,
    season_id INTEGER NOT NULL,
    match_date TEXT,
    kick_off TEXT,
    home_team TEXT NOT NULL,
    away_team TEXT NOT NULL,
    home_score INTEGER,
    away_score INTEGER,
    source_url TEXT NOT NULL,
    FOREIGN KEY (competition_id, season_id)
        REFERENCES seasons (competition_id, season_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shots (
    event_id TEXT PRIMARY KEY,
    match_id INTEGER NOT NULL,
    team_name TEXT NOT NULL,
    player_name TEXT NOT NULL,
    period INTEGER NOT NULL,
    minute INTEGER NOT NULL,
    second INTEGER NOT NULL,
    x REAL,
    y REAL,
    location_status TEXT NOT NULL CHECK (
        location_status IN ('valid', 'missing', 'out_of_bounds')
    ),
    outcome TEXT NOT NULL,
    body_part TEXT,
    technique TEXT,
    shot_type TEXT,
    source_xg REAL CHECK (source_xg IS NULL OR source_xg BETWEEN 0 AND 1),
    FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_matches_competition_season
    ON matches (competition_id, season_id, match_date);

CREATE INDEX IF NOT EXISTS idx_shots_match_team_period
    ON shots (match_id, team_name, period, minute, second);

CREATE TABLE IF NOT EXISTS dataset_metadata (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS match_imports (
    match_id INTEGER PRIMARY KEY REFERENCES matches (match_id) ON DELETE CASCADE,
    revision TEXT NOT NULL,
    event_hash TEXT,
    event_status TEXT NOT NULL CHECK (event_status IN ('imported', 'missing'))
);
