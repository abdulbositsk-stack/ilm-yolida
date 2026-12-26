-- 2026-12-26: qo'shilish muddati va 19:00 dagi kanal e'lonlari (admin tasdig'i bilan)
ALTER TABLE challenges ADD COLUMN join_close TEXT;
CREATE TABLE IF NOT EXISTS channel_posts (day TEXT PRIMARY KEY, text TEXT NOT NULL, image TEXT DEFAULT '', status TEXT DEFAULT 'draft', admin_msg INTEGER, photo_id TEXT, posted_at INTEGER, updated_at INTEGER);
