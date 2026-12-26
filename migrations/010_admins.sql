-- 2026-12-26: admin sheriklari
CREATE TABLE IF NOT EXISTS admins (user_id INTEGER PRIMARY KEY, perms TEXT NOT NULL DEFAULT '[]', added_by INTEGER, added_at INTEGER);
