-- 2026-12-26: dalil kartasi, talabgorlik (23:59 gacha), sovg'a kitoblar va guruh havolasi
ALTER TABLE challenges ADD COLUMN gallery TEXT DEFAULT '';
ALTER TABLE challenges ADD COLUMN group_url TEXT DEFAULT '';
ALTER TABLE challenge_entries ADD COLUMN ok_at INTEGER;
ALTER TABLE challenge_entries ADD COLUMN shared_at INTEGER;
ALTER TABLE challenge_entries ADD COLUMN shared_via TEXT;
