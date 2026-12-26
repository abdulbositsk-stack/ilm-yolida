-- 2026-12-26: muhim sabab, guruh statistikasi
ALTER TABLE challenges ADD COLUMN group_chat INTEGER;
ALTER TABLE challenges ADD COLUMN stats_on INTEGER DEFAULT 0;
ALTER TABLE challenges ADD COLUMN last_stats_day TEXT;
CREATE TABLE IF NOT EXISTS challenge_excuses (id INTEGER PRIMARY KEY AUTOINCREMENT, challenge_id INTEGER NOT NULL, user_id INTEGER NOT NULL, day TEXT NOT NULL, reason TEXT NOT NULL, status TEXT DEFAULT 'new', created_at INTEGER NOT NULL, decided_at INTEGER, UNIQUE (challenge_id, user_id, day));
