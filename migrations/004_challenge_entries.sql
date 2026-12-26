-- 2026-12-26: chellenj kundaligi (betdan-betgacha, iqtibos, xulosa) va admin navbati
ALTER TABLE challenge_members ADD COLUMN book_id INTEGER;
CREATE TABLE IF NOT EXISTS challenge_entries (id INTEGER PRIMARY KEY AUTOINCREMENT, challenge_id INTEGER NOT NULL, user_id INTEGER NOT NULL, day TEXT NOT NULL, from_page INTEGER NOT NULL, to_page INTEGER NOT NULL, quotes TEXT DEFAULT '', summary TEXT DEFAULT '', status TEXT DEFAULT 'new', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, sent_at INTEGER, UNIQUE (challenge_id, user_id, day));
CREATE INDEX IF NOT EXISTS ce_status ON challenge_entries(status, challenge_id);
