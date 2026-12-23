-- 2026-12-24: kitob progressi va "shu kitobni kim o'qiyapti"
-- Mavjud bazada D1 → Console orqali bir marta ishga tushiriladi.
ALTER TABLE books ADD COLUMN total_pages INTEGER DEFAULT 0;
ALTER TABLE books ADD COLUMN cur_page INTEGER DEFAULT 0;
ALTER TABLE books ADD COLUMN bkey TEXT;
CREATE INDEX IF NOT EXISTS books_bkey ON books(bkey);
