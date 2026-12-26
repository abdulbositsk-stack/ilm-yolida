-- 2026-12-26: Videolarim: muallif, shrift, karta shabloni
ALTER TABLE notes ADD COLUMN author TEXT DEFAULT '';
ALTER TABLE notes ADD COLUMN font TEXT DEFAULT '';
ALTER TABLE notes ADD COLUMN tpl TEXT DEFAULT '';
ALTER TABLE videos ADD COLUMN author TEXT DEFAULT '';
