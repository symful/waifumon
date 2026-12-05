-- Kolom baru pada player_saves ditambahkan dari Rust (migration_02 di main.rs)
-- setelah dicek lewat pragma_table_info, karena SQLite belum punya
-- "ALTER TABLE ... ADD COLUMN IF NOT EXISTS". Berkas ini boleh dijalankan berulang.
CREATE TABLE IF NOT EXISTS battles (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leagues (
    id INTEGER PRIMARY KEY,
    division TEXT NOT NULL,
    format INTEGER NOT NULL,
    invite TEXT NOT NULL UNIQUE,
    phase TEXT NOT NULL DEFAULT 'open',
    data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS league_queue ON leagues(division, format, phase);
