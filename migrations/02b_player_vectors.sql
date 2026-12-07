CREATE TABLE player_vectors (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id INTEGER NOT NULL CHECK(item_id BETWEEN 0 AND 3),
    label TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    PRIMARY KEY(user_id, item_id)
);
ALTER TABLE player_saves ADD COLUMN bridge_open INTEGER NOT NULL DEFAULT 0 CHECK(bridge_open IN (0,1));
ALTER TABLE player_saves ADD COLUMN lake_bridge_open INTEGER NOT NULL DEFAULT 0 CHECK(lake_bridge_open IN (0,1));
ALTER TABLE player_saves ADD COLUMN forest_cuts INTEGER NOT NULL DEFAULT 0 CHECK(forest_cuts BETWEEN 0 AND 3);
