ALTER TABLE player_saves ADD COLUMN spotted_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE player_saves ADD COLUMN expedition TEXT NOT NULL DEFAULT '{}';

CREATE TABLE battles (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL
);

CREATE TABLE leagues (
    id INTEGER PRIMARY KEY,
    division TEXT NOT NULL,
    format INTEGER NOT NULL,
    invite TEXT NOT NULL UNIQUE,
    phase TEXT NOT NULL DEFAULT 'open',
    data TEXT NOT NULL
);
CREATE INDEX league_queue ON leagues(division, format, phase);
