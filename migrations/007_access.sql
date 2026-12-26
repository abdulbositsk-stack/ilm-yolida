-- 2026-12-26: kirish shartlari (kanalga 10 do'st, depozit, chellenjga 2 do'st)
ALTER TABLE challenges ADD COLUMN gated INTEGER DEFAULT 0;
ALTER TABLE challenges ADD COLUMN pay_amount INTEGER DEFAULT 25000;
ALTER TABLE challenges ADD COLUMN pay_card TEXT DEFAULT '';
ALTER TABLE challenges ADD COLUMN pay_holder TEXT DEFAULT '';
ALTER TABLE challenges ADD COLUMN invite_goal INTEGER DEFAULT 10;
ALTER TABLE challenges ADD COLUMN ref_goal INTEGER DEFAULT 2;
ALTER TABLE challenge_members ADD COLUMN access TEXT DEFAULT '';
ALTER TABLE challenge_members ADD COLUMN access_at INTEGER;
CREATE TABLE IF NOT EXISTS challenge_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, challenge_id INTEGER NOT NULL, user_id INTEGER NOT NULL, method TEXT NOT NULL, receipt TEXT, status TEXT DEFAULT 'new', created_at INTEGER NOT NULL, decided_at INTEGER, refunded_at INTEGER, UNIQUE (challenge_id, user_id));
CREATE TABLE IF NOT EXISTS channel_invites (user_id INTEGER PRIMARY KEY, link TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS channel_joins (user_id INTEGER PRIMARY KEY, inviter INTEGER NOT NULL, joined_at INTEGER NOT NULL, left_at INTEGER);
CREATE TABLE IF NOT EXISTS challenge_refs (user_id INTEGER NOT NULL, challenge_id INTEGER NOT NULL, inviter INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, challenge_id));
