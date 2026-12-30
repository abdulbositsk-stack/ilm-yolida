-- Ilm yo'lida mini ilovasi uchun D1 jadvallari
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,            -- Telegram user id
  name TEXT NOT NULL,
  username TEXT,
  photo_url TEXT,
  bio TEXT DEFAULT '',
  consent INTEGER DEFAULT 0,         -- admin ochiq yozuvlarni kanalga uzatishiga rozilik
  lang TEXT DEFAULT 'uz',
  member_ok_at INTEGER DEFAULT 0,    -- a'zolik oxirgi marta tasdiqlangan vaqt (unix soniya)
  remind_on INTEGER DEFAULT 1,       -- kunlik eslatma yoqilganmi
  remind_at TEXT DEFAULT '21:00',    -- eslatma vaqti (HH:MM, foydalanuvchi vaqti)
  recall_on INTEGER DEFAULT 1,       -- eslatmaga o'z iqtibos/yozuvidan birini qo'shish
  tz_min INTEGER DEFAULT 300,        -- vaqt mintaqasi, UTC dan daqiqa (Toshkent = 300)
  last_remind_day TEXT,              -- oxirgi eslatma yuborilgan kun
  last_nudge_day TEXT,               -- hamrohni oxirgi marta turtgan kun
  created_at INTEGER NOT NULL,
  goal_pages INTEGER DEFAULT 20      -- kunlik maqsad (bet)
);
CREATE TABLE IF NOT EXISTS follows (
  follower INTEGER NOT NULL,
  followee INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (follower, followee)
);
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee);
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  author TEXT DEFAULT '',
  cover TEXT DEFAULT '',             -- kichik JPEG (data:image/jpeg;base64,...)
  status TEXT DEFAULT 'reading',     -- reading | done
  done_at INTEGER,
  created_at INTEGER NOT NULL,
  total_pages INTEGER DEFAULT 0,     -- kitobdagi jami betlar (0 = noma'lum)
  cur_page INTEGER DEFAULT 0,        -- hozir qaysi betda
  bkey TEXT                          -- "shu kitobni kim o'qiyapti" uchun nomning soddalashgan ko'rinishi
);
CREATE INDEX IF NOT EXISTS books_user ON books(user_id);
CREATE INDEX IF NOT EXISTS books_bkey ON books(bkey);
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  yt_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  author TEXT DEFAULT ''             -- YouTube kanal nomi
);
CREATE INDEX IF NOT EXISTS videos_user ON videos(user_id);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,                -- q = iqtibos, s = xulosa, n = eslatma
  text TEXT NOT NULL,
  book_id INTEGER,
  video_id INTEGER,
  page TEXT DEFAULT '',
  ts INTEGER,                        -- videodagi vaqt (soniya)
  public INTEGER DEFAULT 0,
  sent_at INTEGER,                   -- kanalga uzatilgan vaqt
  voice_file TEXT,                   -- ovozli xulosa: Telegram file_id (fayl Telegram'da saqlanadi)
  voice_sec INTEGER,                 -- ovoz davomiyligi (soniya)
  recalled_at INTEGER,               -- kunlik takrorlashda oxirgi marta yuborilgan vaqt
  created_at INTEGER NOT NULL,
  author TEXT DEFAULT '',            -- kim aytgan (muallif, so'zlovchi)
  font TEXT DEFAULT '',              -- '', serif, hand, deco
  tpl TEXT DEFAULT ''                -- karta ko'rinishi: '', gold, light, dark
);
CREATE INDEX IF NOT EXISTS notes_user ON notes(user_id);
CREATE INDEX IF NOT EXISTS notes_public ON notes(public, id);
CREATE TABLE IF NOT EXISTS reads (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,                 -- YYYY-MM-DD
  pages INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS hearts (
  note_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  kind TEXT DEFAULT 'heart',         -- reaksiya: heart | read | idea | think | save
  PRIMARY KEY (note_id, user_id)
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  note_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_note ON comments(note_id);
CREATE TABLE IF NOT EXISTS challenges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  book TEXT DEFAULT '',
  days INTEGER NOT NULL,
  pages INTEGER NOT NULL,
  start TEXT NOT NULL,               -- YYYY-MM-DD
  prize TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  descr TEXT DEFAULT '',             -- qoidalar / qisqa izoh
  winners INTEGER DEFAULT 3,         -- nechta g'olib sovg'a oladi
  results_at INTEGER,                -- natijalar kanalga e'lon qilingan vaqt
  promo INTEGER DEFAULT 0,           -- ilova ochilganda 5 soniyalik reklama posteri
  hidden INTEGER DEFAULT 0,          -- qoralama: faqat admin ko'radi
  gallery TEXT DEFAULT '',           -- sovg'a kitoblar: JSON [{img,title,author}]
  group_url TEXT DEFAULT '',         -- ishtirokchilar Telegram guruhi havolasi
  group_chat INTEGER,                -- guruh chat_id (admin guruhda /ulash yozganda)
  stats_on INTEGER DEFAULT 0,        -- har kuni 23:59 dan keyin guruhga statistika
  last_stats_day TEXT,               -- oxirgi statistika yuborilgan kun
  gated INTEGER DEFAULT 0,           -- kirish shartlari (3 yo'ldan biri) talab qilinadimi
  pay_amount INTEGER DEFAULT 25000,  -- qaytariladigan depozit (so'm)
  pay_card TEXT DEFAULT '',          -- to'lov kartasi (admin o'zi kiritadi, faqat to'lov bosqichida ko'rinadi)
  pay_holder TEXT DEFAULT '',        -- karta egasi
  invite_goal INTEGER DEFAULT 10,    -- kanalga taklif qilinadigan do'stlar soni
  ref_goal INTEGER DEFAULT 2,        -- chellenjga taklif qilinadigan do'stlar soni
  join_close TEXT                    -- shu kundan keyin qo'shilib bo'lmaydi (YYYY-MM-DD, kiritilgan kun oxirigacha ochiq)
);
-- Kanal e'lonlari: har kuni 19:00 da adminga botda yuboriladi, admin tugmani bosgachgina kanalga chiqadi
CREATE TABLE IF NOT EXISTS channel_posts (
  day TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  image TEXT DEFAULT '',             -- /posts/....jpg
  status TEXT DEFAULT 'draft',       -- draft | sent_admin | posted | cancelled
  admin_msg INTEGER,                 -- adminga yuborilgan xabar id si
  photo_id TEXT,                     -- Telegram file_id (qayta yuklamaslik uchun)
  posted_at INTEGER,
  updated_at INTEGER,
  post_at INTEGER,                   -- tasdiqlangach shu vaqtda kanalga chiqadi (bo'sh bo'lsa darhol)
  preview_at INTEGER                 -- adminga qoralama yuboriladigan vaqt (bo'sh bo'lsa o'sha kuni 19:00)
);
-- Muhim sabab: ishtirokchi kunni o'tkazib yuborsa adminga sabab yozadi; tasdiqlansa o'sha kun hisoblanmaydi
CREATE TABLE IF NOT EXISTS challenge_excuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'new',         -- new | ok | no
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  UNIQUE (challenge_id, user_id, day)
);
CREATE TABLE IF NOT EXISTS challenge_members (
  challenge_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  joined_at INTEGER NOT NULL,
  book_id INTEGER,                   -- ishtirokchi tanlagan kitob (books.id)
  access TEXT DEFAULT '',            -- '' (kutilmoqda) | invite | pay | ref | admin
  access_at INTEGER,
  PRIMARY KEY (challenge_id, user_id)
);
-- Depozit to'lovi: karta (chek rasmi) yoki naqd; admin tasdiqlaydi; shartni bajarganlarga qaytariladi
CREATE TABLE IF NOT EXISTS challenge_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  method TEXT NOT NULL,              -- card | cash
  receipt TEXT,                      -- chek rasmi (base64 jpeg)
  status TEXT DEFAULT 'new',         -- new | ok | no
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  refunded_at INTEGER,
  UNIQUE (challenge_id, user_id)
);
-- Kanalga shaxsiy taklif havolalari va ular orqali qo'shilganlar
CREATE TABLE IF NOT EXISTS channel_invites (
  user_id INTEGER PRIMARY KEY,
  link TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS channel_joins (
  user_id INTEGER PRIMARY KEY,       -- qo'shilgan odam
  inviter INTEGER NOT NULL,
  joined_at INTEGER NOT NULL,
  left_at INTEGER
);
-- Chellenjga do'st taklifi (bot /start r<chellenj>_<taklif qilgan> orqali)
CREATE TABLE IF NOT EXISTS challenge_refs (
  user_id INTEGER NOT NULL,
  challenge_id INTEGER NOT NULL,
  inviter INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, challenge_id)
);
-- Chellenj kundaligi: qaysi betdan qaysi betgacha, iqtibos, xulosa. Admin ko'rib chiqib kanalga yuborishi mumkin.
CREATE TABLE IF NOT EXISTS challenge_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  from_page INTEGER NOT NULL,
  to_page INTEGER NOT NULL,
  quotes TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  status TEXT DEFAULT 'new',         -- new | sent | skip
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  sent_at INTEGER,
  ok_at INTEGER,                     -- me'yor (kuniga N bet) birinchi bajarilgan vaqt
  shared_at INTEGER,                 -- dalil kartasi ulashilgan vaqt
  shared_via TEXT,                   -- share | dm
  UNIQUE (challenge_id, user_id, day)
);
CREATE INDEX IF NOT EXISTS ce_status ON challenge_entries(status, challenge_id);
CREATE TABLE IF NOT EXISTS note_tags (
  note_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  tag TEXT NOT NULL,                 -- kichik harflarda, # siz
  PRIMARY KEY (note_id, tag)
);
CREATE INDEX IF NOT EXISTS note_tags_tag ON note_tags(tag);
CREATE INDEX IF NOT EXISTS note_tags_user ON note_tags(user_id, tag);
-- O'qish hamrohlari: a taklif qiladi, b qabul qiladi
CREATE TABLE IF NOT EXISTS buddies (
  a INTEGER NOT NULL,
  b INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | active
  created_at INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);
CREATE INDEX IF NOT EXISTS buddies_b ON buddies(b);
-- Botga yuborilgan, hali biror kitob yoki videoga biriktirilmagan ovozli xabar
CREATE TABLE IF NOT EXISTS pending_voice (
  user_id INTEGER PRIMARY KEY,
  file_id TEXT NOT NULL,
  sec INTEGER,
  created_at INTEGER NOT NULL
);
-- Story'ga ulashish uchun vaqtinchalik rasmlar (1 kundan keyin o'chiriladi)
CREATE TABLE IF NOT EXISTS share_images (
  key TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  data TEXT NOT NULL,                -- base64 JPEG
  created_at INTEGER NOT NULL
);
-- Bot orqali kunlik maslahat/e'lon (kunlik eslatmaga qo'shiladi). Admin tasdiqlamaguncha yuborilmaydi.
CREATE TABLE IF NOT EXISTS tips (
  day TEXT PRIMARY KEY,              -- YYYY-MM-DD
  text TEXT NOT NULL,
  approved INTEGER DEFAULT 0,
  updated_at INTEGER
);

-- Admin sheriklari (egasi ADMIN_ID, bu yerda emas)
CREATE TABLE IF NOT EXISTS admins (
  user_id INTEGER PRIMARY KEY,
  perms TEXT NOT NULL DEFAULT '[]',  -- JSON: entries, entries_send, excuses, challenges, tips
  added_by INTEGER,
  added_at INTEGER
);

-- Bir martalik ishlar belgisi
CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT);
