// Ilm yo'lida mini ilovasining API qismi (Cloudflare Pages Functions + D1)
import {
  verifyInitData, tg, tgPhoto, tgFile, tgDownload, isChannelMember, channelId, botUsername, webhookSecret, escHtml,
} from './telegram.js';

const now = () => Math.floor(Date.now() / 1000);
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const err = (code, status = 400) => json({ error: code }, status);
const isoDay = (d) => d.toISOString().slice(0, 10);
const addDays = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return isoDay(d); };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const POST_KEY_RE = /^\d{4}-\d{2}-\d{2}(-\d{1,2})?$/;   // kuniga bir nechta post: 2026-12-27-2
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const int = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const KINDS = ['q', 's', 'n'];
const KIND_UZ = { q: 'Iqtibos', s: 'Xulosa', n: 'Eslatma' };
const KIND_TAG = { q: '#iqtibos', s: '#xulosa', n: '#eslatma' };
const FONTS = ['', 'serif', 'hand', 'deco'];          // Manrope, Lora, Caveat, Playfair Display
const TPLS = ['', 'gold', 'light', 'dark', 'sky', 'rose'];            // yozuv kartasi ko'rinishi ('' = yashil)
const pick = (list, v, d = '') => (list.includes(v) ? v : d);
const COVER_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MEMBER_TTL = 6 * 3600;

// Foydalanuvchining mahalliy sanasi (ilova X-Day sarlavhasida yuboradi), bir kundan ortiq farq qilsa UTC olinadi
function clientDay(req) {
  const h = req.headers.get('x-day');
  const utc = isoDay(new Date());
  if (h && DAY_RE.test(h) && Math.abs(Date.parse(h + 'T00:00:00Z') - Date.parse(utc + 'T00:00:00Z')) <= 86400000) return h;
  return utc;
}

export function ytId(url) {
  const s = String(url || '').trim();
  const m = s.match(/^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function streaks(daySet, today) {
  let cur = 0;
  let d = daySet.has(today) ? today : addDays(today, -1);
  while (daySet.has(d)) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  for (const x of [...daySet].sort()) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; if (run > best) best = run; prev = x; }
  return { cur, best };
}

// ---------- Kirish (auth) ----------
// Adminlar: egasi (ADMIN_ID) hamma narsani qiladi; sheriklar faqat berilgan huquqlar bilan.
// Huquqlarni o'zgartirish oson bo'lishi uchun ro'yxat shu yerda.
// Har bir admin hamma narsani ko'radi. To'lovni tasdiqlash, kanalga post, karta va adminlar faqat egasida.
const PERMS = ['entries', 'entries_send', 'excuses', 'challenges', 'tips'];
const DEFAULT_PERMS = ['entries', 'excuses'];
const parsePerms = (x) => { try { const a = JSON.parse(x || '[]'); return Array.isArray(a) ? a.filter((k) => PERMS.includes(k)) : []; } catch { return []; } };
const can = (c, perm) => c.isOwner || (c.isAdmin && c.perms.includes(perm));
const deny = () => err('forbidden', 403);
async function adminIds(env, perm) {
  const ids = env.ADMIN_ID ? [String(env.ADMIN_ID).trim()] : [];
  if (perm === 'owner') return ids;
  const r = await env.DB.prepare('SELECT user_id, perms FROM admins').all().catch(() => ({ results: [] }));
  for (const a of r.results) if (!perm || parsePerms(a.perms).includes(perm)) ids.push(String(a.user_id));
  return [...new Set(ids)];
}
async function notifyAdmins(env, perm, msg) {
  for (const id of await adminIds(env, perm)) await tg(env, 'sendMessage', { chat_id: id, ...msg }).catch(() => null);
}
async function auth(request, env) {
  const h = request.headers.get('authorization') || '';
  const tu = await verifyInitData(h.startsWith('tma ') ? h.slice(4) : '', env.BOT_TOKEN);
  if (!tu) return { res: err('auth', 401) };
  const isOwner = !!env.ADMIN_ID && String(tu.id) === String(env.ADMIN_ID).trim();
  const co = isOwner ? null : await env.DB.prepare('SELECT perms FROM admins WHERE user_id=?').bind(tu.id).first().catch(() => null);
  const isAdmin = isOwner || !!co, perms = isOwner ? PERMS.slice() : co ? parsePerms(co.perms) : [];
  const name = str([tu.first_name, tu.last_name].filter(Boolean).join(' ') || tu.username || "A'zo", 80);
  const username = tu.username || null, photo = tu.photo_url || null;
  const t = now();
  let u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(tu.id).first();
  const stale = !u || t - (u.member_ok_at || 0) > MEMBER_TTL;
  if (stale && !isAdmin && !(await isChannelMember(env, tu.id))) return { res: err('not_member', 403) };
  if (!u) {
    const lang = (tu.language_code || '').startsWith('en') ? 'en' : 'uz';
    await env.DB.prepare('INSERT INTO users (id,name,username,photo_url,lang,member_ok_at,created_at) VALUES (?,?,?,?,?,?,?)')
      .bind(tu.id, name, username, photo, lang, t, t).run();
    u = { id: tu.id, name, username, photo_url: photo, bio: '', consent: 0, lang, member_ok_at: t, created_at: t };
  } else if (stale || u.name !== name || u.username !== username || u.photo_url !== photo) {
    await env.DB.prepare('UPDATE users SET name=?,username=?,photo_url=?,member_ok_at=? WHERE id=?')
      .bind(name, username, photo, stale ? t : u.member_ok_at, tu.id).run();
    Object.assign(u, { name, username, photo_url: photo });
  }
  return { user: u, isAdmin, isOwner, perms };
}

// ---------- Umumiy so'rovlar ----------
const NOTE_SELECT = `SELECT n.*, u.name, u.username, u.photo_url, u.consent,
  b.title AS book_title, b.author AS book_author, v.title AS video_title, v.yt_id, v.author AS video_author,
  (SELECT COUNT(*) FROM hearts h WHERE h.note_id=n.id) AS hearts,
  EXISTS(SELECT 1 FROM hearts h WHERE h.note_id=n.id AND h.user_id=?1) AS my_heart,
  (SELECT group_concat(IFNULL(h.kind,'heart')) FROM hearts h WHERE h.note_id=n.id) AS react_list,
  (SELECT IFNULL(h.kind,'heart') FROM hearts h WHERE h.note_id=n.id AND h.user_id=?1) AS my_react,
  (SELECT COUNT(*) FROM comments c WHERE c.note_id=n.id) AS comments,
  (SELECT group_concat(t.tag, ' ') FROM note_tags t WHERE t.note_id=n.id) AS tags
  FROM notes n JOIN users u ON u.id=n.user_id
  LEFT JOIN books b ON b.id=n.book_id LEFT JOIN videos v ON v.id=n.video_id`;

// Kitob reaksiyalari: yurakcha (kitob-yurak), o'qidim, foydali, o'ylantirdi, saqlab qo'ydim
const REACTS = ['heart', 'read', 'idea', 'think', 'save'];
const reactCounts = (list) => { const o = {}; for (const k of String(list || '').split(',')) if (REACTS.includes(k)) o[k] = (o[k] || 0) + 1; return o; };
let reactCol = false;
async function ensureReactCol(db) {
  if (reactCol) return;
  await db.prepare('ALTER TABLE hearts ADD COLUMN kind TEXT').run().catch(() => null);
  // Hamma bepul qo'shiladigan, sovg'a uchun shart qo'yilgan chellenj (1-yanvar)
  await db.prepare('ALTER TABLE challenges ADD COLUMN open_join INTEGER DEFAULT 0').run().catch(() => null);
  reactCol = true;
}
const noteOut = (r) => ({
  id: r.id, kind: r.kind, text: r.text, page: r.page || '', ts: r.ts, public: !!r.public, sent: !!r.sent_at,
  author: r.author || '', font: r.font || '', tpl: r.tpl || '',
  created_at: r.created_at, hearts: r.hearts || 0, my_heart: !!r.my_heart, comments: r.comments || 0,
  reacts: reactCounts(r.react_list), my_react: r.my_react || '',
  user: { id: r.user_id, name: r.name, username: r.username, photo: r.photo_url, consent: !!r.consent },
  book: r.book_id ? { id: r.book_id, title: r.book_title, author: r.book_author } : null,
  video: r.video_id ? { id: r.video_id, title: r.video_title, yt: r.yt_id, author: r.video_author || '' } : null,
  tags: r.tags ? r.tags.split(' ').sort() : [], voice: !!r.voice_file, voice_sec: r.voice_sec || 0,
});

// Teglar: "sabr, #shukr Ilm" -> ['sabr','shukr','ilm']; matndagi #teglar ham olinadi
export function normTags(input, text) {
  const raw = (Array.isArray(input) ? input.join(' ') : String(input || '')) + ' ' + ((String(text || '').match(/#[\p{L}\p{N}_'ʻʼ‘’-]+/gu)) || []).join(' ');
  const out = [];
  for (let w of raw.split(/[\s,;#]+/)) {
    w = w.toLocaleLowerCase('uz').replace(/[‘’ʼ`]/g, 'ʻ').replace(/[^\p{L}\p{N}_'ʻ-]/gu, '').slice(0, 30);
    if (w && !out.includes(w)) out.push(w);
    if (out.length >= 6) break;
  }
  return out;
}
async function setTags(db, noteId, uid, tags) {
  await db.batch([
    db.prepare('DELETE FROM note_tags WHERE note_id=?').bind(noteId),
    ...tags.map((t) => db.prepare('INSERT OR IGNORE INTO note_tags (note_id,user_id,tag) VALUES (?,?,?)').bind(noteId, uid, t)),
  ]);
}

async function loadNote(env, uid, id) {
  return env.DB.prepare(NOTE_SELECT + ' WHERE n.id=?2').bind(uid, id).first();
}
const canSee = (n, uid) => n && (n.public || n.user_id === uid);

async function userStats(env, uid, today) {
  const db = env.DB;
  const [c, rd, ch] = await db.batch([
    db.prepare(`SELECT
      (SELECT COUNT(*) FROM notes WHERE user_id=?1) AS notes,
      (SELECT COUNT(*) FROM notes WHERE user_id=?1 AND public=1) AS public_notes,
      (SELECT COUNT(*) FROM notes WHERE user_id=?1 AND video_id IS NOT NULL) AS video_notes,
      (SELECT COUNT(*) FROM books WHERE user_id=?1) AS books,
      (SELECT COUNT(*) FROM books WHERE user_id=?1 AND status='done') AS books_done,
      (SELECT COUNT(*) FROM books WHERE user_id=?1 AND status='done' AND done_at>=?2) AS books_month,
      (SELECT COUNT(*) FROM follows WHERE followee=?1) AS followers,
      (SELECT COUNT(*) FROM follows WHERE follower=?1) AS following`).bind(uid, Date.parse(today.slice(0, 8) + '01T00:00:00Z') / 1000 - 5 * 3600),
    db.prepare('SELECT day, pages FROM reads WHERE user_id=? AND pages>0').bind(uid),
    db.prepare(`SELECT c.days, (SELECT COUNT(*) FROM reads r WHERE r.user_id=?1 AND r.day>=c.start
       AND r.day<=date(c.start, '+'||(c.days-1)||' days') AND r.pages>=c.pages) AS done
       FROM challenges c JOIN challenge_members m ON m.challenge_id=c.id AND m.user_id=?1`).bind(uid),
  ]);
  const s = c.results[0];
  const days = new Set(rd.results.map((r) => r.day));
  const { cur, best } = streaks(days, today);
  const challengesDone = ch.results.filter((x) => x.done >= x.days).length;
  const todayRow = rd.results.find((r) => r.day === today);
  const badges = [
    ['first_note', s.notes >= 1], ['notes_10', s.notes >= 10], ['notes_50', s.notes >= 50],
    ['first_book', s.books_done >= 1], ['books_5', s.books_done >= 5],
    ['streak_7', best >= 7], ['streak_30', best >= 30],
    ['listener', s.video_notes >= 5], ['challenge', challengesDone >= 1],
  ].map(([id, on]) => ({ id, on }));
  return { ...s, streak: cur, best, today_pages: todayRow ? todayRow.pages : 0, challenges_done: challengesDone, badges };
}

// ---------- Marshrutlar ----------
const routes = [];
const on = (method, pattern, fn) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '(\\d+)'; }) + '$');
  routes.push({ method, re, keys, fn });
};

on('GET', '/me', async (c) => {
  const st = await userStats(c.env, c.user.id, c.today);
  const promoRow = await c.env.DB.prepare(`SELECT c.id, c.title, c.book, c.days, c.pages, c.start, c.prize, c.winners, c.gallery, date(c.start, '+'||(c.days-1)||' days') AS end_day
    FROM challenges c WHERE c.promo=1 AND IFNULL(c.hidden,0)=0 AND date(c.start, '+'||(c.days-1)||' days')>=?1 AND (c.join_close IS NULL OR c.join_close>=?1)
    AND NOT EXISTS(SELECT 1 FROM challenge_members m WHERE m.challenge_id=c.id AND m.user_id=?2) ORDER BY c.start LIMIT 1`).bind(c.today, c.user.id).first();
  const promo = promoRow ? { ...promoRow, gallery: parseGallery(promoRow.gallery) } : null;
  const u = c.user;
  return json({
    user: {
      id: u.id, name: u.name, username: u.username, photo: u.photo_url, bio: u.bio || '', consent: !!u.consent, lang: u.lang || 'uz',
      remind_on: u.remind_on !== 0, remind_at: u.remind_at || '21:00', recall_on: u.recall_on !== 0, tz_min: u.tz_min ?? 300,
      goal_pages: u.goal_pages || 20,
    },
    admin: c.isAdmin, owner: !!c.isOwner, perms: c.perms, stats: st, today: c.today, channel: channelId(c.env), bot: botUsername(c.env), promo: promo || null,
  });
});

on('PATCH', '/me', async (c) => {
  const b = c.body, u = c.user;
  const consent = 'consent' in b ? (b.consent ? 1 : 0) : u.consent;
  const lang = b.lang === 'en' ? 'en' : b.lang === 'uz' ? 'uz' : u.lang;
  const bio = 'bio' in b ? str(b.bio, 300) : u.bio;
  const remindOn = 'remind_on' in b ? (b.remind_on ? 1 : 0) : (u.remind_on ?? 1);
  const remindAt = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.remind_at || '') ? b.remind_at : (u.remind_at || '21:00');
  const recallOn = 'recall_on' in b ? (b.recall_on ? 1 : 0) : (u.recall_on ?? 1);
  const tz = int(b.tz_min);
  const tzMin = tz !== null && tz >= -720 && tz <= 840 ? tz : (u.tz_min ?? 300);
  const g = int(b.goal_pages);
  const goal = g !== null && g >= 1 && g <= 500 ? g : (u.goal_pages || 20);
  await c.env.DB.prepare('UPDATE users SET consent=?,lang=?,bio=?,remind_on=?,remind_at=?,recall_on=?,tz_min=?,goal_pages=? WHERE id=?')
    .bind(consent, lang, bio, remindOn, remindAt, recallOn, tzMin, goal, u.id).run();
  return json({ ok: true });
});

on('GET', '/feed', async (c) => {
  const scope = c.url.searchParams.get('scope') === 'all' ? 'all' : 'following';
  const before = int(c.url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER;
  let where = scope === 'all' ? '' : ' AND (n.user_id=?1 OR n.user_id IN (SELECT followee FROM follows WHERE follower=?1))';
  const tag = normTags(c.url.searchParams.get('tag') || '')[0] || '';
  if (tag) where += ' AND n.id IN (SELECT note_id FROM note_tags WHERE tag=?3)';
  const r = await c.env.DB.prepare(NOTE_SELECT + ` WHERE n.public=1 AND n.id<?2${where} ORDER BY n.id DESC LIMIT 30`).bind(c.user.id, before, ...(tag ? [tag] : [])).all();
  return json({ notes: r.results.map(noteOut) });
});

on('GET', '/library', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const nokey = await db.prepare('SELECT id,title FROM books WHERE user_id=? AND bkey IS NULL').bind(uid).all();
  if (nokey.results.length) await db.batch(nokey.results.map((x) => db.prepare('UPDATE books SET bkey=? WHERE id=?').bind(bookKey(x.title), x.id)));
  const [b, v, n] = await db.batch([
    db.prepare(`SELECT id,title,author,cover,status,done_at,created_at,total_pages,cur_page,
      (SELECT COUNT(DISTINCT b2.user_id) FROM books b2 WHERE b2.bkey=books.bkey AND b2.bkey<>'' AND b2.user_id<>?1) AS peers
      FROM books WHERE user_id=?1 ORDER BY id DESC`).bind(uid),
    db.prepare('SELECT id,yt_id,title,author,created_at FROM videos WHERE user_id=? ORDER BY id DESC').bind(uid),
    db.prepare(NOTE_SELECT + ' WHERE n.user_id=?1 ORDER BY n.id DESC').bind(uid),
  ]);
  const pv = await db.prepare('SELECT sec, created_at FROM pending_voice WHERE user_id=?').bind(uid).first();
  return json({ books: b.results, videos: v.results, notes: n.results.map(noteOut), pending_voice: pv || null });
});

// --- Kunlik o'qish ---
on('GET', '/reads', async (c) => {
  const r = await c.env.DB.prepare('SELECT day,pages FROM reads WHERE user_id=? AND day>=? ORDER BY day').bind(c.user.id, addDays(c.today, -60)).all();
  return json({ reads: r.results, today: c.today });
});
on('POST', '/reads', async (c) => {
  const day = c.body.day || c.today;
  if (day !== c.today && day !== addDays(c.today, -1)) return err('bad_day');
  const pages = int(c.body.pages);
  if (pages === null || pages < 0 || pages > 2000) return err('bad_pages');
  if (pages === 0) await c.env.DB.prepare('DELETE FROM reads WHERE user_id=? AND day=?').bind(c.user.id, day).run();
  else await c.env.DB.prepare('INSERT INTO reads (user_id,day,pages) VALUES (?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET pages=excluded.pages').bind(c.user.id, day, pages).run();
  return json({ ok: true, stats: await userStats(c.env, c.user.id, c.today) });
});

// --- Kitoblar ---
function coverOk(cv) { return cv === '' || (cv.length <= 200000 && COVER_RE.test(cv)); }
// Bir xil kitobni topish uchun nomni soddalashtiramiz: «O'tkan kunlar» -> "otkankunlar"
export function bookKey(title) {
  return String(title || '').toLocaleLowerCase('uz').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʻʼ‘’`'"«»]/g, '').replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 80);
}
const pagesNum = (v, max = 20000) => { const n = int(v); return n === null ? null : Math.max(0, Math.min(max, n)); };
on('POST', '/books', async (c) => {
  const title = str(c.body.title, 200), author = str(c.body.author, 200), cover = String(c.body.cover || '');
  if (!title) return err('title');
  if (!coverOk(cover)) return err('cover');
  const total = pagesNum(c.body.total_pages) || 0;
  const st = c.body.status === 'want' ? 'want' : 'reading';
  const r = await c.env.DB.prepare('INSERT INTO books (user_id,title,author,cover,status,created_at,total_pages,cur_page,bkey) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(c.user.id, title, author, cover, st, now(), total, 0, bookKey(title)).run();
  return json({ id: r.meta.last_row_id });
});
on('PATCH', '/books/:id', async (c) => {
  const b = await c.env.DB.prepare('SELECT * FROM books WHERE id=? AND user_id=?').bind(c.p.id, c.user.id).first();
  if (!b) return err('not_found', 404);
  const title = 'title' in c.body ? str(c.body.title, 200) || b.title : b.title;
  const author = 'author' in c.body ? str(c.body.author, 200) : b.author;
  const cover = 'cover' in c.body ? String(c.body.cover || '') : b.cover;
  if (!coverOk(cover)) return err('cover');
  const total = 'total_pages' in c.body ? (pagesNum(c.body.total_pages) || 0) : (b.total_pages || 0);
  let cur = 'cur_page' in c.body ? (pagesNum(c.body.cur_page) || 0) : (b.cur_page || 0);
  if (total && cur > total) cur = total;
  let status = ['done', 'reading', 'want'].includes(c.body.status) ? c.body.status : b.status;
  if ('cur_page' in c.body && cur > 0 && status === 'want' && !('status' in c.body)) status = 'reading';
  // Oxirgi betga yetsa, kitob o'zi "tugatdim" bo'ladi (xohlasa "Qayta o'qiyapman" bilan qaytaradi)
  let autoDone = false;
  if (!('status' in c.body) && 'cur_page' in c.body && total && cur >= total && status !== 'done') { status = 'done'; autoDone = true; }
  if (c.body.status === 'reading' && total && cur >= total) cur = 0;
  const doneAt = status === 'done' ? (b.done_at || now()) : null;
  await c.env.DB.prepare('UPDATE books SET title=?,author=?,cover=?,status=?,done_at=?,total_pages=?,cur_page=?,bkey=? WHERE id=?')
    .bind(title, author, cover, status, doneAt, total, cur, bookKey(title), b.id).run();
  // Kitobda betni oldinga surish ham bugungi o'qish hisoblanadi (eslatma, ketma-ketlik va reyting uchun).
  // Kitobga birinchi marta bet yozilganda (oldin 0 edi) bu boshlang'ich holat, o'qish deb sanalmaydi.
  const delta = 'cur_page' in c.body && (b.cur_page || 0) > 0 ? Math.min(cur - (b.cur_page || 0), 500) : 0;
  if (delta > 0) await c.env.DB.prepare('INSERT INTO reads (user_id,day,pages) VALUES (?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET pages=pages+excluded.pages').bind(c.user.id, c.today, delta).run();
  return json({ ok: true, status, cur_page: cur, total_pages: total, auto_done: autoDone, read_today: delta > 0 ? delta : 0 });
});
async function deleteNotesWhere(db, where, arg) {
  await db.batch([
    db.prepare(`DELETE FROM hearts WHERE note_id IN (SELECT id FROM notes WHERE ${where})`).bind(arg),
    db.prepare(`DELETE FROM comments WHERE note_id IN (SELECT id FROM notes WHERE ${where})`).bind(arg),
    db.prepare(`DELETE FROM note_tags WHERE note_id IN (SELECT id FROM notes WHERE ${where})`).bind(arg),
    db.prepare(`DELETE FROM notes WHERE ${where}`).bind(arg),
  ]);
}
on('DELETE', '/books/:id', async (c) => {
  const b = await c.env.DB.prepare('SELECT id FROM books WHERE id=? AND user_id=?').bind(c.p.id, c.user.id).first();
  if (!b) return err('not_found', 404);
  await deleteNotesWhere(c.env.DB, 'book_id=?', b.id);
  await c.env.DB.prepare('DELETE FROM books WHERE id=?').bind(b.id).run();
  return json({ ok: true });
});

// --- Kitob sahifasi: shu kitobni kim o'qiyapti ---
on('GET', '/book/:id', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const b = await db.prepare('SELECT b.*, u.name FROM books b JOIN users u ON u.id=b.user_id WHERE b.id=?').bind(c.p.id).first();
  if (!b) return err('not_found', 404);
  const key = b.bkey || bookKey(b.title);
  const [rd, ns, mine] = await db.batch([
    db.prepare(`SELECT b.user_id, b.status, b.cur_page, b.total_pages, u.name, u.username, u.photo_url
      FROM books b JOIN users u ON u.id=b.user_id WHERE b.bkey=?1 AND b.bkey<>'' GROUP BY b.user_id ORDER BY (b.status='reading') DESC, b.id DESC LIMIT 60`).bind(key),
    db.prepare(NOTE_SELECT + ` WHERE n.public=1 AND n.book_id IN (SELECT id FROM books WHERE bkey=?2 AND bkey<>'') ORDER BY n.id DESC LIMIT 50`).bind(uid, key),
    db.prepare('SELECT id FROM books WHERE user_id=? AND bkey=? LIMIT 1').bind(uid, key),
  ]);
  return json({
    book: { id: b.id, title: b.title, author: b.author, cover: b.cover },
    my_book_id: mine.results[0] ? mine.results[0].id : null,
    readers: rd.results.map((r) => ({ user: { id: r.user_id, name: r.name, username: r.username, photo: r.photo_url }, status: r.status, cur_page: r.cur_page || 0, total_pages: r.total_pages || 0 })),
    notes: ns.results.map(noteOut),
  });
});

// --- Jamoada ko'p o'qilayotgan kitoblar ---
on('GET', '/popular', async (c) => {
  const r = await c.env.DB.prepare(`SELECT bkey, MAX(title) AS title, MAX(author) AS author, COUNT(DISTINCT user_id) AS k,
    SUM(status='reading') AS reading, MAX(id) AS last_id,
    (SELECT b2.id FROM books b2 WHERE b2.bkey=b.bkey AND b2.cover<>'' ORDER BY b2.id DESC LIMIT 1) AS cover_id
    FROM books b WHERE bkey<>'' AND bkey IS NOT NULL GROUP BY bkey ORDER BY k DESC, last_id DESC LIMIT 8`).all();
  const ids = r.results.map((x) => x.cover_id).filter(Boolean);
  const covers = {};
  if (ids.length) {
    const cv = await c.env.DB.prepare(`SELECT id, cover FROM books WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
    for (const x of cv.results) covers[x.id] = x.cover;
  }
  return json({ books: r.results.map((x) => ({ id: x.cover_id || x.last_id, title: x.title, author: x.author, readers: x.k, cover: covers[x.cover_id] || '' })) });
});

// --- Reyting: kunlik, haftalik, oylik ---
function periodFrom(p, today) {
  if (p === 'd') return today;
  if (p === 'm') return today.slice(0, 8) + '01';
  return addDays(today, -6);
}
on('GET', '/rank', async (c) => {
  const p = ['d', 'w', 'm'].includes(c.url.searchParams.get('p')) ? c.url.searchParams.get('p') : 'w';
  const from = periodFrom(p, c.today), to = c.today, db = c.env.DB;
  const [top, me] = await db.batch([
    db.prepare(`SELECT r.user_id, u.name, u.photo_url, SUM(r.pages) AS pages, COUNT(*) AS days FROM reads r JOIN users u ON u.id=r.user_id
      WHERE r.day>=?1 AND r.day<=?2 AND r.pages>0 GROUP BY r.user_id ORDER BY pages DESC, days DESC LIMIT 10`).bind(from, to),
    db.prepare(`SELECT COALESCE(SUM(pages),0) AS pages FROM reads WHERE user_id=?1 AND day>=?2 AND day<=?3`).bind(c.user.id, from, to),
  ]);
  const mine = me.results[0].pages;
  const above = mine > 0 ? await db.prepare(`SELECT COUNT(*) AS k FROM (SELECT user_id, SUM(pages) AS s FROM reads WHERE day>=?1 AND day<=?2 GROUP BY user_id) WHERE s>?3`).bind(from, to, mine).first() : null;
  return json({
    period: p, from, to,
    top: top.results.map((x) => ({ user: { id: x.user_id, name: x.name, photo: x.photo_url }, pages: x.pages, days: x.days })),
    me: { pages: mine, rank: above ? above.k + 1 : null },
  });
});

// --- Statistika (profil) ---
on('GET', '/stats', async (c) => {
  const db = c.env.DB, uid = c.user.id, year = c.today.slice(0, 4);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(+year, +c.today.slice(5, 7) - 1 - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  const yStart = Date.parse(year + '-01-01T00:00:00Z') / 1000 - 5 * 3600;
  const [mr, yr, bk, tg] = await db.batch([
    db.prepare(`SELECT substr(day,1,7) AS m, SUM(pages) AS p FROM reads WHERE user_id=?1 AND day>=?2 GROUP BY m`).bind(uid, months[0] + '-01'),
    db.prepare(`SELECT COALESCE(SUM(pages),0) AS pages, COUNT(*) AS days FROM reads WHERE user_id=?1 AND day LIKE ?2 AND pages>0`).bind(uid, year + '-%'),
    db.prepare(`SELECT COUNT(*) AS k FROM books WHERE user_id=?1 AND status='done' AND done_at>=?2`).bind(uid, yStart),
    db.prepare(`SELECT tag, COUNT(*) AS k FROM note_tags WHERE user_id=?1 GROUP BY tag ORDER BY k DESC LIMIT 5`).bind(uid),
  ]);
  const mm = new Map(mr.results.map((x) => [x.m, x.p]));
  const st = await userStats(c.env, uid, c.today);
  return json({
    year, months: months.map((m) => ({ m, pages: mm.get(m) || 0 })),
    pages: yr.results[0].pages, days: yr.results[0].days, books_done: bk.results[0].k, best: st.best, streak: st.streak,
    tags: tg.results,
  });
});

// --- Videolar ---
// YouTube'ning ochiq oEmbed xizmatidan video nomi va kanal nomi (kalitsiz)
async function ytMeta(id) {
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined });
    if (!r.ok) return {};
    const j = await r.json();
    return { title: typeof j.title === 'string' ? j.title : '', author: typeof j.author_name === 'string' ? j.author_name : '' };
  } catch { return {}; }
}
on('POST', '/videos', async (c) => {
  const id = ytId(c.body.url);
  if (!id) return err('bad_url');
  const db = c.env.DB;
  const had = await db.prepare('SELECT id FROM videos WHERE user_id=? AND yt_id=?').bind(c.user.id, id).first();
  if (had) return json({ id: had.id, yt_id: id, existed: true });
  let title = str(c.body.title, 200), author = str(c.body.author, 120);
  if (!title || !author) { const m = await ytMeta(id); title = title || str(m.title, 200); author = author || str(m.author, 120); }
  const r = await db.prepare('INSERT INTO videos (user_id,yt_id,title,author,created_at) VALUES (?,?,?,?,?)').bind(c.user.id, id, title || 'YouTube video', author || '', now()).run();
  return json({ id: r.meta.last_row_id, yt_id: id, title: title || 'YouTube video', author: author || '' });
});
on('PATCH', '/videos/:id', async (c) => {
  const v = await c.env.DB.prepare('SELECT * FROM videos WHERE id=? AND user_id=?').bind(c.p.id, c.user.id).first();
  if (!v) return err('not_found', 404);
  const title = 'title' in c.body ? str(c.body.title, 200) || v.title : v.title, author = 'author' in c.body ? str(c.body.author, 120) : v.author || '';
  await c.env.DB.prepare('UPDATE videos SET title=?, author=? WHERE id=?').bind(title, author, v.id).run();
  return json({ ok: true });
});
on('DELETE', '/videos/:id', async (c) => {
  const v = await c.env.DB.prepare('SELECT id FROM videos WHERE id=? AND user_id=?').bind(c.p.id, c.user.id).first();
  if (!v) return err('not_found', 404);
  await deleteNotesWhere(c.env.DB, 'video_id=?', v.id);
  await c.env.DB.prepare('DELETE FROM videos WHERE id=?').bind(v.id).run();
  return json({ ok: true });
});

// --- Yozuvlar ---
on('POST', '/notes', async (c) => {
  const b = c.body, db = c.env.DB, uid = c.user.id;
  const kind = KINDS.includes(b.kind) ? b.kind : 'n';
  const text = str(b.text, 3500);
  if (!text) return err('text');
  let bookId = null, videoId = null, ts = null;
  if (b.book_id) {
    if (!(await db.prepare('SELECT id FROM books WHERE id=? AND user_id=?').bind(int(b.book_id), uid).first())) return err('book');
    bookId = int(b.book_id);
  } else if (b.video_id) {
    if (!(await db.prepare('SELECT id FROM videos WHERE id=? AND user_id=?').bind(int(b.video_id), uid).first())) return err('video');
    videoId = int(b.video_id);
    ts = Math.max(0, int(b.ts) || 0);
  }
  const r = await db.prepare('INSERT INTO notes (user_id,kind,text,book_id,video_id,page,ts,public,author,font,tpl,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(uid, kind, text, bookId, videoId, str(b.page, 20), ts, b.public ? 1 : 0, str(b.author, 120), pick(FONTS, b.font), pick(TPLS, b.tpl), now()).run();
  const id = r.meta.last_row_id;
  const tags = normTags(b.tags, text);
  if (tags.length) await setTags(db, id, uid, tags);
  return json({ id });
});
on('PATCH', '/notes/:id', async (c) => {
  const n = await c.env.DB.prepare('SELECT * FROM notes WHERE id=? AND user_id=?').bind(c.p.id, c.user.id).first();
  if (!n) return err('not_found', 404);
  const pub = 'public' in c.body ? (c.body.public ? 1 : 0) : n.public;
  const text = 'text' in c.body ? str(c.body.text, 3500) || n.text : n.text;
  const kind = KINDS.includes(c.body.kind) ? c.body.kind : n.kind;
  const author = 'author' in c.body ? str(c.body.author, 120) : n.author || '';
  const font = 'font' in c.body ? pick(FONTS, c.body.font) : n.font || '', tpl = 'tpl' in c.body ? pick(TPLS, c.body.tpl) : n.tpl || '';
  await c.env.DB.prepare('UPDATE notes SET public=?,text=?,kind=?,author=?,font=?,tpl=? WHERE id=?').bind(pub, text, kind, author, font, tpl, n.id).run();
  if ('tags' in c.body) await setTags(c.env.DB, n.id, c.user.id, normTags(c.body.tags, text));
  return json({ ok: true });
});
on('DELETE', '/notes/:id', async (c) => {
  const n = await c.env.DB.prepare('SELECT * FROM notes WHERE id=?').bind(c.p.id).first();
  if (!n || (n.user_id !== c.user.id && !c.isAdmin)) return err('not_found', 404);
  await deleteNotesWhere(c.env.DB, 'id=?', n.id);
  return json({ ok: true });
});
on('POST', '/notes/:id/heart', async (c) => {
  const n = await loadNote(c.env, c.user.id, c.p.id);
  if (!canSee(n, c.user.id)) return err('not_found', 404);
  const db = c.env.DB;
  const kind = REACTS.includes(c.body.kind) ? c.body.kind : 'heart';
  const mineNow = n.my_react || '';
  if (mineNow === kind) await db.prepare('DELETE FROM hearts WHERE note_id=? AND user_id=?').bind(n.id, c.user.id).run();
  else await db.prepare('INSERT INTO hearts (note_id,user_id,kind) VALUES (?,?,?) ON CONFLICT(note_id,user_id) DO UPDATE SET kind=excluded.kind').bind(n.id, c.user.id, kind).run();
  const r = await db.prepare("SELECT COUNT(*) AS k, group_concat(IFNULL(kind,'heart')) AS l FROM hearts WHERE note_id=?").bind(n.id).first();
  const my = mineNow === kind ? '' : kind;
  return json({ hearts: r.k, mine: !!my, my_react: my, reacts: reactCounts(r.l) });
});
on('GET', '/notes/:id/comments', async (c) => {
  const n = await loadNote(c.env, c.user.id, c.p.id);
  if (!canSee(n, c.user.id)) return err('not_found', 404);
  const r = await c.env.DB.prepare('SELECT c.id,c.text,c.created_at,c.user_id,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.note_id=? ORDER BY c.id').bind(n.id).all();
  return json({ comments: r.results.map((x) => ({ ...x, can_delete: x.user_id === c.user.id || n.user_id === c.user.id || c.isAdmin })) });
});
on('POST', '/notes/:id/comments', async (c) => {
  const n = await loadNote(c.env, c.user.id, c.p.id);
  if (!canSee(n, c.user.id)) return err('not_found', 404);
  const text = str(c.body.text, 1000);
  if (!text) return err('text');
  await c.env.DB.prepare('INSERT INTO comments (note_id,user_id,text,created_at) VALUES (?,?,?,?)').bind(n.id, c.user.id, text, now()).run();
  return json({ ok: true });
});
on('DELETE', '/comments/:id', async (c) => {
  const cm = await c.env.DB.prepare('SELECT c.*, n.user_id AS owner FROM comments c JOIN notes n ON n.id=c.note_id WHERE c.id=?').bind(c.p.id).first();
  if (!cm || (cm.user_id !== c.user.id && cm.owner !== c.user.id && !c.isAdmin)) return err('not_found', 404);
  await c.env.DB.prepare('DELETE FROM comments WHERE id=?').bind(cm.id).run();
  return json({ ok: true });
});

const fmtTs = (s) => { s = s || 0; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

// Admin: ochiq yozuvni muallif nomi bilan kanalga uzatish
on('POST', '/notes/:id/send', async (c) => {
  if (!c.isOwner) return deny();
  const n = await loadNote(c.env, c.user.id, c.p.id);
  if (!n || !n.public) return err('not_found', 404);
  const ownNote = String(n.user_id) === String(c.env.ADMIN_ID);
  if (!n.consent && !ownNote) return err('no_consent', 409);
  if (n.sent_at && !c.body.again) return err('already_sent', 409);
  const body = n.kind === 'q' ? `<blockquote>${escHtml(n.text)}</blockquote>` : `<b>${KIND_UZ[n.kind]}:</b>\n${escHtml(n.text)}`;
  const by = n.author ? `\n— <i>${escHtml(n.author)}</i>` : '';
  if (!n.text && !n.voice_file) return err('empty');
  let src = '';
  if (n.book_id) src = `📖 <b>${escHtml(n.book_title)}</b>${n.book_author ? ' — ' + escHtml(n.book_author) : ''}${n.page ? ', ' + escHtml(n.page) + '-bet' : ''}`;
  else if (n.video_id) src = `🎧 <a href="https://youtu.be/${n.yt_id}?t=${n.ts || 0}">${escHtml(n.video_title)}</a> · ${fmtTs(n.ts)}`;
  const who = `✍️ ${escHtml(n.name)}${n.username ? ' (@' + escHtml(n.username) + ')' : ''}`;
  const tagLine = [KIND_TAG[n.kind], ...(n.tags ? n.tags.split(' ').map((x) => '#' + x.replace(/[^\p{L}\p{N}_]/gu, '_')) : [])].join(' ');
  let j;
  if (n.voice_file) {
    const [type, fid] = splitVoice(n.voice_file);
    const cap = [n.text ? escHtml(n.text.slice(0, 600)) : '', src, who, `🎙 ${tagLine} ${escHtml(channelId(c.env))}`].filter(Boolean).join('\n\n');
    const meth = { voice: ['sendVoice', 'voice'], audio: ['sendAudio', 'audio'] }[type] || ['sendDocument', 'document'];
    j = await tg(c.env, meth[0], { chat_id: channelId(c.env), [meth[1]]: fid, caption: cap.slice(0, 1024), parse_mode: 'HTML' });
  } else {
    const text = [body + by, src, who, `${tagLine} ${escHtml(channelId(c.env))}`].filter(Boolean).join('\n\n');
    j = await tg(c.env, 'sendMessage', { chat_id: channelId(c.env), text, parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  }
  if (!j.ok) return json({ error: 'telegram', detail: j.description || '' }, 502);
  await c.env.DB.prepare('UPDATE notes SET sent_at=? WHERE id=?').bind(now(), n.id).run();
  return json({ ok: true });
});

// Poster yoki yillik hisobot rasmini bot orqali foydalanuvchining o'ziga yuborish
on('POST', '/photo', async (c) => {
  const m = String(c.body.image || '').match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 3_000_000) return err('image');
  const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
  const j = await tgPhoto(c.env, c.user.id, new Blob([bin], { type: 'image/' + m[1] }), '@' + channelId(c.env).replace(/^@/, ''));
  if (!j.ok) return json({ error: 'start_bot', bot: botUsername(c.env) }, 409);
  return json({ ok: true });
});

// --- A'zolar va obuna ---
on('GET', '/users', async (c) => {
  const q = str(c.url.searchParams.get('q'), 50);
  const like = '%' + q.replace(/[%_]/g, '') + '%';
  const r = await c.env.DB.prepare(`SELECT u.id,u.name,u.username,u.photo_url,u.bio,
    (SELECT COUNT(*) FROM notes n WHERE n.user_id=u.id AND n.public=1) AS public_notes,
    (SELECT COUNT(*) FROM follows f WHERE f.followee=u.id) AS followers,
    EXISTS(SELECT 1 FROM follows f WHERE f.follower=?1 AND f.followee=u.id) AS following
    FROM users u WHERE u.id<>?1 AND (u.name LIKE ?2 OR IFNULL(u.username,'') LIKE ?2)
    ORDER BY public_notes DESC, followers DESC LIMIT 100`).bind(c.user.id, like).all();
  return json({ users: r.results.map((u) => ({ ...u, following: !!u.following })) });
});
on('GET', '/users/:id', async (c) => {
  const id = int(c.p.id);
  const u = await c.env.DB.prepare('SELECT id,name,username,photo_url,bio FROM users WHERE id=?').bind(id).first();
  if (!u) return err('not_found', 404);
  const [st, f, notes] = await Promise.all([
    userStats(c.env, id, c.today),
    c.env.DB.prepare('SELECT 1 AS x FROM follows WHERE follower=? AND followee=?').bind(c.user.id, id).first(),
    c.env.DB.prepare(NOTE_SELECT + ' WHERE n.user_id=?2 AND n.public=1 ORDER BY n.id DESC LIMIT 50').bind(c.user.id, id).all(),
  ]);
  return json({ user: u, stats: st, following: !!f, notes: notes.results.map(noteOut) });
});
on('POST', '/users/:id/follow', async (c) => {
  const id = int(c.p.id);
  if (id === c.user.id) return err('self');
  const db = c.env.DB;
  if (!(await db.prepare('SELECT id FROM users WHERE id=?').bind(id).first())) return err('not_found', 404);
  const f = await db.prepare('SELECT 1 AS x FROM follows WHERE follower=? AND followee=?').bind(c.user.id, id).first();
  if (f) await db.prepare('DELETE FROM follows WHERE follower=? AND followee=?').bind(c.user.id, id).run();
  else await db.prepare('INSERT INTO follows (follower,followee,created_at) VALUES (?,?,?)').bind(c.user.id, id, now()).run();
  return json({ following: !f });
});

// --- Chellenjlar ---
const CH_SELECT = `SELECT c.*, date(c.start, '+'||(c.days-1)||' days') AS end_day,
    (SELECT COUNT(*) FROM challenge_members m WHERE m.challenge_id=c.id) AS members,
    EXISTS(SELECT 1 FROM challenge_members m WHERE m.challenge_id=c.id AND m.user_id=?1) AS joined
    FROM challenges c`;
// Chellenj reytingi: bajarilgan kunlar (kunlik me'yordan kam bo'lmagan), keyin jami betlar
async function chBoard(db, ch, limit) {
  const r = await db.prepare(`SELECT m.user_id, u.name, u.photo_url,
      (SELECT CASE WHEN b.total_pages>0 AND b.cur_page>=b.total_pages THEN 1 ELSE 0 END FROM books b WHERE b.id=m.book_id) AS finished,
      (SELECT COUNT(*) FROM reads r WHERE r.user_id=m.user_id AND r.day>=?2 AND r.day<=?3 AND r.pages>=?4) AS done,
      (SELECT COALESCE(SUM(r.pages),0) FROM reads r WHERE r.user_id=m.user_id AND r.day>=?2 AND r.day<=?3) AS pages
      FROM challenge_members m JOIN users u ON u.id=m.user_id
      WHERE m.challenge_id=?1 ORDER BY done DESC, pages DESC, m.joined_at LIMIT ?5`).bind(ch.id, ch.start, ch.end_day, ch.pages, limit).all();
  return r.results.map((x) => ({ user: { id: x.user_id, name: x.name, photo: x.photo_url }, id: x.user_id, name: x.name, done: x.done, pages: x.pages, finished: !!x.finished }));
}
async function chMine(db, ch, uid, today) {
  const r = await db.prepare('SELECT day, pages FROM reads WHERE user_id=? AND day>=? AND day<=?').bind(uid, ch.start, ch.end_day).all();
  const done = r.results.filter((x) => x.pages >= ch.pages).length;
  const pages = r.results.reduce((a, x) => a + x.pages, 0);
  const t = r.results.find((x) => x.day === today);
  const [m, e, x] = await db.batch([
    db.prepare('SELECT b.id, b.title, b.author, b.cover, b.total_pages, b.cur_page FROM challenge_members m LEFT JOIN books b ON b.id=m.book_id AND b.user_id=m.user_id WHERE m.challenge_id=? AND m.user_id=?').bind(ch.id, uid),
    db.prepare('SELECT id, day, from_page, to_page, quotes, summary, status, ok_at, shared_at FROM challenge_entries WHERE challenge_id=? AND user_id=? ORDER BY day DESC').bind(ch.id, uid),
    db.prepare('SELECT id, day, reason, status FROM challenge_excuses WHERE challenge_id=? AND user_id=? ORDER BY day DESC').bind(ch.id, uid),
  ]);
  const book = m.results[0] && m.results[0].id ? m.results[0] : null;
  const entries = e.results.map((x) => entryState(x, ch));
  const acc = await db.prepare('SELECT access FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first();
  return { done, pages, today_pages: t ? t.pages : 0, days: r.results, book, entries, excuses: x.results, eligible: eligibility(ch, entries, today, x.results, acc && acc.access) };
}
// Kunlik holat: me'yor bajarildimi, 23:59 gacha bajarildimi va karta ulashildimi
function entryState(x, ch) {
  const dl = dayDeadline(x.day);
  const pages = x.to_page - x.from_page + 1;
  return { ...x, pages, ok: pages >= ch.pages, on_time: !!x.ok_at && x.ok_at <= dl, shared: !!x.shared_at, shared_on_time: !!x.shared_at && x.shared_at <= dl };
}
// Sovg'aga talabgorlik: boshlanishdan kechagacha (va bugun bajarilgan bo'lsa bugun ham) har kuni o'z vaqtida me'yor + karta
// Qoldirilgan kunlar (tasdiqlangan muhim sababdan tashqari) MISS_LIMIT ga yetsa, chellenj shu ishtirokchi uchun to'xtaydi
const MISS_LIMIT = 2;
function eligibility(ch, entries, today, excuses = [], access) {
  // Bepul kirishli chellenjda sovg'a faqat 3 shartdan birini bajarganlarga (sovg'a yo'li)
  const prize = !(ch.gated && ch.open_join) || isGranted(access);
  const by = new Map(entries.map((x) => [x.day, x]));
  const exOk = new Set(excuses.filter((x) => x.status === 'ok').map((x) => x.day));
  const last = today > ch.end_day ? ch.end_day : today;
  const missed = [], excused = [];
  for (let d = ch.start; d <= last; d = addDays(d, 1)) {
    const x = by.get(d), good = x && x.on_time && x.shared_on_time;
    if (good) continue;
    if (exOk.has(d)) excused.push(d);
    else if (d < today) missed.push(d);
  }
  const doneDays = entries.filter((x) => x.on_time && x.shared_on_time && x.day >= ch.start && x.day <= ch.end_day).length;
  const stopped = missed.length >= MISS_LIMIT;
  // O'rinlarga faqat muntazamlar: sababli kun ham talabgorlikdan chiqaradi, lekin chellenjda qoldiradi
  return { ok: prize && missed.length === 0 && excused.length === 0, noprize: !prize, stopped, missed, excused, days: doneDays, limit: MISS_LIMIT };
}
const parseGallery = (g) => { try { const a = JSON.parse(g || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.img === 'string' && /^\/prizes\/[\w-]+\.(jpg|png|webp)$/.test(x.img)).slice(0, 12).map((x) => ({ img: x.img, title: String(x.title || '').slice(0, 120), author: String(x.author || '').slice(0, 120) })) : []; } catch { return []; } };
const chOut = (ch, extra) => ({ ...ch, pay_card: undefined, pay_holder: undefined, has_card: !!ch.pay_card, gated: !!ch.gated && !ch.open_join, prize_gated: !!ch.gated && !!ch.open_join, gallery: parseGallery(ch.gallery), group_url: /^https:\/\/t\.me\/[\w+/-]+$/.test(ch.group_url || '') ? ch.group_url : '', promo: !!ch.promo, hidden: !!ch.hidden, joined: !!ch.joined, winners: ch.winners ?? 3, descr: ch.descr || '', announced: !!ch.results_at, ...extra });
on('GET', '/challenges', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const r = await db.prepare(CH_SELECT + (c.isAdmin ? '' : ' WHERE IFNULL(c.hidden,0)=0') + ' ORDER BY c.start DESC, c.id DESC LIMIT 30').bind(uid).all();
  const out = [];
  for (const ch of r.results) {
    const top = await chBoard(db, ch, 10);
    const mine = ch.joined ? await chMine(db, ch, uid, c.today) : null;
    // Qo'shilish yo'li uchun: kitob tanlanganmi, kirish holati, depozit holati
    const mm = ch.joined ? await db.prepare('SELECT m.access, m.book_id, (SELECT status FROM challenge_payments p WHERE p.challenge_id=m.challenge_id AND p.user_id=m.user_id) AS pay FROM challenge_members m WHERE m.challenge_id=? AND m.user_id=?').bind(ch.id, uid).first() : null;
    const my = mm ? { book: !!mm.book_id, access: ch.gated ? (mm.access || '') : 'open', pay: mm.pay || '' } : null;
    const o = chOut(ch, { done: mine ? mine.done : 0, my_pages: mine ? mine.pages : 0, today_pages: mine ? mine.today_pages : 0, top, my });
    if (ch.gated && !c.isAdmin && !(ch.open_join && ch.joined)) o.group_url = '';
    out.push(o);
  }
  return json({ challenges: out, today: c.today });
});
on('GET', '/challenges/:id', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const ch = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(uid, c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  const board = await chBoard(db, ch, 200);
  const mine = ch.joined ? await chMine(db, ch, uid, c.today) : null;
  const finishers = board.filter((x) => x.done >= ch.days).length;
  const myRank = ch.joined ? board.findIndex((x) => x.id === uid) + 1 : null;
  const out = chOut(ch, { done: mine ? mine.done : 0, my_pages: mine ? mine.pages : 0, today_pages: mine ? mine.today_pages : 0 });
  // Yopiq chellenjda guruh havolasi faqat admin tasdiqlagan ishtirokchiga ko'rinadi
  if (ch.gated && !c.isAdmin && !(ch.open_join && ch.joined)) { const am = ch.joined ? await db.prepare('SELECT access FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first() : null; if (!isGranted(am && am.access)) out.group_url = ''; }
  return json({ challenge: out, board, mine, finishers, my_rank: myRank, today: c.today });
});
on('PATCH', '/challenges/:id', async (c) => {
  if (!can(c, 'challenges')) return deny();
  const ch = await c.env.DB.prepare('SELECT * FROM challenges WHERE id=?').bind(c.p.id).first();
  if (!ch) return err('not_found', 404);
  const b = c.body;
  const title = 'title' in b ? str(b.title, 120) || ch.title : ch.title;
  const days = 'days' in b ? int(b.days) : ch.days, pages = 'pages' in b ? int(b.pages) : ch.pages;
  const start = 'start' in b && DAY_RE.test(b.start || '') ? b.start : ch.start;
  if (!(days > 0 && days <= 366) || !(pages > 0 && pages <= 1000)) return err('fields');
  const winners = 'winners' in b ? Math.max(1, Math.min(50, int(b.winners) || 3)) : (ch.winners ?? 3);
  const promo = 'promo' in b ? (b.promo ? 1 : 0) : (ch.promo || 0), hidden = 'hidden' in b ? (b.hidden ? 1 : 0) : (ch.hidden || 0);
  if ('gated' in b || 'pay_amount' in b || 'pay_card' in b || 'pay_holder' in b) {
    const amt = 'pay_amount' in b ? Math.max(0, Math.min(10_000_000, int(b.pay_amount) || 0)) : (ch.pay_amount ?? 25000);
    const card = 'pay_card' in b && c.isOwner ? String(b.pay_card || '').replace(/[^\d ]/g, '').trim().slice(0, 23) : (ch.pay_card || '');
    await c.env.DB.prepare('UPDATE challenges SET gated=?, pay_amount=?, pay_card=?, pay_holder=? WHERE id=?')
      .bind('gated' in b ? (b.gated ? 1 : 0) : (ch.gated || 0), amt, card, 'pay_holder' in b ? str(b.pay_holder, 80) : (ch.pay_holder || ''), ch.id).run();
  }
  if ('join_close' in b) await c.env.DB.prepare('UPDATE challenges SET join_close=? WHERE id=?').bind(DAY_RE.test(b.join_close || '') ? b.join_close : null, ch.id).run();
  if ('group_url' in b) {
    const g = String(b.group_url || '').trim();
    if (g && !/^https:\/\/t\.me\/[\w+/-]+$/.test(g)) return err('group_url');
    await c.env.DB.prepare('UPDATE challenges SET group_url=? WHERE id=?').bind(g, ch.id).run();
  }
  await c.env.DB.prepare('UPDATE challenges SET title=?,book=?,days=?,pages=?,start=?,prize=?,descr=?,winners=?,promo=?,hidden=? WHERE id=?')
    .bind(title, 'book' in b ? str(b.book, 200) : ch.book, days, pages, start, 'prize' in b ? str(b.prize, 300) : ch.prize, 'descr' in b ? str(b.descr, 1000) : (ch.descr || ''), winners, promo, hidden, ch.id).run();
  return json({ ok: true });
});
// Admin: natijalar (g'oliblar) — oldin ko'rish, keyin kanalga e'lon
async function chResults(c) {
  const ch = await c.env.DB.prepare(CH_SELECT + ' WHERE c.id=?2').bind(c.user.id, c.p.id).first();
  if (!ch) return null;
  const board = await chBoard(c.env.DB, ch, 200);
  const [ent, exc, accs] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT user_id, day, from_page, to_page, ok_at, shared_at FROM challenge_entries WHERE challenge_id=?').bind(ch.id),
    c.env.DB.prepare('SELECT user_id, day, status FROM challenge_excuses WHERE challenge_id=?').bind(ch.id),
    c.env.DB.prepare('SELECT user_id, access FROM challenge_members WHERE challenge_id=?').bind(ch.id),
  ]);
  const accOf = new Map(accs.results.map((a) => [a.user_id, a.access]));
  const after = addDays(ch.end_day, 1);
  const finishers = board.filter((x) => {
    const es = ent.results.filter((e) => e.user_id === x.id).map((e) => entryState(e, ch));
    if (!es.length) return false;
    const el = eligibility(ch, es, after, exc.results.filter((e) => e.user_id === x.id), accOf.get(x.id));
    return el.ok;
  }).sort((a, b) => b.pages - a.pages); // g'oliblar: har kuni bajarganlar orasidan eng ko'p bet o'qiganlar
  const winners = finishers.slice(0, ch.winners ?? 3);
  const medal = ['🥇', '🥈', '🥉'];
  const L = [`🏁 <b>"${escHtml(ch.title)}" chellenji yakunlandi!</b>`, `${ch.start} — ${ch.end_day} · ${ch.days} kun, kuniga ${ch.pages} bet`, '',
    `👥 Ishtirokchilar: ${ch.members} · ✅ Oxirigacha yetganlar: ${finishers.length}`];
  if (winners.length) { L.push('', "<b>G'oliblar:</b>"); winners.forEach((w, i) => L.push(`${medal[i] || (i + 1) + '.'} ${escHtml(w.name)} — ${w.done}/${ch.days} kun, ${w.pages} bet`)); }
  else L.push('', "Bu safar barcha kunlarni to'liq bajargan ishtirokchi bo'lmadi.");
  if (ch.prize && winners.length) L.push('', `🎁 Sovg'a: ${escHtml(ch.prize)}. G'oliblar sovg'a kitoblardan o'zi yoqtirganini tanlaydi.`);
  L.push('', 'Barchaga rahmat! Keyingi chellenjda ko\'rishguncha 📚');
  return { ch, board, finishers: finishers.length, winners, text: L.join('\n') };
}
on('GET', '/challenges/:id/results', async (c) => {
  if (!c.isAdmin) return deny();
  const r = await chResults(c);
  if (!r) return err('not_found', 404);
  return json({ finishers: r.finishers, winners: r.winners, text: r.text, ended: c.today > r.ch.end_day, announced: !!r.ch.results_at });
});
on('POST', '/challenges/:id/results', async (c) => {
  if (!c.isOwner) return deny();
  const r = await chResults(c);
  if (!r) return err('not_found', 404);
  const j = await tg(c.env, 'sendMessage', {
    chat_id: channelId(c.env), text: withAppLink(r.text, botUsername(c.env), 4096), parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  });
  if (!j.ok) return json({ error: 'telegram', detail: j.description || '' }, 502);
  await c.env.DB.prepare('UPDATE challenges SET results_at=? WHERE id=?').bind(now(), r.ch.id).run();
  return json({ ok: true });
});
on('POST', '/challenges', async (c) => {
  if (!can(c, 'challenges')) return deny();
  const b = c.body, title = str(b.title, 120), days = int(b.days), pages = int(b.pages);
  const start = DAY_RE.test(b.start || '') ? b.start : c.today;
  if (!title || !(days > 0 && days <= 366) || !(pages > 0 && pages <= 1000)) return err('fields');
  const winners = Math.max(1, Math.min(50, int(b.winners) || 3));
  const r = await c.env.DB.prepare('INSERT INTO challenges (title,book,days,pages,start,prize,created_at,descr,winners,promo,hidden) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .bind(title, str(b.book, 200), days, pages, start, str(b.prize, 300), now(), str(b.descr, 1000), winners, b.promo ? 1 : 0, b.hidden ? 1 : 0).run();
  return json({ id: r.meta.last_row_id });
});
on('DELETE', '/challenges/:id', async (c) => {
  if (!can(c, 'challenges')) return deny();
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM challenge_members WHERE challenge_id=?').bind(c.p.id),
    c.env.DB.prepare('DELETE FROM challenge_entries WHERE challenge_id=?').bind(c.p.id),
    c.env.DB.prepare('DELETE FROM challenges WHERE id=?').bind(c.p.id),
  ]);
  return json({ ok: true });
});
on('POST', '/challenges/:id/join', async (c) => {
  const db = c.env.DB;
  const ch = await db.prepare(`SELECT id, hidden, join_close, date(start, '+'||(days-1)||' days') AS end_day FROM challenges WHERE id=?`).bind(c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  if (!c.body.leave && c.today > ch.end_day) return err('ended', 409);
  if (!c.body.leave && ch.join_close && c.today > ch.join_close && !c.isAdmin) {
    const was = await db.prepare('SELECT 1 FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(c.p.id, c.user.id).first();
    if (!was) return err('join_closed', 409); // a'zo bo'lganlar kitobini almashtira oladi
  }
  if (c.body.leave) { await db.prepare('DELETE FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(c.p.id, c.user.id).run(); return json({ ok: true }); }
  // Kitob: javondagi kitob (book_id) yoki yangi kitob (title, author, total_pages)
  let bookId = null;
  if (c.body.book_id) {
    const b = await db.prepare('SELECT id FROM books WHERE id=? AND user_id=?').bind(c.body.book_id, c.user.id).first();
    if (!b) return err('book');
    bookId = b.id;
    const tp = pagesNum(c.body.total_pages);
    if (tp) await db.prepare('UPDATE books SET total_pages=? WHERE id=? AND (total_pages IS NULL OR total_pages=0)').bind(tp, bookId).run();
    await db.prepare("UPDATE books SET status='reading' WHERE id=? AND status='want'").bind(bookId).run();
  } else if (str(c.body.title, 200)) {
    const title = str(c.body.title, 200);
    const r = await db.prepare('INSERT INTO books (user_id,title,author,cover,status,created_at,total_pages,cur_page,bkey) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(c.user.id, title, str(c.body.author, 200), '', 'reading', now(), pagesNum(c.body.total_pages) || 0, 0, bookKey(title)).run();
    bookId = r.meta.last_row_id;
  }
  await db.prepare('INSERT INTO challenge_members (challenge_id,user_id,joined_at,book_id) VALUES (?,?,?,?) ON CONFLICT(challenge_id,user_id) DO UPDATE SET book_id=COALESCE(excluded.book_id, challenge_members.book_id)')
    .bind(c.p.id, c.user.id, now(), bookId).run();
  // Ilova ichidan kelgan taklif (start_param r<chellenj>_<kim>)
  const rm = String(c.body.ref || '').match(/^r(\d+)_(\d+)$/);
  if (rm && +rm[1] === c.p.id && +rm[2] !== c.user.id) await db.prepare('INSERT OR IGNORE INTO challenge_refs (user_id,challenge_id,inviter,created_at) VALUES (?,?,?,?)').bind(c.user.id, c.p.id, +rm[2], now()).run();
  return json({ ok: true, book_id: bookId });
});
// Chellenj kundaligi: bugungi (yoki kechagi) o'qish — betdan betgacha, iqtibos, xulosa
on('POST', '/challenges/:id/entry', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const ch = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(uid, c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  if (!ch.joined) return err('not_joined', 409);
  if (!(await needAccess(c, ch))) return err('no_access', 409);
  const day = c.body.day || c.today;
  if (day !== c.today && day !== addDays(c.today, -1)) return err('bad_day');
  if (day < ch.start || day > ch.end_day) return err('out_of_range', 409);
  const from = int(c.body.from_page), to = int(c.body.to_page);
  if (from === null || to === null || from < 0 || to < from || to - from > 2000) return err('bad_pages');
  const quotes = str(c.body.quotes, 2000), summary = str(c.body.summary, 2000);
  const pages = to - from + 1;
  const old = await db.prepare('SELECT id, from_page, to_page, status, ok_at FROM challenge_entries WHERE challenge_id=? AND user_id=? AND day=?').bind(ch.id, uid, day).first();
  const okAt = old && old.ok_at ? old.ok_at : (to - from + 1 >= ch.pages ? now() : null);
  const oldPages = old ? old.to_page - old.from_page + 1 : 0;
  const cur = await db.prepare('SELECT pages FROM reads WHERE user_id=? AND day=?').bind(uid, day).first();
  const newDay = Math.max(0, (cur ? cur.pages : 0) - oldPages) + pages;
  const m = await db.prepare('SELECT book_id FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first();
  const st = old && old.status === 'sent' ? 'sent' : 'new';
  const q = [
    old ? db.prepare('UPDATE challenge_entries SET from_page=?, to_page=?, quotes=?, summary=?, status=?, updated_at=?, ok_at=? WHERE id=?').bind(from, to, quotes, summary, st, now(), okAt, old.id)
      : db.prepare('INSERT INTO challenge_entries (challenge_id,user_id,day,from_page,to_page,quotes,summary,status,created_at,updated_at,ok_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(ch.id, uid, day, from, to, quotes, summary, 'new', now(), now(), okAt),
    db.prepare('INSERT INTO reads (user_id,day,pages) VALUES (?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET pages=excluded.pages').bind(uid, day, newDay),
  ];
  if (m && m.book_id) q.push(db.prepare('UPDATE books SET cur_page=MAX(IFNULL(cur_page,0), ?) WHERE id=? AND user_id=?').bind(to, m.book_id, uid));
  await db.batch(q);
  if (m && m.book_id) await db.prepare("UPDATE books SET status='done' WHERE id=? AND total_pages>0 AND cur_page>=total_pages AND status<>'done'").bind(m.book_id).run();
  return json({ ok: true, pages, goal_ok: pages >= ch.pages, on_time: !!okAt && okAt <= dayDeadline(day), stats: await userStats(c.env, uid, c.today) });
});
// Kun tugashi: Toshkent vaqti bilan 23:59:59 (UTC+5)
export const dayDeadline = (day) => Date.parse(day + 'T23:59:59+05:00') / 1000;
const KUN = (ch, day) => Math.round((Date.parse(day) - Date.parse(ch.start)) / 864e5) + 1;
// Admin uchun kanalga yuboriladigan matnning 3 xil varianti
export function entryCaptions(e, chan) {
  const n = KUN(e, e.day), who = `${escHtml(e.name)}${e.username ? ' (@' + escHtml(e.username) + ')' : ''}`;
  const book = e.book_title ? `«${escHtml(e.book_title)}»${e.book_author ? ' — ' + escHtml(e.book_author) : ''}` : '';
  const pages = e.to_page - e.from_page + 1, q = escHtml(e.quotes || ''), sm = escHtml(e.summary || '');
  const tag = `#chellenj #${n}kun ${escHtml(chan)}`;
  const a = [`📖 <b>${who}</b> · ${escHtml(e.title)}, ${n}/${e.days}-kun`, `${book ? book + '\n' : ''}Bugun: ${e.from_page}–${e.to_page}-betlar (${pages} bet)`];
  if (q) a.push(`💬 <b>Iqtibos:</b>\n<blockquote>${q}</blockquote>`);
  if (sm) a.push(`📝 <b>Xulosa:</b> ${sm}`);
  a.push(tag);
  const b = [];
  if (q) b.push(`<blockquote>${q}</blockquote>${book ? '\n— ' + book + ', ' + e.to_page + '-bet' : ''}`);
  if (sm) b.push(sm);
  b.push(`✍️ ${who}\n🏁 ${escHtml(e.title)}: ${n}/${e.days}-kun`, tag.replace('#chellenj', '#iqtibos #chellenj'));
  const short = sm.length > 300 ? sm.slice(0, 297) + '…' : sm;
  const cc = [`✅ <b>${who}</b> bugun ${pages} bet o'qidi${book ? ': ' + book + ', ' + e.from_page + '–' + e.to_page + '-betlar' : ''}.`];
  if (short) cc.push(short);
  cc.push(`🏁 ${escHtml(e.title)}: ${n}/${e.days}-kun · kuniga ${e.pages}+ bet\n${tag}`);
  return [
    { id: 'diary', name: 'Kundalik', text: a.join('\n\n') },
    { id: 'quote', name: 'Iqtibos', text: b.join('\n\n') },
    { id: 'short', name: 'Qisqa', text: cc.join('\n\n') },
  ];
}
const ENTRY_SELECT = `SELECT e.*, u.name, u.username, u.consent, c.title, c.days, c.pages, c.start, b.title AS book_title, b.author AS book_author
  FROM challenge_entries e JOIN users u ON u.id=e.user_id JOIN challenges c ON c.id=e.challenge_id
  LEFT JOIN challenge_members m ON m.challenge_id=e.challenge_id AND m.user_id=e.user_id LEFT JOIN books b ON b.id=m.book_id`;
on('GET', '/admin/entries', async (c) => {
  if (!c.isAdmin) return deny();
  const st = ['new', 'sent', 'skip'].includes(c.url.searchParams.get('status')) ? c.url.searchParams.get('status') : 'new';
  const chId = int(c.url.searchParams.get('ch'));
  const r = await c.env.DB.prepare(ENTRY_SELECT + ' WHERE e.status=?' + (chId ? ' AND e.challenge_id=?' : '') + ' ORDER BY e.updated_at DESC LIMIT 50')
    .bind(...(chId ? [st, chId] : [st])).all();
  const cnt = await c.env.DB.prepare("SELECT COUNT(*) AS k FROM challenge_entries WHERE status='new'" + (chId ? ' AND challenge_id=?' : '')).bind(...(chId ? [chId] : [])).first();
  const chan = channelId(c.env), adminId = String(c.env.ADMIN_ID);
  return json({
    new_count: cnt.k,
    entries: r.results.map((e) => ({
      id: e.id, day: e.day, challenge_id: e.challenge_id, n: KUN(e, e.day), days: e.days, from_page: e.from_page, to_page: e.to_page, quotes: e.quotes, summary: e.summary, status: e.status,
      user: { id: e.user_id, name: e.name, username: e.username }, consent: !!e.consent || String(e.user_id) === adminId,
      book: e.book_title ? { title: e.book_title, author: e.book_author } : null, captions: entryCaptions(e, chan),
    })),
  });
});
on('POST', '/admin/entries/:id', async (c) => {
  if (!can(c, 'entries')) return deny();
  const e = await c.env.DB.prepare(ENTRY_SELECT + ' WHERE e.id=?').bind(c.p.id).first();
  if (!e) return err('not_found', 404);
  if (c.body.action === 'skip' || c.body.action === 'new') {
    await c.env.DB.prepare('UPDATE challenge_entries SET status=? WHERE id=?').bind(c.body.action, e.id).run();
    return json({ ok: true });
  }
  if (c.body.action !== 'send') return err('action');
  if (!can(c, 'entries_send')) return deny();
  if (!e.consent && String(e.user_id) !== String(c.env.ADMIN_ID)) return err('no_consent', 409);
  if (e.status === 'sent' && !c.body.again) return err('already_sent', 409);
  const caps = entryCaptions(e, channelId(c.env));
  let text = caps.find((x) => x.id === c.body.variant)?.text || caps[0].text;
  // Admin matnni tahrirlagan bo'lsa: oddiy matn sifatida yuboramiz (HTML belgilarini xavfsiz qilib)
  if (typeof c.body.text === 'string' && c.body.text.trim()) text = escHtml(c.body.text.trim().slice(0, 4000));
  const j = await tg(c.env, 'sendMessage', { chat_id: channelId(c.env), text, parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  if (!j.ok) return json({ error: 'telegram', detail: j.description || '' }, 502);
  await c.env.DB.prepare("UPDATE challenge_entries SET status='sent', sent_at=? WHERE id=?").bind(now(), e.id).run();
  return json({ ok: true });
});
// ---------- Kanal e'lonlari (admin tasdig'i bilan) ----------
// Post matni HTML (nomli havolalar, qalin yozuv) bo'lsa, Telegramga HTML sifatida yuboriladi
const isHtmlPost = (t) => /<a href="|<b>|<i>/.test(t || '');
const postPhoto = (origin, p) => p.photo_id || (p.image ? (/^https?:\/\//.test(p.image) ? p.image : origin + p.image) : '');
// Admin botda tahrirlaganda Telegram formatlashini (qalin, havola) HTML ga aylantiramiz
function entitiesToHtml(text, ents) {
  if (!ents || !ents.length) return null;
  const e = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tag = { bold: ['<b>', '</b>'], italic: ['<i>', '</i>'], underline: ['<u>', '</u>'], text_link: null };
  const ins = [];
  for (const en of ents) {
    if (en.type === 'text_link') ins.push([en.offset, 0, `<a href="${e(en.url).replace(/"/g, '&quot;')}">`], [en.offset + en.length, 1, '</a>']);
    else if (tag[en.type]) ins.push([en.offset, 0, tag[en.type][0]], [en.offset + en.length, 1, tag[en.type][1]]);
  }
  if (!ins.length) return null;
  ins.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let out = '', pos = 0;
  for (const [o, , t] of ins) { out += e(text.slice(pos, o)) + t; pos = o; }
  return out + e(text.slice(pos));
}
// Kanal postlari tugmasiz chiqadi (izohlar ochiq qolsin), ilova havolasi matn oxirida bo'ladi
function withAppLink(text, bot, max) {
  const link = `https://t.me/${bot}?start=app`;
  if (text.includes(`t.me/${bot}`) || text.includes('@' + bot)) return isHtmlPost(text) ? text : text.slice(0, max);
  const tail = `\n\n📲 Ilovani ochish: ${link}`;
  return text.length + tail.length <= max ? text + tail : text.slice(0, max);
}
// Toshkent vaqti bilan HH:MM ning eng yaqin kelgusi lahzasi (o'tib ketgan bo'lsa ertaga)
function nextTashkent(hhmm, nowSec = now()) {
  const h = +hhmm.slice(0, 2), m = +hhmm.slice(2, 4);
  if (!(h < 24 && m < 60)) return null;
  const local = new Date((nowSec + 300 * 60) * 1000);
  let t = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), h, m) / 1000 - 300 * 60;
  if (t <= nowSec + 60) t += 86400;
  return t;
}
const tashkentLabel = (sec) => { const d = new Date((sec + 300 * 60) * 1000); return `${d.getUTCDate()}-${['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'][d.getUTCMonth()]} ${d.toISOString().slice(11, 16)}`; };
const POST_TIMES = ['1200', '1800', '2000', '2100'];
async function sendPostPreview(env, origin, post) {
  const future = post.post_at && post.post_at > now();
  const kb = { inline_keyboard: [
    future ? [{ text: `✅ Tasdiqlash · ${tashkentLabel(post.post_at)}`, callback_data: 'cp:ok:' + post.day }, { text: '🚀 Hozir', callback_data: 'cp:now:' + post.day }]
      : [{ text: '✅ Hozir kanalga yuborish', callback_data: 'cp:now:' + post.day }],
    POST_TIMES.map((x) => ({ text: '⏰ ' + x.slice(0, 2) + ':' + x.slice(2), callback_data: `cp:at:${post.day}:${x}` })),
    [{ text: '✏️ Ilovada tahrirlash', web_app: { url: origin + '/#posts' } }, { text: '❌ Bekor qilish', callback_data: 'cp:no:' + post.day }],
  ] };
  const extra = post.day.length > 10, pod = /-9$/.test(post.day);
  const html = isHtmlPost(post.text);
  const head = `🗓 ${pod ? 'Podkast posti' : extra ? 'Qo\'shimcha kanal posti' : post.day + ' uchun kanal posti'} (qoralama)${future ? ' · tasdiqlasangiz ' + tashkentLabel(post.post_at) + ' da chiqadi' : ''}\n\n`;
  const caption = html ? head.replace(/&/g, '&amp;').replace(/</g, '&lt;') + post.text : (head + post.text).slice(0, 1024);
  const photo = postPhoto(origin, post), pm = html ? { parse_mode: 'HTML' } : {};
  let j = photo ? await tg(env, 'sendPhoto', { chat_id: env.ADMIN_ID, photo, caption, reply_markup: kb, ...pm })
    : await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: caption, reply_markup: kb, link_preview_options: { is_disabled: true }, ...pm });
  if (!j.ok && photo) j = await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `⚠️ Rasm yuklanmadi (${String(j.description || '').slice(0, 80)}). Matn:\n\n` + caption, reply_markup: kb, ...pm });
  if (j.ok) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, reply_to_message_id: j.result.message_id,
    text: "✏️ Tahrirlash: shu postga javob (reply) qilib yangi matnni yuboring. Rasmni almashtirish uchun yangi rasmni izoh bilan yuboring. Boshqa vaqt kerak bo'lsa, javobga 14:30 kabi vaqtni yozing." }).catch(() => null);
  if (j.ok) {
    const ph = j.result.photo ? j.result.photo[j.result.photo.length - 1].file_id : null;
    await env.DB.prepare("UPDATE channel_posts SET status='sent_admin', admin_msg=?, photo_id=COALESCE(?, photo_id) WHERE day=?").bind(j.result.message_id ?? null, ph, post.day).run();
  }
  return j;
}
on('GET', '/admin/posts', async (c) => {
  if (!c.isAdmin) return deny();
  const r = await c.env.DB.prepare('SELECT day, text, image, status, posted_at, post_at FROM channel_posts WHERE day>=? ORDER BY day LIMIT 30').bind(addDays(c.today, -2)).all();
  return json({ posts: r.results, today: c.today });
});
on('POST', '/admin/posts', async (c) => {
  if (!c.isOwner) return deny();
  const db = c.env.DB, day = POST_KEY_RE.test(c.body.day || '') ? c.body.day : null;
  if (!day) return err('day');
  const p = await db.prepare('SELECT * FROM channel_posts WHERE day=?').bind(day).first();
  if (c.body.action === 'save') {
    const text = str(c.body.text, 1000);
    if (!text) return err('text');
    if (p && p.status === 'posted') return err('already_posted', 409);
    await db.prepare("INSERT INTO channel_posts (day,text,image,status,updated_at) VALUES (?,?,?,'draft',?) ON CONFLICT(day) DO UPDATE SET text=excluded.text, status='draft', updated_at=excluded.updated_at")
      .bind(day, text, p ? p.image : '', now()).run();
    return json({ ok: true });
  }
  if (!p) return err('not_found', 404);
  if (c.body.action === 'preview') { const j = await sendPostPreview(c.env, c.url.origin, p); return j.ok ? json({ ok: true }) : json({ error: 'telegram', detail: j.description || '' }, 502); }
  if (c.body.action === 'cancel') { await db.prepare("UPDATE channel_posts SET status='cancelled' WHERE day=? AND status<>'posted'").bind(day).run(); return json({ ok: true }); }
  return err('action');
});
// ---------- Kirish shartlari ----------
// 3 yo'ldan biri: kanalga N do'st (shaxsiy havola), depozit (admin tasdiqlaydi), chellenjga M do'st
// access: '' | 'rv:invite' | 'rv:ref' (Bajarildi bosilgan, admin tasdig'i kutilmoqda) | invite | pay | ref | admin | open
const isGranted = (a) => !!a && !String(a).startsWith('rv:');
async function chAccess(env, ch, uid, verify = false) {
  const db = env.DB;
  const m = await db.prepare('SELECT access FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first();
  const [inv, refs, pay, link] = await db.batch([
    db.prepare('SELECT user_id FROM channel_joins WHERE inviter=? AND left_at IS NULL').bind(uid),
    db.prepare(`SELECT r.user_id, u.name, (IFNULL(m.access,'')<>'' AND m.access NOT LIKE 'rv:%') AS ok FROM challenge_refs r JOIN users u ON u.id=r.user_id
      JOIN challenge_members m ON m.challenge_id=r.challenge_id AND m.user_id=r.user_id WHERE r.challenge_id=? AND r.inviter=?`).bind(ch.id, uid),
    db.prepare('SELECT id, method, status, refunded_at, CASE WHEN receipt IS NULL THEN 0 ELSE 1 END AS has_receipt FROM challenge_payments WHERE challenge_id=? AND user_id=?').bind(ch.id, uid),
    db.prepare('SELECT link FROM channel_invites WHERE user_id=?').bind(uid),
  ]);
  const goalI = ch.invite_goal || 10, goalR = ch.ref_goal || 2;
  let access = !ch.gated ? 'open' : (m && m.access) || '';
  const refOk = refs.results.filter((x) => x.ok).length;
  const p = pay.results[0] || null;
  // Shart bajarilganmi (ready). To'lovni admin allaqachon tasdiqlagan bo'lsa, kirish darhol ochiladi.
  let invOk = inv.results.length >= goalI;
  if (invOk && verify && m && ch.gated && !isGranted(access)) {
    let still = 0;
    for (const j of inv.results.slice(0, goalI * 2)) { if (await isChannelMember(env, j.user_id)) still++; else await db.prepare('UPDATE channel_joins SET left_at=? WHERE user_id=?').bind(now(), j.user_id).run(); }
    invOk = still >= goalI;
  }
  if (m && ch.gated && !isGranted(access) && p && p.status === 'ok') {
    await db.prepare('UPDATE challenge_members SET access=?, access_at=? WHERE challenge_id=? AND user_id=?').bind('pay', now(), ch.id, uid).run(); access = 'pay';
  }
  return {
    gated: !!ch.gated, joined: !!m, access, granted: isGranted(access), review: String(access).startsWith('rv:') ? access.slice(3) : '',
    ready: { invite: invOk, ref: refOk >= goalR },
    invites: { count: inv.results.length, goal: goalI, link: link.results[0] ? link.results[0].link : '' },
    refs: { count: refOk, joined: refs.results.length, goal: goalR, link: `https://t.me/${botUsername(env)}?start=r${ch.id}_${uid}`, names: refs.results.map((x) => ({ name: x.name, ok: !!x.ok })) },
    pay: { amount: ch.pay_amount ?? 25000, has_card: !!ch.pay_card, status: p ? p.status : '', method: p ? p.method : '', refunded: !!(p && p.refunded_at) },
  };
}
const needAccess = async (c, ch) => !ch.gated || !!ch.open_join || (await chAccess(c.env, ch, c.user.id)).granted;
// Ishtirokchi shartni bajarib «Bajarildi»ni bosadi: admin tasdig'iga yuboriladi
on('POST', '/challenges/:id/done', async (c) => {
  const ch = await c.env.DB.prepare('SELECT * FROM challenges WHERE id=?').bind(c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  const path = c.body.path === 'invite' ? 'invite' : c.body.path === 'ref' ? 'ref' : null;
  if (!path) return err('path');
  const r = await submitDone(c.env, ch, c.user.id, path);
  return r.error ? err(r.error, 409) : json(r);
});
// «Bajarildi»: shart bajarilganini tekshirib, egasiga tasdiqlash tugmalari bilan yuboradi (ilova va bot uchun umumiy)
// Bepul kirishli chellenjda sovg'a sharti faqat qo'shilish yopilguncha (egasining qarori, 1-yanvar)
const UZM = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const fmtUzDay = (d) => `${+String(d).slice(8, 10)}-${UZM[+String(d).slice(5, 7) - 1]}`;
const prizeClosed = (ch) => !!(ch && ch.gated && ch.open_join && ch.join_close && tashToday() > ch.join_close);
async function submitDone(env, ch, uid, path) {
  const db = env.DB;
  if (prizeClosed(ch)) return { error: 'prize_closed' };
  const a = await chAccess(env, ch, uid, true);
  if (!a.joined) return { error: 'not_joined' };
  if (a.granted) return { ok: true, granted: true };
  if (!a.ready[path]) return { error: 'not_ready' };
  await db.prepare('UPDATE challenge_members SET access=?, access_at=? WHERE challenge_id=? AND user_id=?').bind('rv:' + path, now(), ch.id, uid).run();
  const u = await db.prepare('SELECT name, username FROM users WHERE id=?').bind(uid).first() || { name: "A'zo" };
  const what = path === 'invite' ? `kanalga ${a.invites.count} ta do'st taklif qildi` : `chellenjga ${a.refs.count} ta do'st taklif qildi`;
  await notifyAdmins(env, 'owner', { parse_mode: 'HTML', text: `🔑 <b>Kirish so'rovi</b> · ${escHtml(ch.title)}\n${escHtml(u.name)}${u.username ? ' (@' + escHtml(u.username) + ')' : ''}: ${what}.\n\nTasdiqlasangiz, unga guruhga kirish yo'li ochiladi.`,
    reply_markup: { inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: `ga:ok:${ch.id}:${uid}` }, { text: '❌ Rad etish', callback_data: `ga:no:${ch.id}:${uid}` }]] } });
  return { ok: true };
}
// Kirish ochilgani haqida xabar: guruhga kirish tugmasi shu xabarning o'zida
const groupLink = (ch) => (/^https:\/\/t\.me\/[\w+/-]+$/.test((ch && ch.group_url) || '') ? ch.group_url : '');
function accessOkMsg(origin, ch, why) {
  const g = groupLink(ch);
  const kb = [...(g ? [[{ text: '🤝 Guruhga kirish', url: g }]] : []), [{ text: '📲 Ilovani ochish', web_app: { url: origin + '/' } }]];
  const text = ch.open_join
    ? `✅ «${ch.title}»: ${why}, endi siz sovg'a yo'lidasiz: kitob sovg'alari uchun bellashasiz!` + (g ? "\n\nGuruhda hali bo'lmasangiz, pastdagi «🤝 Guruhga kirish» tugmasini bosib, qo'shilish so'rovini yuboring." : '')
    : `✅ «${ch.title}»: ${why}, kirishingiz ochildi!\n\n` + (g ? "Pastdagi «🤝 Guruhga kirish» tugmasini bosing va «Qo'shilish so'rovini yuborish»ni bosing: bot sizni darhol qabul qiladi." : "Guruh havolasini admin tez orada yuboradi.");
  return { text, reply_markup: { inline_keyboard: kb } };
}
// Kirishni ochish yoki yopish (egasi): ilova yoki bot tugmasidan
async function decideAccess(env, origin, chId, uid, ok) {
  const db = env.DB;
  const ch = await db.prepare('SELECT * FROM challenges WHERE id=?').bind(chId).first();
  const m = ch && await db.prepare('SELECT access FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(chId, uid).first();
  if (!m) return { ok: false };
  const cur = m.access || '';
  const next = ok ? (cur.startsWith('rv:') ? cur.slice(3) : isGranted(cur) ? cur : 'admin') : '';
  await db.prepare('UPDATE challenge_members SET access=?, access_at=? WHERE challenge_id=? AND user_id=?').bind(next, now(), chId, uid).run();
  if (ok && ch.group_chat) await tg(env, 'approveChatJoinRequest', { chat_id: ch.group_chat, user_id: uid }).catch(() => null);
  const app = { inline_keyboard: [[{ text: '📲 Ilovani ochish', web_app: { url: origin + '/' } }]] };
  await tg(env, 'sendMessage', ok ? { chat_id: uid, ...accessOkMsg(origin, ch, "so'rovingiz tasdiqlandi") }
    : { chat_id: uid, reply_markup: app, text: `«${ch.title}»: kirish so'rovingiz hozircha tasdiqlanmadi. Shartni tekshirib, ilovada yoki botda /chellenj orqali qayta «Bajarildi»ni bosishingiz mumkin.` }).catch(() => null);
  return { ok: true, access: next };
}
on('GET', '/challenges/:id/access', async (c) => {
  const ch = await c.env.DB.prepare('SELECT * FROM challenges WHERE id=?').bind(c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  const a = await chAccess(c.env, ch, c.user.id, true);
  // Karta raqami faqat to'lov bosqichida (step=pay) va hali to'lanmagan qo'shilgan ishtirokchiga
  if (c.url.searchParams.get('step') === 'pay' && a.joined && !a.granted && ch.pay_card) a.pay.card = ch.pay_card, a.pay.holder = ch.pay_holder || '';
  return json(a);
});
on('POST', '/challenges/:id/invite-link', async (c) => {
  const r = await ensureInviteLink(c.env, c.user.id);
  return r.link ? json({ link: r.link }) : json({ error: 'invite_link', detail: r.detail || '' }, 502);
});
// Shaxsiy kanal taklif havolasi (bir marta yaratiladi): ilova va bot uchun umumiy
async function ensureInviteLink(env, uid) {
  const db = env.DB;
  const old = await db.prepare('SELECT link FROM channel_invites WHERE user_id=?').bind(uid).first();
  if (old) return { link: old.link };
  const j = await tg(env, 'createChatInviteLink', { chat_id: channelId(env), name: ('ilm_u' + uid).slice(0, 32) });
  if (!j.ok) {
    await notifyAdmins(env, 'owner', { text: `⚠️ Bot kanalda shaxsiy taklif havolasini yarata olmadi: ${String(j.description || '').slice(0, 200)}\nKanal sozlamalarida @${botUsername(env)} admin bo'lib, «Taklif havolalari orqali qo'shish» huquqi yoqilganini tekshiring.` }).catch(() => null);
    return { detail: j.description || '' };
  }
  await db.prepare('INSERT OR IGNORE INTO channel_invites (user_id,link,created_at) VALUES (?,?,?)').bind(uid, j.result.invite_link, now()).run();
  const again = await db.prepare('SELECT link FROM channel_invites WHERE user_id=?').bind(uid).first();
  return { link: again ? again.link : j.result.invite_link };
}
on('POST', '/challenges/:id/pay', async (c) => {
  const db = c.env.DB;
  const ch = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(c.user.id, c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  if (!ch.joined) return err('not_joined', 409);
  const method = c.body.method === 'cash' ? 'cash' : c.body.method === 'card' ? 'card' : null;
  if (!method) return err('method');
  let receipt = null;
  if (method === 'card') {
    const m = String(c.body.receipt || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!m || m[1].length > 900_000) return err('receipt');
    receipt = m[1];
  }
  const r = await submitPayment(c.env, ch, c.user.id, method, receipt);
  return r.error ? err(r.error, 409) : json({ ok: true });
});
async function submitPayment(env, ch, uid, method, receipt) {
  const db = env.DB;
  if (prizeClosed(ch)) return { error: 'prize_closed' };
  const old = await db.prepare('SELECT status FROM challenge_payments WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first();
  if (old && old.status === 'ok') return { error: 'already_ok' };
  await db.prepare('INSERT INTO challenge_payments (challenge_id,user_id,method,receipt,status,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(challenge_id,user_id) DO UPDATE SET method=excluded.method, receipt=excluded.receipt, status=\'new\', created_at=excluded.created_at, decided_at=NULL')
    .bind(ch.id, uid, method, receipt, 'new', now()).run();
  const u = await db.prepare('SELECT name, username FROM users WHERE id=?').bind(uid).first() || { name: "A'zo" };
  await notifyAdmins(env, 'owner', { parse_mode: 'HTML',
    text: `💳 <b>Depozit</b> · ${escHtml(ch.title)}\n${escHtml(u.name)}${u.username ? ' (@' + escHtml(u.username) + ')' : ''} · ${method === 'cash' ? 'naqd to\'laydi' : 'karta orqali, chek yuklandi'}\n\nIlovada chellenj sahifasidan tasdiqlang.` }).catch(() => null);
  return { ok: true };
}
on('GET', '/admin/payments/:id', async (c) => {
  if (!c.isAdmin) return deny();
  const p = await c.env.DB.prepare('SELECT receipt FROM challenge_payments WHERE id=?').bind(c.p.id).first();
  if (!p) return err('not_found', 404);
  return json({ receipt: p.receipt ? 'data:image/jpeg;base64,' + p.receipt : '' });
});
on('POST', '/admin/payments/:id', async (c) => {
  if (!c.isOwner) return deny();
  const db = c.env.DB;
  const p = await db.prepare('SELECT * FROM challenge_payments WHERE id=?').bind(c.p.id).first();
  if (!p) return err('not_found', 404);
  const ch = await db.prepare('SELECT title, group_chat, group_url FROM challenges WHERE id=?').bind(p.challenge_id).first();
  const a = c.body.action;
  if (a === 'ok' || a === 'no') {
    await db.prepare('UPDATE challenge_payments SET status=?, decided_at=? WHERE id=?').bind(a, now(), p.id).run();
    if (a === 'ok') {
      await db.prepare("UPDATE challenge_members SET access='pay', access_at=? WHERE challenge_id=? AND user_id=? AND (IFNULL(access,'')='' OR access LIKE 'rv:%')").bind(now(), p.challenge_id, p.user_id).run();
      if (ch.group_chat) await tg(c.env, 'approveChatJoinRequest', { chat_id: ch.group_chat, user_id: p.user_id }).catch(() => null);
    }
    await tg(c.env, 'sendMessage', a === 'ok' ? { chat_id: p.user_id, ...accessOkMsg(c.url.origin, ch, "to'lovingiz tasdiqlandi") } : { chat_id: p.user_id, text: `«${ch.title}»: to'lovingiz tasdiqlanmadi. Savol bo'lsa adminga yozing.` }).catch(() => null);
  } else if (a === 'refund') {
    await db.prepare('UPDATE challenge_payments SET refunded_at=? WHERE id=?').bind(now(), p.id).run();
  } else return err('action');
  return json({ ok: true });
});
on('POST', '/challenges/:id/grant', async (c) => {
  if (!c.isOwner) return deny();
  const r = await decideAccess(c.env, c.url.origin, c.p.id, int(c.body.user_id), c.body.on !== false);
  return r.ok ? json({ ok: true }) : err('not_found', 404);
});
// Dalil kartasi: rasmni saqlab, Telegram'da istalgan chat/guruhga ulashish uchun tayyor xabar qilamiz
on('POST', '/challenges/:id/card', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const day = DAY_RE.test(c.body.day || '') ? c.body.day : c.today;
  const e = await db.prepare('SELECT e.id, e.shared_at, ch.title FROM challenge_entries e JOIN challenges ch ON ch.id=e.challenge_id WHERE e.challenge_id=? AND e.user_id=? AND e.day=?').bind(c.p.id, uid, day).first();
  if (!e) return err('no_entry', 409);
  const chx = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(uid, c.p.id).first();
  if (chx && !(await needAccess(c, chx))) return err('no_access', 409);
  if (chx && (await chMine(db, chx, uid, c.today)).eligible.stopped) return err('stopped', 409);
  const m = String(c.body.image || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[1].length > 1_400_000) return err('image');
  const key = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await db.batch([
    db.prepare('DELETE FROM share_images WHERE user_id=? AND key NOT IN (SELECT key FROM share_images WHERE user_id=? ORDER BY created_at DESC LIMIT 4)').bind(uid, uid),
    db.prepare('INSERT INTO share_images (key,user_id,data,created_at) VALUES (?,?,?,?)').bind(key, uid, m[1], now()),
  ]);
  const url = `${c.url.origin}/api/share/${key}.jpg`;
  const caption = `🏁 ${e.title} · ${str(c.body.caption, 200)}\n@${botUsername(c.env)}`;
  if (c.body.via === 'dm') {
    const bin = Uint8Array.from(atob(m[1]), (ch) => ch.charCodeAt(0));
    const j = await tgPhoto(c.env, uid, new Blob([bin], { type: 'image/jpeg' }), caption);
    if (!j.ok) return json({ error: 'start_bot', bot: botUsername(c.env) }, 409);
    await db.prepare("UPDATE challenge_entries SET shared_at=COALESCE(shared_at, ?), shared_via=COALESCE(shared_via, 'dm') WHERE id=?").bind(now(), e.id).run();
    return json({ ok: true, via: 'dm' });
  }
  const j = await tg(c.env, 'savePreparedInlineMessage', {
    user_id: uid, allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true, allow_bot_chats: false,
    result: { type: 'photo', id: key.slice(0, 32), photo_url: url, thumbnail_url: url, caption },
  });
  if (!j.ok) return json({ error: 'prepare', detail: j.description || '' }, 502);
  return json({ ok: true, prepared_id: j.result.id, url });
});
on('POST', '/challenges/:id/shared', async (c) => {
  const day = DAY_RE.test(c.body.day || '') ? c.body.day : c.today;
  await c.env.DB.prepare("UPDATE challenge_entries SET shared_at=COALESCE(shared_at, ?), shared_via='share' WHERE challenge_id=? AND user_id=? AND day=?").bind(now(), c.p.id, c.user.id, day).run();
  return json({ ok: true });
});
// Admin: barcha ishtirokchilar — kitob, kunlik betlar, jami, bajarilgan va qoldirilgan kunlar, talabgorlik
on('GET', '/challenges/:id/admin', async (c) => {
  if (!c.isAdmin) return deny();
  const db = c.env.DB;
  const ch = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(c.user.id, c.p.id).first();
  if (!ch) return err('not_found', 404);
  const [mem, ent, exc] = await db.batch([
    db.prepare(`SELECT m.user_id, m.joined_at, m.access, u.name, u.username, u.photo_url, u.consent, b.title, b.author, b.total_pages, b.cur_page,
      (SELECT COUNT(*) FROM channel_joins j WHERE j.inviter=m.user_id AND j.left_at IS NULL) AS invites,
      (SELECT COUNT(*) FROM challenge_refs r JOIN challenge_members m2 ON m2.challenge_id=r.challenge_id AND m2.user_id=r.user_id WHERE r.challenge_id=m.challenge_id AND r.inviter=m.user_id AND IFNULL(m2.access,'')<>'' AND m2.access NOT LIKE 'rv:%') AS refs
      FROM challenge_members m JOIN users u ON u.id=m.user_id LEFT JOIN books b ON b.id=m.book_id WHERE m.challenge_id=?`).bind(ch.id),
    db.prepare('SELECT id, user_id, day, from_page, to_page, quotes, summary, status, ok_at, shared_at, shared_via FROM challenge_entries WHERE challenge_id=? ORDER BY day').bind(ch.id),
    db.prepare('SELECT id, user_id, day, reason, status FROM challenge_excuses WHERE challenge_id=? ORDER BY day').bind(ch.id),
  ]);
  const rows = mem.results.map((m) => {
    const es = ent.results.filter((x) => x.user_id === m.user_id).map((x) => entryState(x, ch));
    const xs = exc.results.filter((x) => x.user_id === m.user_id);
    const el = eligibility(ch, es, c.today, xs, m.access);
    return {
      access: ch.gated ? (m.access || '') : 'open', invites: m.invites, refs: m.refs,
      excuses: xs, excused: el.excused, stopped: el.stopped,
      user: { id: m.user_id, name: m.name, username: m.username, photo: m.photo_url }, consent: !!m.consent,
      book: m.title ? { title: m.title, author: m.author, total_pages: m.total_pages, cur_page: m.cur_page } : null,
      pages: es.reduce((a, x) => a + x.pages, 0), days_ok: el.days, missed: el.missed, eligible: el.ok,
      entries: es.map((x) => ({ day: x.day, from_page: x.from_page, to_page: x.to_page, pages: x.pages, ok: x.ok, on_time: x.on_time, shared: x.shared, shared_on_time: x.shared_on_time, quotes: x.quotes, summary: x.summary })),
    };
  }).sort((a, b) => (b.eligible - a.eligible) || (a.stopped - b.stopped) || (b.pages - a.pages));
  const pays = (await db.prepare('SELECT p.id, p.user_id, p.method, p.status, p.refunded_at, p.receipt IS NOT NULL AS has_receipt, u.name FROM challenge_payments p JOIN users u ON u.id=p.user_id WHERE p.challenge_id=? ORDER BY p.created_at').bind(ch.id).all()).results;
  const pendingEx = exc.results.filter((x) => x.status === 'new').map((x) => ({ ...x, name: (mem.results.find((m) => m.user_id === x.user_id) || {}).name || '' }));
  return json({ challenge: chOut(ch), today: c.today, rows, eligible: rows.filter((r) => r.eligible).length, excuses: pendingEx, payments: pays.map((p) => ({ ...p, has_receipt: !!p.has_receipt, refund_due: p.status === 'ok' && !p.refunded_at && !!(rows.find((r) => r.user.id === p.user_id) || {}).eligible && c.today > ch.end_day })),
    gated: !!ch.gated, invite_goal: ch.invite_goal || 10, ref_goal: ch.ref_goal || 2, pay_amount: ch.pay_amount ?? 25000, has_card: !!ch.pay_card, pay_card_tail: ch.pay_card ? String(ch.pay_card).replace(/\s/g, '').slice(-4) : '', group_bound: !!ch.group_chat, stats_on: !!ch.stats_on, stats_preview: await groupStatsText(db, ch, addDays(c.today, -1) < ch.start ? ch.start : addDays(c.today, -1)) });
});
// Muhim sabab: ishtirokchi kun uchun sabab yozadi (bugun yoki oxirgi 3 kun), admin tasdiqlaydi
on('POST', '/challenges/:id/excuse', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const ch = await db.prepare(CH_SELECT + ' WHERE c.id=?2').bind(uid, c.p.id).first();
  if (!ch || (ch.hidden && !c.isAdmin)) return err('not_found', 404);
  if (!ch.joined) return err('not_joined', 409);
  if (!(await needAccess(c, ch))) return err('no_access', 409);
  const day = DAY_RE.test(c.body.day || '') ? c.body.day : c.today;
  if (day > c.today || day < addDays(c.today, -3) || day < ch.start || day > ch.end_day) return err('bad_day');
  const reason = str(c.body.reason, 500);
  if (reason.length < 3) return err('reason');
  const old = await db.prepare('SELECT status FROM challenge_excuses WHERE challenge_id=? AND user_id=? AND day=?').bind(ch.id, uid, day).first();
  if (old && old.status !== 'new') return err('decided', 409);
  await db.prepare('INSERT INTO challenge_excuses (challenge_id,user_id,day,reason,status,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(challenge_id,user_id,day) DO UPDATE SET reason=excluded.reason')
    .bind(ch.id, uid, day, reason, 'new', now()).run();
  // Adminga bot orqali xabar
  const u = await db.prepare('SELECT name, username FROM users WHERE id=?').bind(uid).first();
  await notifyAdmins(c.env, 'excuses', {
    parse_mode: 'HTML',
    text: `🟡 <b>Muhim sabab</b> · ${escHtml(ch.title)}\n${escHtml(u.name)}${u.username ? ' (@' + escHtml(u.username) + ')' : ''} · ${day}\n\n${escHtml(reason)}\n\nIlovada chellenj sahifasidan tasdiqlang yoki rad eting.`,
  }).catch(() => null);
  return json({ ok: true });
});
on('POST', '/admin/excuses/:id', async (c) => {
  if (!can(c, 'excuses')) return deny();
  const st = c.body.action === 'ok' ? 'ok' : c.body.action === 'no' ? 'no' : null;
  if (!st) return err('action');
  const x = await c.env.DB.prepare('SELECT * FROM challenge_excuses WHERE id=?').bind(c.p.id).first();
  if (!x) return err('not_found', 404);
  await c.env.DB.prepare('UPDATE challenge_excuses SET status=?, decided_at=? WHERE id=?').bind(st, now(), x.id).run();
  const ch = await c.env.DB.prepare('SELECT title FROM challenges WHERE id=?').bind(x.challenge_id).first();
  await tg(c.env, 'sendMessage', { chat_id: x.user_id, text: st === 'ok' ? `✅ «${ch ? ch.title : ''}»: ${x.day} kuni uchun sababingiz qabul qilindi.` : `«${ch ? ch.title : ''}»: ${x.day} kuni uchun sababingiz qabul qilinmadi.` }).catch(() => null);
  return json({ ok: true });
});
on('PATCH', '/challenges/:id/stats', async (c) => {
  if (!can(c, 'challenges')) return deny();
  await c.env.DB.prepare('UPDATE challenges SET stats_on=? WHERE id=?').bind(c.body.on ? 1 : 0, c.p.id).run();
  return json({ ok: true });
});
// Guruh uchun kunlik statistika matni
export async function groupStatsText(db, ch, day) {
  const [mem, ent, exc] = await db.batch([
    db.prepare('SELECT m.user_id, m.access, u.name, b.title, b.total_pages, b.cur_page FROM challenge_members m JOIN users u ON u.id=m.user_id LEFT JOIN books b ON b.id=m.book_id WHERE m.challenge_id=?').bind(ch.id),
    db.prepare('SELECT user_id, day, from_page, to_page, ok_at, shared_at FROM challenge_entries WHERE challenge_id=? AND day<=?').bind(ch.id, day),
    db.prepare('SELECT user_id, day, status FROM challenge_excuses WHERE challenge_id=? AND day<=?').bind(ch.id, day),
  ]);
  const n = KUN(ch, day), done = [], ex = [], miss = [], stop = [];
  let total = 0;
  const after = addDays(day, 1);
  for (const m of mem.results) {
    const es = ent.results.filter((x) => x.user_id === m.user_id).map((x) => entryState(x, ch));
    const xs = exc.results.filter((x) => x.user_id === m.user_id);
    const el = eligibility(ch, es, after, xs, m.access);
    const e = es.find((x) => x.day === day);
    const bookTxt = m.title ? ` · «${escHtml(m.title)}»${m.total_pages ? ` ${m.cur_page || 0}/${m.total_pages}` : ''}` : '';
    if (e) total += e.pages;
    const line = `${escHtml(m.name)}${e ? ` — ${e.pages} bet (${e.from_page}–${e.to_page})` : ''}${bookTxt}`;
    if (el.stopped && !(e && e.on_time && e.shared_on_time)) stop.push(line);
    else if (e && e.on_time && e.shared_on_time) done.push([e.pages, line]);
    else if (xs.some((x) => x.day === day && x.status === 'ok')) ex.push(line);
    else miss.push(line + (e && !e.on_time ? ' · kechikdi' : e && !e.shared_on_time ? ' · karta ulashilmagan' : ''));
  }
  done.sort((a, b) => b[0] - a[0]);
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const L = [`📊 <b>${escHtml(ch.title)}</b> · ${n}/${ch.days}-kun natijalari (${+day.slice(8)}-${MON[+day.slice(5, 7) - 1]})`, ''];
  L.push(`✅ Bajardi (${done.length}):`); done.forEach(([, l], i) => L.push(`${['🥇', '🥈', '🥉'][i] || '•'} ${l}`));
  if (ex.length) { L.push('', `🟡 Muhim sabab bilan (${ex.length}):`); ex.forEach((l) => L.push('• ' + l)); }
  if (miss.length) { L.push('', `❌ Bajarmadi (${miss.length}):`); miss.forEach((l) => L.push('• ' + l)); }
  if (stop.length) { L.push('', `⛔ Chellenj to'xtatildi (${stop.length}):`); stop.forEach((l) => L.push('• ' + l)); }
  L.push('', `📚 Shu kuni jami: ${total} bet · ishtirokchilar: ${mem.results.length}`);
  if (day < ch.end_day) L.push('Ertaga ham kamida ' + ch.pages + ' bet va 23:59 gacha dalil kartasi! 💪');
  return L.join('\n').slice(0, 4000);
}
on('POST', '/challenges/:id/announce', async (c) => {
  if (!c.isOwner) return deny();
  const ch = await c.env.DB.prepare(`SELECT *, date(start, '+'||(days-1)||' days') AS end_day FROM challenges WHERE id=?`).bind(c.p.id).first();
  if (!ch) return err('not_found', 404);
  const lines = [`📚 <b>Yangi o'qish chellenji: ${escHtml(ch.title)}</b>`];
  if (ch.book) lines.push(`Kitob: ${escHtml(ch.book)}`);
  lines.push(`Muddat: ${ch.days} kun, kuniga ${ch.pages} bet`, `Sana: ${ch.start} — ${ch.end_day}`);
  if (ch.prize) lines.push(`🎁 Sovg'a: ${escHtml(ch.prize)}` + ((ch.winners ?? 3) ? ` (${ch.winners ?? 3} g'olibga)` : ''));
  if (ch.descr) lines.push('', escHtml(ch.descr));
  lines.push('', `Shart: har kim o'zi tanlagan kitobni o'qiydi, har kuni kamida ${ch.pages} bet. Ilovada qaysi betdan qaysi betgacha o'qiganingizni, iqtibos va xulosangizni yozib, 23:59 gacha dalil kartasini ishtirokchilar guruhiga ulashasiz. Har kuni bajarganlar orasidan eng ko'p bet o'qigan ${ch.winners ?? 3} kishi 1-, 2-, 3-o'rinlarni oladi va sovg'a kitoblardan o'zi yoqtirganini tanlaydi.`);
  lines.push('', "Qo'shilish uchun ilovani oching 👇");
  const j = await tg(c.env, 'sendMessage', {
    chat_id: channelId(c.env), text: withAppLink(lines.join('\n'), botUsername(c.env), 4096), parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  });
  if (!j.ok) return json({ error: 'telegram', detail: j.description || '' }, 502);
  return json({ ok: true });
});

// Mavzu bo'yicha qidiruv: boshqalarning ochiq yozuvlari (o'zinikini ilova o'zi qidiradi)
on('GET', '/notes/search', async (c) => {
  const words = str(c.url.searchParams.get('q'), 80).toLowerCase().replace(/[#%_]/g, ' ').split(/\s+/).filter((w) => w.length > 1).slice(0, 5);
  if (!words.length) return json({ notes: [] });
  const field = `lower(n.text || ' ' || IFNULL(n.author,'') || ' ' || IFNULL(b.title,'') || ' ' || IFNULL(b.author,'') || ' ' || IFNULL(v.title,'') || ' ' || IFNULL(v.author,'') || ' ' || IFNULL((SELECT group_concat(t.tag, ' ') FROM note_tags t WHERE t.note_id=n.id),''))`;
  const r = await c.env.DB.prepare(NOTE_SELECT + ` WHERE n.public=1 AND n.user_id<>?1 AND n.text<>'' AND ${words.map((_, i) => `${field} LIKE ?${i + 2}`).join(' AND ')} ORDER BY n.id DESC LIMIT 40`)
    .bind(c.user.id, ...words.map((w) => '%' + w + '%')).all();
  return json({ notes: r.results.map(noteOut) });
});

// --- Teglar ---
on('GET', '/tags', async (c) => {
  const db = c.env.DB;
  const [mine, pop] = await db.batch([
    db.prepare('SELECT tag, COUNT(*) AS k FROM note_tags WHERE user_id=? GROUP BY tag ORDER BY k DESC, tag LIMIT 60').bind(c.user.id),
    db.prepare(`SELECT t.tag, COUNT(*) AS k FROM note_tags t JOIN notes n ON n.id=t.note_id WHERE n.public=1
      GROUP BY t.tag ORDER BY k DESC, t.tag LIMIT 20`),
  ]);
  return json({ mine: mine.results, popular: pop.results });
});
on('GET', '/tag', async (c) => {
  const tag = normTags(c.url.searchParams.get('t'))[0];
  if (!tag) return err('tag');
  const db = c.env.DB;
  const [mine, others] = await db.batch([
    db.prepare(NOTE_SELECT + ' WHERE n.user_id=?1 AND n.id IN (SELECT note_id FROM note_tags WHERE tag=?2) ORDER BY n.id DESC LIMIT 100').bind(c.user.id, tag),
    db.prepare(NOTE_SELECT + ' WHERE n.public=1 AND n.user_id<>?1 AND n.id IN (SELECT note_id FROM note_tags WHERE tag=?2) ORDER BY n.id DESC LIMIT 50').bind(c.user.id, tag),
  ]);
  return json({ tag, mine: mine.results.map(noteOut), others: others.results.map(noteOut) });
});

// --- O'qish hamrohi ---
async function buddyRow(db, uid) {
  return db.prepare('SELECT * FROM buddies WHERE (a=?1 OR b=?1) AND status=\'active\'').bind(uid).first();
}
const otherOf = (row, uid) => (row.a === uid ? row.b : row.a);
on('GET', '/buddy', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const act = await buddyRow(db, uid);
  const [inc, out] = await db.batch([
    db.prepare("SELECT u.id,u.name,u.photo_url FROM buddies x JOIN users u ON u.id=x.a WHERE x.b=? AND x.status='pending'").bind(uid),
    db.prepare("SELECT u.id,u.name,u.photo_url FROM buddies x JOIN users u ON u.id=x.b WHERE x.a=? AND x.status='pending'").bind(uid),
  ]);
  let active = null;
  if (act) {
    const bid = otherOf(act, uid);
    const from = addDays(c.today, -60);
    const [bu, rr] = await db.batch([
      db.prepare('SELECT id,name,photo_url FROM users WHERE id=?').bind(bid),
      db.prepare('SELECT user_id,day,pages FROM reads WHERE user_id IN (?1,?2) AND day>=?3 AND pages>0').bind(uid, bid, from),
    ]);
    const mk = (id) => {
      const rows = rr.results.filter((r) => r.user_id === id);
      const map = new Map(rows.map((r) => [r.day, r.pages]));
      const last7 = [];
      for (let i = 6; i >= 0; i--) last7.push(map.get(addDays(c.today, -i)) || 0);
      return { streak: streaks(new Set(map.keys()), c.today).cur, today: map.get(c.today) || 0, last7 };
    };
    active = { user: bu.results[0], them: mk(bid), me: mk(uid), since: act.created_at, nudged_today: c.user.last_nudge_day === c.today };
  }
  return json({ active, incoming: inc.results, outgoing: out.results });
});
on('POST', '/users/:id/buddy', async (c) => {
  const db = c.env.DB, uid = c.user.id, id = c.p.id;
  if (id === uid) return err('self');
  const other = await db.prepare('SELECT id,name,lang FROM users WHERE id=?').bind(id).first();
  if (!other) return err('not_found', 404);
  if (await buddyRow(db, uid)) return err('have_buddy', 409);
  if (await buddyRow(db, id)) return err('they_have_buddy', 409);
  const back = await db.prepare("SELECT 1 AS x FROM buddies WHERE a=? AND b=? AND status='pending'").bind(id, uid).first();
  if (back) {
    await db.batch([
      db.prepare("UPDATE buddies SET status='active', created_at=? WHERE a=? AND b=?").bind(now(), id, uid),
      db.prepare("DELETE FROM buddies WHERE status='pending' AND (a IN (?1,?2) OR b IN (?1,?2))").bind(uid, id),
    ]);
    return json({ status: 'active' });
  }
  await db.prepare("INSERT OR IGNORE INTO buddies (a,b,status,created_at) VALUES (?,?,'pending',?)").bind(uid, id, now()).run();
  const en = other.lang === 'en';
  await tg(c.env, 'sendMessage', {
    chat_id: id,
    text: en ? `🤝 ${c.user.name} invites you to be reading buddies: you will see each other's daily reading. Open the app to accept.`
      : `🤝 ${c.user.name} sizni o'qish hamrohi bo'lishga taklif qildi: bir-biringizning kunlik o'qishingizni ko'rib turasiz. Qabul qilish uchun ilovani oching.`,
    reply_markup: { inline_keyboard: [[{ text: en ? '📚 Open the app' : '📚 Ilovani ochish', web_app: { url: c.url.origin + '/' } }]] },
  });
  return json({ status: 'pending' });
});
on('POST', '/buddy/:id/accept', async (c) => {
  const db = c.env.DB, uid = c.user.id, id = c.p.id;
  const row = await db.prepare("SELECT 1 AS x FROM buddies WHERE a=? AND b=? AND status='pending'").bind(id, uid).first();
  if (!row) return err('not_found', 404);
  if (await buddyRow(db, uid)) return err('have_buddy', 409);
  if (await buddyRow(db, id)) return err('they_have_buddy', 409);
  await db.batch([
    db.prepare("UPDATE buddies SET status='active', created_at=? WHERE a=? AND b=?").bind(now(), id, uid),
    db.prepare("DELETE FROM buddies WHERE status='pending' AND (a IN (?1,?2) OR b IN (?1,?2))").bind(uid, id),
  ]);
  return json({ ok: true });
});
// Taklifni rad etish, o'z taklifini bekor qilish yoki hamrohlikni tugatish
on('POST', '/buddy/:id/remove', async (c) => {
  await c.env.DB.prepare('DELETE FROM buddies WHERE (a=?1 AND b=?2) OR (a=?2 AND b=?1)').bind(c.user.id, c.p.id).run();
  return json({ ok: true });
});
on('POST', '/buddy/nudge', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  const act = await buddyRow(db, uid);
  if (!act) return err('no_buddy', 404);
  if (c.user.last_nudge_day === c.today) return err('already_nudged', 409);
  const bid = otherOf(act, uid);
  const b = await db.prepare('SELECT lang FROM users WHERE id=?').bind(bid).first();
  const en = b && b.lang === 'en';
  const j = await tg(c.env, 'sendMessage', {
    chat_id: bid,
    text: en ? `👋 Your reading buddy ${c.user.name} is cheering you on: have you read today?` : `👋 O'qish hamrohingiz ${c.user.name} sizni eslatyapti: bugun o'qidingizmi?`,
    reply_markup: { inline_keyboard: [[{ text: en ? '📖 Log my pages' : '📖 Betlarimni belgilash', web_app: { url: c.url.origin + '/' } }]] },
  });
  await db.prepare('UPDATE users SET last_nudge_day=? WHERE id=?').bind(c.today, uid).run();
  return json({ ok: true, delivered: !!j.ok });
});

// --- Ovozli xulosalar (fayl Telegram'da saqlanadi, bazada faqat file_id) ---
const splitVoice = (v) => { const i = v.indexOf(':'); return [v.slice(0, i), v.slice(i + 1)]; };
async function voiceTarget(db, uid, b) {
  if (b.book_id) {
    if (!(await db.prepare('SELECT id FROM books WHERE id=? AND user_id=?').bind(int(b.book_id), uid).first())) return null;
    return { book_id: int(b.book_id), video_id: null, ts: null };
  }
  if (b.video_id) {
    if (!(await db.prepare('SELECT id FROM videos WHERE id=? AND user_id=?').bind(int(b.video_id), uid).first())) return null;
    return { book_id: null, video_id: int(b.video_id), ts: Math.max(0, int(b.ts) || 0) };
  }
  return null;
}
async function insertVoiceNote(c, tgt, voice, sec) {
  const b = c.body, text = str(b.text, 1000);
  const r = await c.env.DB.prepare('INSERT INTO notes (user_id,kind,text,book_id,video_id,page,ts,public,voice_file,voice_sec,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .bind(c.user.id, 's', text, tgt.book_id, tgt.video_id, str(b.page, 20), tgt.ts, b.public ? 1 : 0, voice, sec, now()).run();
  const id = r.meta.last_row_id;
  const tags = normTags(b.tags, text);
  if (tags.length) await setTags(c.env.DB, id, c.user.id, tags);
  return id;
}
const MAX_VOICE_SEC = 120;
on('POST', '/voice', async (c) => {
  const tgt = await voiceTarget(c.env.DB, c.user.id, c.body);
  if (!tgt) return err('target');
  const m = String(c.body.audio || '').match(/^data:audio\/(webm|ogg|mp4|mpeg|aac|x-m4a)(?:;[^,]*)?;base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 3_000_000) return err('audio');
  const sec = Math.min(MAX_VOICE_SEC, Math.max(1, int(c.body.sec) || 1));
  const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
  const isOgg = m[1] === 'ogg';
  const ext = { webm: 'webm', ogg: 'ogg', mp4: 'm4a', mpeg: 'mp3', aac: 'aac', 'x-m4a': 'm4a' }[m[1]];
  const blob = new Blob([bin], { type: 'audio/' + m[1] });
  // Ovoz foydalanuvchining bot bilan chatiga ham boradi: shu orqali Telegram'da saqlanadi
  const j = isOgg
    ? await tgFile(c.env, 'sendVoice', 'voice', c.user.id, blob, 'xulosa.ogg', { duration: String(sec), caption: '🎙 Ovozli xulosa' })
    : await tgFile(c.env, 'sendDocument', 'document', c.user.id, blob, 'xulosa.' + ext, { caption: '🎙 Ovozli xulosa' });
  if (!j.ok) return json({ error: 'start_bot', bot: botUsername(c.env) }, 409);
  const fid = isOgg ? j.result.voice && j.result.voice.file_id : (j.result.document || j.result.audio || j.result.voice || {}).file_id;
  if (!fid) return err('telegram', 502);
  const type = isOgg ? 'voice' : j.result.document ? 'doc' : 'voice';
  const id = await insertVoiceNote(c, tgt, type + ':' + fid, sec);
  return json({ id });
});
// Botga yuborilgan ovozli xabarni kitob yoki videoga biriktirish
on('POST', '/voice/attach', async (c) => {
  const db = c.env.DB;
  const pv = await db.prepare('SELECT * FROM pending_voice WHERE user_id=?').bind(c.user.id).first();
  if (!pv) return err('no_pending', 404);
  const tgt = await voiceTarget(db, c.user.id, c.body);
  if (!tgt) return err('target');
  const id = await insertVoiceNote(c, tgt, pv.file_id, pv.sec);
  await db.prepare('DELETE FROM pending_voice WHERE user_id=?').bind(c.user.id).run();
  return json({ id });
});
on('POST', '/voice/discard', async (c) => {
  await c.env.DB.prepare('DELETE FROM pending_voice WHERE user_id=?').bind(c.user.id).run();
  return json({ ok: true });
});
on('GET', '/voice/:id', async (c) => {
  const n = await loadNote(c.env, c.user.id, c.p.id);
  if (!canSee(n, c.user.id) || !n.voice_file) return err('not_found', 404);
  const f = await tgDownload(c.env, splitVoice(n.voice_file)[1]);
  if (!f) return err('telegram', 502);
  const ext = (f.path.split('.').pop() || '').toLowerCase();
  const type = { oga: 'audio/ogg', ogg: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac' }[ext] || 'application/octet-stream';
  return new Response(f.body, { headers: { 'content-type': type, 'cache-control': 'private, max-age=3600' } });
});

// --- Yillik "Ilm yo'lim" hisoboti ---
on('GET', '/report', async (c) => {
  const db = c.env.DB, uid = c.user.id;
  let year = int(c.url.searchParams.get('year')) || int(c.today.slice(0, 4));
  if (year < 2024 || year > 2100) year = int(c.today.slice(0, 4));
  const y0 = `${year}-01-01`, y1 = `${year}-12-31`;
  const t0 = Date.parse(y0 + 'T00:00:00Z') / 1000 - 5 * 3600, t1 = Date.parse(`${year + 1}-01-01T00:00:00Z`) / 1000 - 5 * 3600;
  const [rd, bk, nk, tg_, hv, tq] = await db.batch([
    db.prepare('SELECT day, pages FROM reads WHERE user_id=? AND day>=? AND day<=? AND pages>0').bind(uid, y0, y1),
    db.prepare("SELECT title, author FROM books WHERE user_id=? AND status='done' AND done_at>=? AND done_at<? ORDER BY done_at").bind(uid, t0, t1),
    db.prepare(`SELECT kind, COUNT(*) AS k, SUM(voice_file IS NOT NULL) AS v, COUNT(DISTINCT video_id) AS vids
      FROM notes WHERE user_id=? AND created_at>=? AND created_at<? GROUP BY kind`).bind(uid, t0, t1),
    db.prepare(`SELECT t.tag, COUNT(*) AS k FROM note_tags t JOIN notes n ON n.id=t.note_id
      WHERE t.user_id=? AND n.created_at>=? AND n.created_at<? GROUP BY t.tag ORDER BY k DESC LIMIT 5`).bind(uid, t0, t1),
    db.prepare(`SELECT COUNT(*) AS k FROM hearts h JOIN notes n ON n.id=h.note_id
      WHERE n.user_id=? AND n.created_at>=? AND n.created_at<?`).bind(uid, t0, t1),
    db.prepare(`SELECT n.text, b.title AS book_title, v.title AS video_title, (SELECT COUNT(*) FROM hearts h WHERE h.note_id=n.id) AS hk
      FROM notes n LEFT JOIN books b ON b.id=n.book_id LEFT JOIN videos v ON v.id=n.video_id
      WHERE n.user_id=? AND n.kind='q' AND n.text<>'' AND n.created_at>=? AND n.created_at<? ORDER BY hk DESC, n.id DESC LIMIT 1`).bind(uid, t0, t1),
  ]);
  const days = new Set(rd.results.map((r) => r.day));
  const kinds = { q: 0, s: 0, n: 0 };
  let voice = 0;
  for (const r of nk.results) { kinds[r.kind] = r.k; voice += r.v || 0; }
  const vids = await db.prepare('SELECT COUNT(DISTINCT video_id) AS k FROM notes WHERE user_id=? AND video_id IS NOT NULL AND created_at>=? AND created_at<?').bind(uid, t0, t1).first();
  const q = tq.results[0];
  return json({
    year, name: c.user.name,
    pages: rd.results.reduce((a, r) => a + r.pages, 0), days_read: days.size, best_streak: streaks(days, y1).best,
    books: bk.results, notes: kinds, voice, videos: vids.k, tags: tg_.results, hearts: hv.results[0].k,
    top_quote: q ? { text: q.text, source: q.book_title || q.video_title || '' } : null,
  });
});

// --- Story'ga ulashish: rasm vaqtincha saqlanadi va ochiq havola beriladi ---
on('POST', '/share', async (c) => {
  const m = String(c.body.image || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[1].length > 1_400_000) return err('image');
  const key = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const db = c.env.DB;
  await db.batch([
    db.prepare('DELETE FROM share_images WHERE user_id=? AND key NOT IN (SELECT key FROM share_images WHERE user_id=? ORDER BY created_at DESC LIMIT 2)').bind(c.user.id, c.user.id),
    db.prepare('INSERT INTO share_images (key,user_id,data,created_at) VALUES (?,?,?,?)').bind(key, c.user.id, m[1], now()),
  ]);
  return json({ url: `${c.url.origin}/api/share/${key}.jpg` });
});
async function shareImage(env, key) {
  const r = await env.DB.prepare('SELECT data FROM share_images WHERE key=? AND created_at>?').bind(key, now() - 2 * 86400).first();
  if (!r) return new Response('not found', { status: 404 });
  const bin = Uint8Array.from(atob(r.data), (ch) => ch.charCodeAt(0));
  return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
}

// --- Kunlik eslatma va takrorlash (Cloudflare cron har 5 daqiqada chaqiradi) ---
const CRON_BATCH = 25;
// Navbatdagi postlarga admin so'ragan tuzatishlar (2026-12-27): kanal postlarida qo'shilish shartlari va pul haqida gap yo'q.
// Faqat hali qoralama turgan postlarga tegadi va bir marta ishlaydi (eski matn qolgan bo'lsagina).
const POST_FIXES = [
  { day: '2026-12-28', when: '%depozit%', text: "🏁 2-yanvardan 20 kunlik kitob chellenji!\n\nQanday o'tadi:\n• o'zingiz tanlagan kitobni o'qiysiz (xohlasangiz, tugatib yangisini boshlaysiz)\n• har kuni kamida 10 bet\n• ilovada qaysi betdan qaysi betgacha o'qiganingizni, iqtibos va xulosangizni yozasiz\n\n📅 2-yanvar – 21-yanvar · qo'shilish 1-yanvar 23:59 gacha\n🎁 Kitob sovg'alari (ertaga ko'rsatamiz)\n\nBatafsil ma'lumot ilovadagi «Chellenj» bo'limida.\n👇 @ilmm_yolidabot" },
  { day: '2027-01-01', when: '%3 ta shartdan%', text: "⏳ Ertaga boshlanadi!\n\n20 kun · kuniga 10+ bet · kitob sovg'alari 🎁\n\nQo'shilish bugun soat 23:59 da yopiladi. Ilovaga kiring, «Chellenj» bo'limida «Qo'shilish»ni bosing va kitobingizni tanlang.\n\n👇 @ilmm_yolidabot" },
  { day: '2026-12-31', when: '%', image: '/posts/08-yangiliklar-v2.jpg', onlyImage: '/posts/08-yangiliklar.jpg' },
];
const EXTRA_POSTS = [
  { day: '2026-12-27-2', image: '/posts/09-menyu.jpg', text: "✨ «Ilm yo'lida» ilovasi yangilandi!\n\nEndi hammasi o'z joyida:\n\n🏠 Asosiy: bugungi maqsadingiz, Lenta va Shaxsiy sahifam. Shaxsiy sahifamda ochiq yozuvlaringiz blog kabi tartib bilan turadi.\n👤 Profil va sozlamalar: yuqori burchakdagi rasmingizda.\n✍️ O'rganganlarim: iqtibos, xulosa va qaydlaringiz muallifi va manbasi bilan rangli kartalarda.\n🔎 Mavzu bo'yicha qidiruv: «sabr», «vaqt» yoki «oila» deb yozing, o'sha mavzudagi yozuvlar chiqadi.\n📚 Kitoblarim: javoningiz va qaysi betda qolganingiz.\n🎬 Videolarim: YouTube'dagi podkast va ma'ruzalarni ilova ichida ko'rib, daqiqasi bilan yozib olasiz.\n\n📖 2-yanvarda ilovada 20 kunlik kitob chellenji boshlanadi.\n\n👇 Pastdagi tugma orqali oching yoki @ilmm_yolidabot ga yozing." },
];
// Podkastdan kunlik postlar (kalit oxiri -9): har kuni 09:00 da, oldingi kuni 20:00 da botga tasdiqlash uchun keladi
const FREE_POST = "🎉 <b>Yangilik: «20 kunlik kitob chellenji»ga endi hamma bepul qo'shila oladi!</b>\n\n💡 Bizning maqsadimiz sovg'a ham, sizni shartlar bilan qiynash ham emas. Asosiy maqsad: ko'pchilik bir joyga yig'ilib, har kuni birga kitob o'qishi.\n\n📚 Ertaga, 2-yanvarda boshlaymiz: har kuni kamida 10 bet o'qiymiz, ilovada kundalik yozamiz va guruhda birga boramiz.\n\n🎁 Kitob sovg'alari uchun bellashmoqchi bo'lsangiz, 3 shartdan birini bajaring: kanalga 7 ta do'st taklif qilish, depozit yoki chellenjga 2 ta do'st taklif qilish. Sovg'a yo'li bugun 23:59 da yopiladi.\n\n⏳ Qo'shilish ham bugun 23:59 gacha.\n\n👉 <a href=\"https://t.me/ilmm_yolidabot?start=chellenj\">Ilm yo'lida botida qo'shilish</a>";
const EASY_POST = "🎉 <b>Yangilik: chellenjga qo'shilish shartlari osonlashdi!</b>\n\n🎁 Faqat 1-yanvargacha: kanalga 10 ta emas, atigi 7 ta do'stingizni taklif qilsangiz kifoya.\n\n📚 20 kunlik kitob chellenji 2-yanvarda boshlanadi. Kuniga 10 bet o'qib, 20 kunda bitta kitobni tugatamiz. Eng muntazam o'qiganlarga kitob sovg'alari bor.\n\n⏳ Qo'shilish 1-yanvar soat 23:59 da yopiladi.\n\n👉 <a href=\"https://t.me/ilmm_yolidabot?start=chellenj\">Ilm yo'lida botida qo'shilish</a>";
const PODCAST_POSTS = [{"day": "2026-12-27-9", "image": "/posts/pod-01.jpg", "text": "🎧 Podkastdan · 1/10\n\nDo'stlikni talab qilmang, avval o'zingiz do'st bo'ling\n\nSuhbatda bir fikr yangradi: yaxshi do'st topishdan ko'ra, o'sha do'stga munosib bo'lib qolish qiyinroq. Nafs «u senga qilmayapti-ku» deb vasvasa qiladi, holbuki biz ham unga shunday bo'layotgan bo'lishimiz mumkin.\n\nSuhbatdoshlardan biri institutda hech kimdan do'stlik talab qilmay, hammaga beminnat yaxshilik qilib yurganini aytdi. Uylanayotganda guruhga umumiy taklifnoma yozgan edi, to'yiga 80 kishi kelibdi.\n\n💬 «Do'stdan do'stlikni talab qilishdan ko'ra, do'stga do'stlik qilish orqali do'stlik quriladi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ 53:30 dan tinglang: https://youtu.be/YCWzIAeXyyo?t=3210\n\n📲 «Ilm yo'lida» ilovasi bilan fikrlaringizni bir joyda jamlang: https://t.me/ilmm_yolidabot?start=app\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": null, "preview_at": 1}, {"day": "2026-12-28-9", "image": "https://images.unsplash.com/photo-1761860433766-7d767c7eab38?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 2/10\n\n<b>Do'stlikning uch turi: maqsad, zavq va fazilat</b>\n\n🎯 Maqsadli do'stlik: birga ilm olish, tijorat yoki bir maqsadga yetish uchun. Maqsad tugasa, ko'pincha do'stlik ham tugaydi.\n🎉 Zavq uchun do'stlik: birga vaqt o'tkazish, ulfatchilik. Topish oson, samarasi ham shu zavq bilan cheklanadi.\n💎 Fazilat uchun do'stlik: yaxshi fazilati uchun do'st tutinish. Yoshga qaramaydi, tez bog'lanadi va deyarli uzilmaydi.\n\nSuhbatda aytilishicha, ko'pchilik ulfatchilikni do'stlik deb o'ylab qoladi.\n\n💬 «Fazilat tugamaydi, fazilatning samaralari ham tugamaydi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=807\">Videoni 13:27 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798430400, "preview_at": 1798383600}, {"day": "2026-12-29-9", "image": "https://images.unsplash.com/photo-1619872752567-dc3425d23241?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 3/10\n\n<b>Do'stingiz sizni kechagidan yaxshiroq qilyaptimi?</b>\n\nSuhbatda do'stlikni tekshirishning oddiy mezoni aytildi: bu odam meni kechagidan yaxshiroq qilyaptimi yoki yomonroqmi?\n\nU bilan ko'rishib qaytgach o'zingizga qarang: g'ayratingiz oshdimi, yaxshi ishga undov kuchaydimi? Yoki g'iybat, adovat, tushkunlik kuchaydimi? Chunki do'stdan yuqqan kayfiyat oilangizga ham, ishingizga ham o'tadi.\n\n💬 «Bu odam seni kechagidan ko'ra yaxshiroq qilyaptimi yo'qmi? O'sha asosiy mezon bo'la oladi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=2566\">Videoni 42:46 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798516800, "preview_at": 1798470000}, {"day": "2026-12-30-9", "image": "https://images.unsplash.com/photo-1576092762793-c0e9395ec4b9?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 4/10\n\n<b>Chin do'st yoqimli emas, foydali gapiradi</b>\n\nSuhbatda yaxshi do'st dori bilan qiyoslandi: dori achchiq, lekin foydali. Shakar yoqimli, lekin me'yoridan ortig'i zarar.\n\nBoshqalar ko'nglingizga qarab jim turganda, do'st kelib «sen bilasan-ku, bu senga yarashmaydi» deydi. Yoshingiz va lavozimingiz oshgan sari bunday nasihat qiladigan odam kamayadi, shuning uchun ham bunday do'stning qadri baland.\n\n💬 «Solih do'st sizni yomonlikdan qaytara oladi va yomon ko'rinsa ham, siz uchun xato bo'lgan narsani kelib aytadi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=2887\">Videoni 48:07 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798603200, "preview_at": 1798556400}, {"day": "2026-12-31-9", "image": "https://images.unsplash.com/photo-1526412039843-32a68b91c560?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 5/10\n\n<b>Do'st do'stga ko'zgu</b>\n\nSuhbatda ko'zguning xususiyatlari eslatildi. Ko'zgu sizni boricha ko'rsatadi: oshirmaydi ham, yashirmaydi ham. Eng muhimi, aybingizni faqat sizning o'zingizga ko'rsatadi. Siz ketgach, unga qaragan boshqa odam sizni ko'rmaydi.\n\nChin do'st ham shunday: kamchiligingizni boshqalarga emas, yolg'iz o'zingizga aytadi va siz bilan muhokama qiladi.\n\n💬 «Aybingizni boricha, oshirmasdan, yashirmasdan o'zingizga aytadi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=2974\">Videoni 49:34 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798689600, "preview_at": 1798642800}, {"day": "2027-01-01-9", "image": "https://images.unsplash.com/photo-1550948390-6eb7fa773072?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 6/10\n\n<b>Gul bog'dan izlanadi</b>\n\n«Yaxshi muhit izlayapman, topa olmayapman» degan savolga suhbatda shunday javob berildi: solih do'st izlayotgan odam uchun eng oson yo'l, solih ustoz topish. Uning atrofida yaxshi odamlar ko'p bo'ladi.\n\nYana bir gap: yaxshi davralar ham yaxshi do'st qidiradi. Ularga qo'shilish uchun o'zingiz ham munosib bo'lishingiz kerak. Gulni tog'dan yoki axlatxonadan emas, bog'dan izlaysiz.\n\n💬 «Gul bog'dan izlanadi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=2717\">Videoni 45:17 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798776000, "preview_at": 1798729200}, {"day": "2027-01-02-9", "image": "https://images.unsplash.com/photo-1548630435-998a2cbbff67?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 7/10\n\n<b>«Yo'q» deya olish ham do'stlik</b>\n\nSuhbatda aytilishicha, 12 yoshdan keyin bola do'stiga sir aytishni, ishonishni boshlaydi. Do'sti yomon ishga boshlaganda esa «yo'q desam, do'stligimiz buziladi» deb qo'rqadi.\n\nShuning uchun bolaga yoshligidan o'rgatish kerak: «yo'q» deyish yomon emas. Do'stingni yomon ishdan qaytarish ham yaxshi do'stlik. Bitta ota o'g'liga shunday degan ekan: «Urushmay yaxshi qilibsan, lekin ularga urushmanglar deb aytdingmi?»\n\n💬 «Nafaqat to'g'ri do'st tanla, balki to'g'rilikka chaqir, o'zing ham to'g'ri do'st bo'l.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=2045\">Videoni 34:05 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798862400, "preview_at": 1798815600}, {"day": "2027-01-03-9", "image": "https://images.unsplash.com/photo-1592890288564-76628a30a657?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 8/10\n\n<b>Obunalaringiz ham sizga ta'sir qiladi</b>\n\nSuhbatda virtual do'stlik haqida ham gapirildi. Tarmoq sizga birinchi navbatda do'stlaringiz va obunalaringiz ulashganini ko'rsatadi. Ular ko'tarayotgan mavzular, saviyasi va muhokamalari kayfiyatingizga, hatto qarorlaringizga ta'sir qiladi.\n\nSuhbatdoshlardan biri ruhiyatiga salbiy ta'sir qilgan bir necha obunani o'chirib tashlaganini, yangi do'stlik so'rovini esa profilini ko'rib, saralab qabul qilishini aytdi.\n\n💬 «Kim bilan do'st bo'layotganingizni qarang.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=3556\">Videoni 59:16 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1798948800, "preview_at": 1798902000}, {"day": "2027-01-04-9", "image": "https://images.unsplash.com/photo-1596633607590-7156877ef734?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 9/10\n\n<b>Yaxshi hislati ko'p bo'lsa, yetadi</b>\n\nSuhbatda Imom Shofi'iy haqidagi rivoyat keltirildi: shogirdi bilan bir masalada tortishib qoladi, shogird darsga kelmay qo'yadi. Keyin imomning o'zi uning eshigini taqillatib: «Bizni nechta masala birlashtirgan? Shuncha masalada hamfikr bo'la turib, bittasida kelishmasak, ajralamizmi?» deydi.\n\nSuhbatdagi xulosa: munosabat davom etishi uchun odamning yaxshi hislatlari yomonidan ko'proq bo'lsa yetadi. Shubha tug'ilganda esa birodaringiz uchun uzr qidiring.\n\n💬 «Hislatlari yarmidan ko'p bo'lsa, bo'ldi.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=5103\">Videoni 1:25:03 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1799035200, "preview_at": 1798988400}, {"day": "2027-01-05-9", "image": "https://images.unsplash.com/photo-1507537362848-9c7e70b7b5c1?w=1080&h=1350&fit=crop&fm=jpg&q=80", "text": "🎧 Podkastdan · 10/10\n\n<b>Kelishmovchilikda ochiq gaplashing</b>\n\nSuhbatda aytilishicha, do'stlik qanchalik mustahkam bo'lsa, orani buzishga urinish ham shunchalik kuchli bo'ladi. Shunday paytda orqadagi gumonlarga emas, ochiq muloqotga suyaning: tafsilotini do'stingizning o'zidan so'rang.\n\nMuso va Xizr alayhimassalom qissasidan olingan saboq: maqsadlar boshidan aniq bo'lsin, kelishmovchilikda bir-biringizga imkoniyat bering. Ajralishga to'g'ri kelsa ham, sababini tushuntiring, ko'ngilda yomon gumon qolmasin.\n\n💬 «Boshida maqsadlar aniq bo'lsin, kelishmovchilikda imkoniyat berilsin.»\n\n🎬 «Alohida mavzu» podkasti: «Do'stlik talab qilmang, avval haqiqiy do'st bo'ling!» Suhbatda: Ikrom Sharif va Jahongir Nasriddinov.\n▶️ <a href=\"https://youtu.be/YCWzIAeXyyo?t=5258\">Videoni 1:27:38 dan ko'rish</a>\n\n📲 <a href=\"https://t.me/ilmm_yolidabot?start=app\">«Ilm yo'lida» ilovasi</a> bilan fikrlaringizni bir joyda jamlang.\n\n#dostlik #podkast\n@ilmm_yolida", "post_at": 1799121600, "preview_at": 1799074800}];
async function applyPostFixes(env, nowSec) {
  const db = env.DB;
  for (const f of POST_FIXES) {
    if (f.text) await db.prepare("UPDATE channel_posts SET text=?, photo_id=NULL, updated_at=? WHERE day=? AND status='draft' AND text LIKE ?").bind(f.text, nowSec, f.day, f.when).run();
    if (f.image) await db.prepare("UPDATE channel_posts SET image=?, photo_id=NULL, updated_at=? WHERE day=? AND status='draft' AND image=?").bind(f.image, nowSec, f.day, f.onlyImage).run();
  }
  // Vaqt tugmalari qo'shilgach (2026-12-27), botda kutib turgan qoralamalarni yangi tugmalar bilan bir marta qayta yuboramiz
  const stale = await db.prepare("SELECT day, admin_msg FROM channel_posts WHERE day IN ('2026-12-27','2026-12-27-2') AND status='sent_admin' AND preview_at IS NOT NULL AND preview_at < 1798348548").all();
  for (const r of stale.results) {
    if (r.admin_msg && env.ADMIN_ID) await tg(env, 'editMessageReplyMarkup', { chat_id: env.ADMIN_ID, message_id: r.admin_msg, reply_markup: { inline_keyboard: [[{ text: '🔄 Yangilangan qoralama pastda', callback_data: 'cp:x' }]] } }).catch(() => null);
    await db.prepare("UPDATE channel_posts SET status='draft', preview_at=? WHERE day=? AND status='sent_admin'").bind(nowSec, r.day).run();
  }
  // Qo'shimcha post: adminga darhol tasdiqlash uchun boradi, tasdiqlagach kanalga chiqadi
  for (const x of EXTRA_POSTS) await db.prepare("INSERT OR IGNORE INTO channel_posts (day,text,image,status,updated_at,preview_at) VALUES (?,?,?,'draft',?,?)").bind(x.day, x.text, x.image, nowSec, nowSec).run();
  // 2–10: tabiiy rasm va nomli havolalar bilan yangilash (faqat hali tasdiqlanmagan qoralamalar)
  for (const x of PODCAST_POSTS) if (/^https:/.test(x.image)) await db.prepare("UPDATE channel_posts SET text=?, image=?, photo_id=NULL, updated_at=? WHERE day=? AND status='draft' AND text NOT LIKE '%<a href=%'").bind(x.text, x.image, nowSec, x.day).run();
  for (const x of PODCAST_POSTS) await db.prepare("INSERT OR IGNORE INTO channel_posts (day,text,image,status,updated_at,preview_at,post_at) VALUES (?,?,?,'draft',?,?,?)").bind(x.day, x.text, x.image, nowSec, x.preview_at, x.post_at).run();
  // 1-yanvar: «hamma bepul qo'shiladi» kanal posti, sovg'a kitoblar posteri bilan. Adminga darhol tasdiqlashga boradi
  await db.prepare("INSERT OR IGNORE INTO channel_posts (day,text,image,status,updated_at,preview_at) VALUES (?,?,?,'draft',?,?)").bind('2027-01-01-7', FREE_POST, '/posts/02b-sovgalar.jpg', nowSec, nowSec).run();
  // Egasining qo'shimchasi: asosiy maqsad qatori. Hali tasdiqlanmagan bo'lsa, yangi matn bilan qayta ko'rsatiladi
  const fp = await db.prepare("SELECT day, admin_msg, status FROM channel_posts WHERE day='2027-01-01-7' AND status IN ('draft','sent_admin') AND text NOT LIKE '%qiynash ham emas%'").first();
  if (fp) {
    if (fp.admin_msg && env.ADMIN_ID) await tg(env, 'editMessageReplyMarkup', { chat_id: env.ADMIN_ID, message_id: fp.admin_msg, reply_markup: { inline_keyboard: [[{ text: '🔄 Yangilangan qoralama pastda', callback_data: 'cp:x' }]] } }).catch(() => null);
    await db.prepare("UPDATE channel_posts SET text=?, status='draft', preview_at=?, updated_at=? WHERE day='2027-01-01-7'").bind(FREE_POST, nowSec, nowSec).run();
  }
  // 30-dekabr: «Shartlar osonlashdi» posti. Adminga darhol tasdiqlashga boradi, tasdiqlansa 31-dekabr 9:00 da chiqadi
  await db.prepare("INSERT OR IGNORE INTO channel_posts (day,text,image,status,updated_at,preview_at,post_at) VALUES (?,?,?,'draft',?,?,?)").bind('2026-12-31-7', EASY_POST, '/posts/10-osonlashdi.jpg', nowSec, nowSec, Math.floor(Date.parse('2026-12-31T04:00:00Z') / 1000)).run();
}
// Eski marafondan qolgan bot buyruqlari va menyuni tozalash: hamma joyda faqat «Ilova» tugmasi qoladi
const CMD_SCOPES = ['default', 'all_private_chats', 'all_group_chats', 'all_chat_administrators'];
const BOT_CMDS = [{ command: 'start', description: 'Ilovani ochish' }, { command: 'chellenj', description: "Chellenjga qo'shilish va shartlar" }];
async function resetBotMenu(env, origin) {
  let n = 0;
  for (const type of CMD_SCOPES) for (const lc of ['', 'uz', 'ru', 'en']) {
    const r = await tg(env, 'deleteMyCommands', { scope: { type }, ...(lc ? { language_code: lc } : {}) }).catch(() => null);
    if (r && r.ok) n++;
  }
  await tg(env, 'setMyCommands', { commands: BOT_CMDS }).catch(() => null);
  await tg(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Ilova', web_app: { url: origin + '/' } } }).catch(() => null);
  return n;
}
// Har bir foydalanuvchida eski bot o'rnatgan shaxsiy menyu tugmasi bo'lishi mumkin: bir marta umumiy «Ilova»ga qaytaramiz
async function resetUserMenus(env, origin, limit = 60) {
  const db = env.DB;
  await db.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
  const st = await db.prepare("SELECT v FROM app_meta WHERE k='menu_reset_v1'").first();
  const last = st ? +st.v : 0;
  if (last < 0) {
    // /chellenj buyrug'i menyuga bir marta qo'shiladi
    const c2 = await db.prepare("SELECT v FROM app_meta WHERE k='cmds_v2'").first();
    if (!c2) { const j = await tg(env, 'setMyCommands', { commands: BOT_CMDS }).catch(() => null); if (j && j.ok) await db.prepare("INSERT INTO app_meta (k,v) VALUES ('cmds_v2','1')").run(); }
    // Adminlar menyusida /ishtirokchilar ham bo'ladi
    const c3 = await db.prepare("SELECT v FROM app_meta WHERE k='cmds_v3'").first();
    if (!c3 && env.ADMIN_ID) {
      const staff = [String(env.ADMIN_ID), ...(await db.prepare('SELECT user_id FROM admins').all().catch(() => ({ results: [] }))).results.map((x) => String(x.user_id))];
      let ok = true;
      for (const id of staff) { const j = await tg(env, 'setMyCommands', { scope: { type: 'chat', chat_id: id }, commands: [...BOT_CMDS, { command: 'ishtirokchilar', description: "Ishtirokchilar ro'yxati (admin)" }] }).catch(() => null); if (!j || !j.ok) ok = false; }
      if (ok) await db.prepare("INSERT INTO app_meta (k,v) VALUES ('cmds_v3','1')").run();
    }
    return 0;
  }
  const r = await db.prepare('SELECT id FROM users WHERE id>? ORDER BY id LIMIT ?').bind(last, limit).all();
  for (const u of r.results) await tg(env, 'setChatMenuButton', { chat_id: u.id, menu_button: { type: 'default' } }).catch(() => null);
  const next = r.results.length < limit ? -1 : r.results[r.results.length - 1].id;
  await db.prepare("INSERT INTO app_meta (k,v) VALUES ('menu_reset_v1',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(next)).run();
  if (next === -1) await resetBotMenu(env, origin).catch(() => null);
  return r.results.length;
}
// Bizning webhook o'rnatilgan, lekin tugma bosishlari (callback_query) yoqilmagan bo'lsa, bir marta to'g'rilaymiz
async function ensureWebhook(env, origin) {
  const wh = await tg(env, 'getWebhookInfo');
  if (!wh.ok || !wh.result) return 'noinfo';
  const want = origin + '/api/bot', au = wh.result.allowed_updates, cur = wh.result.url || '';
  if (cur !== want) {
    // Bot boshqa xizmatga (masalan eski marafon botiga) ulangan: uni o'zimizga qaytaramiz va egasiga bir marta aytamiz
    const db = env.DB;
    await db.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
    const r = await tg(env, 'setWebhook', { url: want, secret_token: await webhookSecret(env), allowed_updates: ['message', 'chat_member', 'callback_query', 'chat_join_request'], drop_pending_updates: false });
    if (!r.ok) return 'fail';
    const ours = /(^|\.)ilm-yolida-app\.pages\.dev$/.test((() => { try { return new URL(cur).host; } catch { return ''; } })());
    const k = await db.prepare("SELECT v FROM app_meta WHERE k='wh_taken'").first();
    const times = (k ? +k.v : 0) + (ours ? 0 : 1);
    if (!ours) await db.prepare("INSERT INTO app_meta (k,v) VALUES ('wh_taken',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(times)).run();
    if (env.ADMIN_ID && !ours && (times === 1 || times === 3 || times % 50 === 0)) {
      const host = (() => { try { return new URL(cur).host; } catch { return cur || "bo'sh"; } })();
      await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: times === 1
        ? `🔧 Bot boshqa xizmatga ulangan ekan (${host}). Shu sabab /start'ga eski marafon javob berayotgan edi va tugmalar ishlamayotgan edi. Botni yana ilovaga uladim: endi javoblar va tugmalar shu ilovadan.`
        : `⚠️ Eski xizmat (${host}) botni yana o'ziga ulab olyapti (${times}-marta). Uni to'xtatish kerak: Cloudflare'da eski marafon Worker'ining cron'ini o'chiring yoki uni o'chirib tashlang.` }).catch(() => null);
    }
    return ours ? 'fixed' : 'taken';
  }
  if (Array.isArray(au) && ['callback_query', 'chat_member', 'chat_join_request'].every((k) => au.includes(k))) return 'ok';
  const r = await tg(env, 'setWebhook', { url: want, secret_token: await webhookSecret(env), allowed_updates: ['message', 'chat_member', 'callback_query', 'chat_join_request'] });
  if (r.ok && env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: "🔧 Bot tugmalari yoqildi. Endi qoralama ostidagi «Kanalga yuborish» va vaqt tugmalari ishlaydi, yana bir marta bosing." }).catch(() => null);
  return r.ok ? 'fixed' : 'fail';
}
// Eslatmalar hisobi: kun va vaqt bo'yicha yetgan / bloklagan / boshqa xato (app_meta, /raqamlar uchun)
async function remCount(db, day, slot, j) {
  const kind = j && j.ok ? 'ok' : (j && (j.error_code === 403 || /blocked|deactivated|chat not found/i.test(j.description || ''))) ? 'blk' : 'err';
  await db.prepare("INSERT INTO app_meta (k,v) VALUES (?, '1') ON CONFLICT(k) DO UPDATE SET v=CAST(v AS INTEGER)+1").bind(`rem:${day}:${slot}:${kind}`).run().catch(() => null);
}
async function remReport(db, day) {
  const meta = Object.fromEntries((await db.prepare('SELECT k, v FROM app_meta WHERE k LIKE ?').bind(`rem:${day}:%`).all().catch(() => ({ results: [] }))).results.map((r) => [r.k, +r.v]));
  const L = [`<b>Bugungi eslatmalar</b> (${day})`];
  for (const [slot, col, label] of [['m', 'last_morning_day', '☀️ 9:00'], ['e', 'last_remind_day', '🌙 21:00'], ['l', 'last_late_day', '⏰ 22:30']]) {
    const r = await db.prepare(`SELECT COUNT(*) AS k, SUM(CASE WHEN EXISTS(SELECT 1 FROM reads x WHERE x.user_id=users.id AND x.day=?1 AND x.pages>0) THEN 1 ELSE 0 END) AS rd FROM users WHERE ${col}=?1`).bind(day).first().catch(() => null);
    const n = (r && r.k) || 0;
    if (!n) { L.push(`${label}: hali yuborilmagan`); continue; }
    const ok = meta[`rem:${day}:${slot}:ok`], blk = meta[`rem:${day}:${slot}:blk`] || 0, er = meta[`rem:${day}:${slot}:err`] || 0;
    L.push(`${label}: ${n} kishiga yuborildi${ok !== undefined || blk || er ? ` · yetdi: ${ok || 0}, botni bloklagan: ${blk}${er ? `, xato: ${er}` : ''}` : ' (yetganlar soni bugundan boshlab hisoblanadi)'} · shulardan bugun o'qishini belgilagan: ${r.rd || 0}`);
  }
  return L.join('\n');
}
// Qo'shimcha eslatmalar (egasining iltimosi, 31-dekabr): hammaga ertalab 9:00 va kech 22:30 da, asosiy kechki eslatmadan tashqari
async function runExtraReminders(env, origin, nowSec) {
  const db = env.DB;
  for (const col of ['last_morning_day', 'last_late_day']) await db.prepare(`ALTER TABLE users ADD COLUMN ${col} TEXT`).run().catch(() => null);
  const all = (await db.prepare('SELECT id,name,lang,remind_at,tz_min,goal_pages,last_morning_day,last_late_day FROM users WHERE remind_on=1').all()).results;
  const due = [];
  for (const u of all) {
    const local = new Date((nowSec + (u.tz_min ?? 300) * 60) * 1000), day = isoDay(local);
    const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
    const [h, m] = String(u.remind_at || '21:00').split(':').map(Number), main = h * 60 + m;
    if (mins >= 540 && mins < 600 && u.last_morning_day !== day && Math.abs(main - 540) >= 60) due.push({ u, day, slot: 'm' });
    else if (mins >= 1350 && mins < 1410 && u.last_late_day !== day && Math.abs(main - 1350) >= 60) due.push({ u, day, slot: 'l' });
    if (due.length >= 25) break;
  }
  if (!due.length) return 0;
  let sent = 0;
  for (const { u, day, slot } of due) {
    await db.prepare(`UPDATE users SET ${slot === 'm' ? 'last_morning_day' : 'last_late_day'}=? WHERE id=?`).bind(day, u.id).run();
    const rows = (await db.prepare('SELECT day, pages FROM reads WHERE user_id=? AND day>=? AND pages>0').bind(u.id, addDays(day, -400)).all()).results;
    const map = new Map(rows.map((r) => [r.day, r.pages])), todayP = map.get(day) || 0;
    const st = streaks(new Set(map.keys()), day).cur, goal = u.goal_pages || 20, en = u.lang === 'en';
    const name = escHtml(u.name || '');
    let text;
    if (slot === 'm') text = todayP
      ? (en ? `☀️ Good morning, ${name}! You've already read ${todayP} pages today. Keep it up! 🔥 ${st} days` : `☀️ Xayrli tong, ${name}! Bugun allaqachon ${todayP} bet o'qibsiz, zo'r! 🔥 Ketma-ketlik: ${st} kun.`)
      : (en ? `☀️ Good morning, ${name}! Start today's reading: even ${Math.min(goal, 10)} pages is a step. 🔥 Streak: ${st} days.` : `☀️ Xayrli tong, ${name}! Bugungi o'qishni boshlaymizmi? ${Math.min(goal, 10)} bet ham katta qadam. 🔥 Ketma-ketlik: ${st} kun.`);
    else text = todayP
      ? (en ? `🌙 ${name}, you read ${todayP} pages today, well done! Before bed, save one quote or takeaway in the app.` : `🌙 ${name}, bugun ${todayP} bet o'qidingiz, barakalla! Uxlashdan oldin bitta iqtibos yoki xulosani ilovaga yozib qo'ying.`)
      : (en ? `⏰ ${name}, the day is almost over! Have you read today? Log your pages so your ${st}-day streak keeps going.` : `⏰ ${name}, kun tugashiga oz qoldi! Bugun o'qidingizmi? Ketma-ketligingiz (${st} kun) uzilmasligi uchun betlaringizni belgilang.`);
    const kb = [...(todayP && slot === 'l' ? [] : rdButtons(day, en)), [{ text: en ? '📚 Open the app' : '📚 Ilovani ochish', web_app: { url: origin + '/' } }]];
    const j = await tg(env, 'sendMessage', { chat_id: u.id, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: kb } }).catch(() => ({ ok: false }));
    if (j.ok) sent++;
    await remCount(db, day, slot, j);
    if (j.error_code === 429) break;
    await new Promise((r) => setTimeout(r, 40));
  }
  return sent;
}
// Eslatmadan bir bosishda bugungi betlarni belgilash
const rdButtons = (day, en) => [[10, 20, 30].map((n) => ({ text: en ? `${n} pages` : `${n} bet`, callback_data: `rd:${n}:${day}` })).concat([{ text: en ? 'Other' : 'Boshqa son', callback_data: `rd:x:${day}` }])];
const RDW = (uid) => 'rdw:' + uid;
async function rdLog(env, uid, day, pages) {
  const db = env.DB;
  const today = isoDay(new Date((now() + 300 * 60) * 1000));
  if (day !== today && day !== addDays(today, -1)) return { ok: false, why: 'old' };
  await db.prepare('INSERT INTO reads (user_id,day,pages) VALUES (?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET pages=MAX(pages, excluded.pages)').bind(uid, day, pages).run();
  const r = await db.prepare('SELECT day, pages FROM reads WHERE user_id=? AND pages>0').bind(uid).all();
  const cur = (r.results.find((x) => x.day === day) || {}).pages || pages;
  return { ok: true, pages: cur, streak: streaks(new Set(r.results.map((x) => x.day)), today).cur, today: day === today };
}
const rdDoneText = (r) => r.ok ? `✅ ${r.today ? 'Bugun' : 'Kecha'} ${r.pages} bet belgilandi. Ketma-ketlik: ${r.streak} kun 🔥\nIqtibos yoki xulosa yozish uchun ilovani oching.` : "Bu kun uchun belgilash vaqti o'tib ketgan. Bugungi betlaringizni ilovada belgilang.";
export async function runCron(env, origin, nowSec = now()) {
  const db = env.DB;
  await ensureReactCol(db);
  await ensureWebhook(env, origin).catch(() => null);
  await resetUserMenus(env, origin).catch((e) => console.error('menu', e));
  await applyPostFixes(env, nowSec).catch((e) => console.error('postfix', e));
  const stats = await runGroupStats(env, nowSec).catch(() => 0);
  const previews = await runPostPreviews(env, origin, nowSec).catch(() => 0);
  // Bir martalik (egasining iltimosi, 30-dekabr): qo'shilish ochiq chellenjlarda kanalga taklif maqsadi 10 emas, 7 ta
  await (async () => {
    await db.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
    if (await db.prepare("SELECT v FROM app_meta WHERE k='invgoal7_v1'").first()) return;
    await db.prepare("UPDATE challenges SET invite_goal=7 WHERE gated=1 AND IFNULL(invite_goal,10)>7 AND (join_close IS NULL OR join_close>=?)").bind(tashToday()).run();
    await db.prepare("INSERT INTO app_meta (k,v) VALUES ('invgoal7_v1',?)").bind(String(nowSec)).run();
  })().catch((e) => console.error('invgoal', e));
  // Bir martalik (egasining qarori, 1-yanvar): qo'shilish ochiq yopiq chellenjlarga hamma bepul kiradi, sovg'a faqat 3 shartdan birini bajarganlarga
  await (async () => {
    if (await db.prepare("SELECT v FROM app_meta WHERE k='openjoin_v1'").first()) return;
    await db.prepare('ALTER TABLE challenges ADD COLUMN open_join INTEGER DEFAULT 0').run().catch(() => null);
    await db.prepare("UPDATE challenges SET open_join=1 WHERE gated=1 AND (join_close IS NULL OR join_close>=?1) AND date(start, '+'||(days-1)||' days')>=?1").bind(tashToday()).run();
    // Botning eski «5 ta do'st» tavsifi o'rniga yangi tartib
    await tg(env, 'setMyShortDescription', { short_description: "Ilm yo'lida | 20 kunlik kitob chellenji: hamma bepul qatnashadi, kitob sovg'alari bor." }).catch(() => null);
    await tg(env, 'setMyDescription', { description: "📚 «Ilm yo'lida» kitobxonlar ilovasi: kitob javoni, kunlik o'qish, iqtibos va xulosalar.\n\n🏁 20 kunlik kitob chellenjiga hamma bepul qo'shiladi. Kitob sovg'alari uchun bellashish uchun 3 shartdan birini bajarasiz.\n\nBoshlash uchun pastdagi «Start» tugmasini bosing." }).catch(() => null);
    await db.prepare("INSERT INTO app_meta (k,v) VALUES ('openjoin_v1',?)").bind(String(nowSec)).run();
  })().catch((e) => console.error('openjoin', e));
  await runBroadcasts(env, origin, nowSec).catch((e) => console.error('bc', e));
  await resendGroupLink(env, origin, nowSec).catch((e) => console.error('regroup', e));
  await (async () => {
    if (!env.ADMIN_ID) return;
    if (await db.prepare("SELECT v FROM app_meta WHERE k='funnel_v1'").first()) return;
    await db.prepare("INSERT INTO app_meta (k,v) VALUES ('funnel_v1',?)").bind(String(nowSec)).run();
    const ch = await ilChallenge(env);
    if (ch) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, parse_mode: 'HTML', text: (await funnelText(env, ch)) + '\n\nBu raqamlarni istalgan payt /raqamlar deb yozib olasiz.' });
  })().catch((e) => console.error('funnel', e));
  await runExtraReminders(env, origin, nowSec).catch((e) => console.error('xrem', e));
  const all = await db.prepare('SELECT id,name,lang,remind_at,tz_min,recall_on,last_remind_day,goal_pages FROM users WHERE remind_on=1').all();
  const due = [];
  for (const u of all.results) {
    const local = new Date((nowSec + (u.tz_min ?? 300) * 60) * 1000);
    const day = isoDay(local);
    if (u.last_remind_day === day) continue;
    const [h, m] = String(u.remind_at || '21:00').split(':').map(Number);
    const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
    if (mins >= h * 60 + m && mins < h * 60 + m + 60) due.push({ ...u, day });
    if (due.length >= CRON_BATCH) break;
  }
  if (!due.length) return { sent: 0, stats, previews };
  const ids = due.map((u) => u.id);
  const ph = ids.map(() => '?').join(',');
  const minDay = addDays(due.reduce((a, u) => (u.day < a ? u.day : a), due[0].day), -400);
  const dayNow = due[0].day;
  const [notes, reads, chs, tipsR] = await db.batch([
    db.prepare(`SELECT * FROM (SELECT n.id, n.user_id, n.kind, n.text, b.title AS book_title, v.title AS video_title,
      ROW_NUMBER() OVER (PARTITION BY n.user_id ORDER BY IFNULL(n.recalled_at,0), random()) AS rn
      FROM notes n LEFT JOIN books b ON b.id=n.book_id LEFT JOIN videos v ON v.id=n.video_id
      WHERE n.user_id IN (${ph}) AND n.text<>'') WHERE rn=1`).bind(...ids),
    db.prepare(`SELECT user_id, day, pages FROM reads WHERE user_id IN (${ph}) AND day>=? AND pages>0`).bind(...ids, minDay),
    db.prepare(`SELECT m.user_id, c.title, c.pages, c.start, c.days FROM challenge_members m JOIN challenges c ON c.id=m.challenge_id
      WHERE m.user_id IN (${ph}) AND c.start<=? AND date(c.start, '+'||(c.days-1)||' days')>=?`).bind(...ids, dayNow, dayNow),
    db.prepare('SELECT day, text FROM tips WHERE approved=1 AND day>=? AND day<=?').bind(addDays(dayNow, -1), addDays(dayNow, 1)),
  ]);
  const recalled = [];
  let sent = 0;
  // Yuborishdan OLDIN belgilaymiz: ish yarmida uzilsa ham (Telegram yoki Cloudflare cheklovi) hech kimga ikki marta bormaydi
  await db.prepare(`UPDATE users SET last_remind_day = CASE id ${due.map(() => 'WHEN ? THEN ?').join(' ')} END WHERE id IN (${ph})`)
    .bind(...due.flatMap((u) => [u.id, u.day]), ...ids).run();
  for (const u of due) {
    const en = u.lang === 'en';
    const rows = reads.results.filter((r) => r.user_id === u.id);
    const map = new Map(rows.map((r) => [r.day, r.pages]));
    const st = streaks(new Set(map.keys()), u.day).cur;
    const todayP = map.get(u.day) || 0;
    const lines = [en ? `🌙 Hello, ${u.name}!` : `🌙 Assalomu alaykum, ${u.name}!`];
    if (todayP) lines.push(en ? `You read ${todayP} pages today. Well done! Streak: ${st} days.` : `Bugun ${todayP} bet o'qidingiz, barakalla! Ketma-ketlik: ${st} kun.`);
    else lines.push(en ? `Have you read today? Your streak: ${st} days. Log your pages so it keeps going.` : `Bugun o'qidingizmi? Ketma-ketlik: ${st} kun. Uzilib qolmasligi uchun betlaringizni belgilang.`);
    const goal = u.goal_pages || 20;
    if (todayP && todayP < goal) lines.push(en ? `🎯 Daily goal: ${todayP}/${goal} pages.` : `🎯 Kunlik maqsad: ${todayP}/${goal} bet.`);
    for (const c of chs.results.filter((x) => x.user_id === u.id)) {
      const dayN = Math.round((Date.parse(u.day) - Date.parse(c.start)) / 864e5) + 1;
      lines.push(en ? `🏁 "${escHtml(c.title)}" day ${dayN}/${c.days}: ${todayP}/${c.pages} pages today.` : `🏁 «${escHtml(c.title)}» ${dayN}/${c.days}-kun: bugun ${todayP}/${c.pages} bet.`);
    }
    const tip = tipsR.results.find((x) => x.day === u.day);
    if (tip) lines.push('', '📣 ' + escHtml(tip.text));
    const n = u.recall_on ? notes.results.find((x) => x.user_id === u.id) : null;
    if (n) {
      const src = n.book_title || n.video_title || '';
      lines.push('', en ? '🔁 From your notes:' : '🔁 Yozuvlaringizdan takrorlash:', `<blockquote>${escHtml(n.text.slice(0, 900))}</blockquote>${src ? '— ' + escHtml(src) : ''}`);
      recalled.push(n.id);
    }
    const j = await tg(env, 'sendMessage', {
      chat_id: u.id, text: lines.join('\n'), parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [...rdButtons(u.day, en), [{ text: en ? '📚 Open my learnings' : "📚 O'rganganlarimni ochish", web_app: { url: origin + '/' } }]] },
    });
    if (j.ok) sent++;
    await remCount(db, u.day, 'e', j);
  }
  const upd = [
    db.prepare(`UPDATE users SET last_remind_day = CASE id ${due.map(() => 'WHEN ? THEN ?').join(' ')} END WHERE id IN (${ph})`)
      .bind(...due.flatMap((u) => [u.id, u.day]), ...ids),
    db.prepare('DELETE FROM share_images WHERE created_at<?').bind(nowSec - 2 * 86400),
  ];
  if (recalled.length) upd.push(db.prepare(`UPDATE notes SET recalled_at=? WHERE id IN (${recalled.map(() => '?').join(',')})`).bind(nowSec, ...recalled));
  await db.batch(upd);
  return { sent, due: due.length, stats, previews };
}
// Har kuni 19:00 (Toshkent) dan keyin o'sha kungi kanal posti qoralamasi adminga botda boradi
async function runPostPreviews(env, origin, nowSec) {
  if (!env.ADMIN_ID) return 0;
  const db = env.DB, local = new Date((nowSec + 300 * 60) * 1000), today = isoDay(local);
  let n = 0;
  // Tasdiqlangan va vaqti kelgan postlar kanalga
  const due = await db.prepare("SELECT * FROM channel_posts WHERE status='approved' AND IFNULL(post_at,0)<=?").bind(nowSec).all();
  for (const p of due.results) n += (await publishPost(env, origin, p)).ok ? 1 : 0;
  // Qoralamalar adminga: preview_at kelganda, bo'lmasa o'sha kuni 19:00 dan keyin
  const r = await db.prepare("SELECT * FROM channel_posts WHERE status='draft' AND ((preview_at IS NOT NULL AND preview_at<=?1) OR (preview_at IS NULL AND day=?2))").bind(nowSec, today).all();
  for (const p of r.results) {
    if (p.preview_at == null && local.getUTCHours() < 19) continue;
    if ((await sendPostPreview(env, origin, p)).ok) n++;
  }
  return n;
}
// Postni kanalga chiqarish (bir marta)
async function publishPost(env, origin, p) {
  const lock = await env.DB.prepare("UPDATE channel_posts SET status='posted', posted_at=? WHERE day=? AND status<>'posted'").bind(now(), p.day).run();
  if (!lock.meta.changes) return { ok: false, description: 'already' };
  // Tugma qo'ymaymiz: kanal postida inline tugma bo'lsa izohlar (comment) tugmasi ko'rinmay qoladi. Ilova havolasi matnda.
  const text = withAppLink(p.text, botUsername(env), p.image || p.photo_id ? 1024 : 4096);
  const pm = isHtmlPost(text) ? { parse_mode: 'HTML' } : {};
  const j = p.image || p.photo_id ? await tg(env, 'sendPhoto', { chat_id: channelId(env), photo: postPhoto(origin, p), caption: text, ...pm })
    : await tg(env, 'sendMessage', { chat_id: channelId(env), text, link_preview_options: { is_disabled: true }, ...pm });
  if (!j.ok) {
    // Qayta-qayta urinmaslik uchun 'failed' holatiga o'tkazamiz va adminga sababini aytamiz
    await env.DB.prepare("UPDATE channel_posts SET status='failed', posted_at=NULL WHERE day=?").bind(p.day).run();
    const d = String(j.description || ''), why = /not enough rights|need administrator|CHAT_ADMIN_REQUIRED|have no rights/i.test(d) ? "Botda kanalga post yozish huquqi yo'q: kanal sozlamalarida @" + botUsername(env) + " ni admin qilib, «Xabar joylash» huquqini yoqing."
      : /chat not found/i.test(d) ? 'Kanal topilmadi: bot kanalga qo\'shilmagan.' : 'Telegram xatosi: ' + d.slice(0, 200);
    if (env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `⚠️ ${p.day} posti kanalga chiqmadi.\n${why}`, reply_markup: { inline_keyboard: [[{ text: '🔁 Qayta urinish', callback_data: 'cp:now:' + p.day }]] } }).catch(() => null);
  } else if (env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `✅ ${p.day} posti kanalga chiqdi.` }).catch(() => null);
  if (j.ok && env.ADMIN_ID && /-9$/.test(p.day)) {
    const left = await env.DB.prepare("SELECT COUNT(*) AS k FROM channel_posts WHERE day LIKE '%-9' AND status IN ('draft','sent_admin','approved')").first();
    if (left && !left.k) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: "🎧 Podkastdan tayyorlangan postlar tugadi. Ertangi 09:00 posti uchun keyingi podkast yoki video havolasini Claude'ga yuboring." }).catch(() => null);
  }
  return j;
}
// Har kuni Toshkent vaqti bilan 00:00 dan keyin kechagi kun statistikasi guruhga (faqat admin yoqqan bo'lsa)
async function runGroupStats(env, nowSec) {
  const db = env.DB;
  const today = isoDay(new Date((nowSec + 300 * 60) * 1000)), day = addDays(today, -1);
  const r = await db.prepare(`SELECT *, date(start, '+'||(days-1)||' days') AS end_day FROM challenges
    WHERE stats_on=1 AND group_chat IS NOT NULL AND IFNULL(hidden,0)=0 AND start<=?1 AND date(start, '+'||(days-1)||' days')>=?1 AND IFNULL(last_stats_day,'')<?1`).bind(day).all();
  let n = 0;
  for (const ch of r.results) {
    await db.prepare('UPDATE challenges SET last_stats_day=? WHERE id=?').bind(day, ch.id).run();
    const j = await tg(env, 'sendMessage', { chat_id: ch.group_chat, text: await groupStatsText(db, ch, day), parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
    if (j.ok) n++;
  }
  return n;
}

// --- Admin: bot sozlamalari ---
on('GET', '/admin/status', async (c) => {
  if (!c.isOwner) return deny();
  const [wh, me, users] = await Promise.all([
    tg(c.env, 'getWebhookInfo'), tg(c.env, 'getMe'),
    c.env.DB.prepare('SELECT COUNT(*) AS k FROM users').first(),
  ]);
  return json({
    webhook_url: wh.ok ? wh.result.url || '' : '', pending: wh.ok ? wh.result.pending_update_count : 0,
    expected_url: c.url.origin + '/api/bot', bot: me.ok ? me.result.username : '', users: users.k, channel: channelId(c.env),
  });
});
// Admin: haftalik eng faollar (oxirgi 7 kun). Kanalda faqat roziligi bor a'zolar nomi chiqadi.
async function weekly(c) {
  const db = c.env.DB, to = c.today, from = addDays(c.today, -6);
  const [pg, nt, tot] = await db.batch([
    db.prepare(`SELECT r.user_id, u.name, u.consent, SUM(r.pages) AS pages, COUNT(*) AS days FROM reads r JOIN users u ON u.id=r.user_id
      WHERE r.day>=?1 AND r.day<=?2 AND r.pages>0 GROUP BY r.user_id ORDER BY pages DESC LIMIT 40`).bind(from, to),
    db.prepare(`SELECT n.user_id, u.name, u.consent, COUNT(*) AS k FROM notes n JOIN users u ON u.id=n.user_id
      WHERE n.public=1 AND n.created_at>=?1 GROUP BY n.user_id ORDER BY k DESC LIMIT 40`).bind(Date.parse(from + 'T00:00:00Z') / 1000 - 5 * 3600),
    db.prepare(`SELECT COALESCE(SUM(pages),0) AS pages, COUNT(DISTINCT user_id) AS readers FROM reads WHERE day>=?1 AND day<=?2 AND pages>0`).bind(from, to),
  ]);
  const ok = (r) => !!r.consent;
  return {
    from, to, total_pages: tot.results[0].pages, readers: tot.results[0].readers,
    top_pages: pg.results.filter(ok).slice(0, 5).map((r) => ({ name: r.name, pages: r.pages, days: r.days })),
    top_notes: nt.results.filter(ok).slice(0, 3).map((r) => ({ name: r.name, k: r.k })),
    hidden: new Set([...pg.results, ...nt.results].filter((r) => !ok(r)).map((r) => r.user_id)).size,
  };
}
function weeklyText(w, bot) {
  const medal = ['🥇', '🥈', '🥉', '4.', '5.'];
  const L = [`🏆 <b>Haftaning eng faol o'quvchilari</b>`, `${w.from} — ${w.to}`, ''];
  L.push(`📖 Jamoa bu hafta <b>${w.total_pages}</b> bet o'qidi (${w.readers} kishi).`);
  if (w.top_pages.length) { L.push('', "<b>Eng ko'p o'qiganlar:</b>"); w.top_pages.forEach((r, i) => L.push(`${medal[i]} ${escHtml(r.name)} — ${r.pages} bet, ${r.days} kun`)); }
  if (w.top_notes.length) { L.push('', "<b>Eng ko'p ulashganlar:</b>"); w.top_notes.forEach((r) => L.push(`✍️ ${escHtml(r.name)} — ${r.k} ta yozuv`)); }
  L.push('', "Siz ham qo'shiling: kunlik betlaringizni belgilang 👇");
  return L.join('\n');
}
on('GET', '/admin/weekly', async (c) => {
  if (!c.isAdmin) return deny();
  const w = await weekly(c);
  return json({ ...w, text: weeklyText(w, botUsername(c.env)) });
});
on('POST', '/admin/weekly/send', async (c) => {
  if (!c.isOwner) return deny();
  const w = await weekly(c);
  if (!w.top_pages.length && !w.top_notes.length) return err('empty');
  const j = await tg(c.env, 'sendMessage', {
    chat_id: channelId(c.env), text: withAppLink(weeklyText(w, botUsername(c.env)), botUsername(c.env), 4096), parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  });
  if (!j.ok) return json({ error: 'telegram', detail: j.description || '' }, 502);
  return json({ ok: true });
});
// Admin: bot orqali kunlik maslahatlar (eslatmaga qo'shiladi). Tasdiqlanmagani yuborilmaydi.
on('GET', '/admin/tips', async (c) => {
  if (!c.isAdmin) return deny();
  const r = await c.env.DB.prepare('SELECT day, text, approved FROM tips WHERE day>=? ORDER BY day LIMIT 60').bind(addDays(c.today, -3)).all();
  return json({ tips: r.results.map((x) => ({ ...x, approved: !!x.approved })), today: c.today });
});
on('POST', '/admin/tips', async (c) => {
  if (!can(c, 'tips')) return deny();
  const day = DAY_RE.test(c.body.day || '') ? c.body.day : null, text = str(c.body.text, 1500);
  if (!day) return err('day');
  if (!text) { await c.env.DB.prepare('DELETE FROM tips WHERE day=?').bind(day).run(); return json({ ok: true, deleted: true }); }
  await c.env.DB.prepare('INSERT INTO tips (day,text,approved,updated_at) VALUES (?,?,?,?) ON CONFLICT(day) DO UPDATE SET text=excluded.text, approved=excluded.approved, updated_at=excluded.updated_at')
    .bind(day, text, c.body.approved ? 1 : 0, now()).run();
  return json({ ok: true });
});
// Sheriklarni boshqarish (faqat egasi)
on('GET', '/admin/admins', async (c) => {
  if (!c.isOwner) return deny();
  const r = await c.env.DB.prepare('SELECT a.user_id, a.perms, a.added_at, u.name, u.username, u.photo_url FROM admins a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.added_at').all();
  return json({ admins: r.results.map((a) => ({ id: a.user_id, name: a.name || String(a.user_id), username: a.username, photo: a.photo_url, perms: parsePerms(a.perms), added_at: a.added_at })), perms: PERMS, defaults: DEFAULT_PERMS });
});
on('POST', '/admin/admins', async (c) => {
  if (!c.isOwner) return deny();
  const uid = int(c.body.user_id);
  if (!uid || String(uid) === String(c.env.ADMIN_ID).trim()) return err('fields');
  const u = await c.env.DB.prepare('SELECT id, name FROM users WHERE id=?').bind(uid).first();
  if (!u) return err('not_found', 404);
  const perms = Array.isArray(c.body.perms) ? c.body.perms.filter((k) => PERMS.includes(k)) : DEFAULT_PERMS;
  const old = await c.env.DB.prepare('SELECT user_id FROM admins WHERE user_id=?').bind(uid).first();
  await c.env.DB.prepare('INSERT INTO admins (user_id,perms,added_by,added_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET perms=excluded.perms')
    .bind(uid, JSON.stringify([...new Set(perms)]), c.user.id, now()).run();
  if (!old) await tg(c.env, 'sendMessage', { chat_id: uid, text: "🛡 Siz «Ilm yo'lida» ilovasida admin qilib qo'shildingiz. Ilovani qayta oching: Profil bo'limida admin kartalari chiqadi." }).catch(() => null);
  return json({ ok: true });
});
on('DELETE', '/admin/admins/:id', async (c) => {
  if (!c.isOwner) return deny();
  await c.env.DB.prepare('DELETE FROM admins WHERE user_id=?').bind(c.p.id).run();
  return json({ ok: true });
});

on('POST', '/admin/setup', async (c) => {
  if (!c.isOwner) return deny();
  const origin = c.url.origin;
  const a = await tg(c.env, 'setWebhook', { url: origin + '/api/bot', secret_token: await webhookSecret(c.env), allowed_updates: ['message', 'chat_member', 'callback_query', 'chat_join_request'] });
  await resetBotMenu(c.env, origin).catch(() => null);
  await tg(c.env, 'setChatMenuButton', { chat_id: c.user.id, menu_button: { type: 'default' } }).catch(() => null);
  const b = await tg(c.env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Ilova', web_app: { url: origin + '/' } } });
  return json({ webhook: a.ok, menu: b.ok, detail: [a.description, b.description].filter(Boolean).join('; ') });
});

// ---------- Bot webhook ----------
// ---------- Chellenjga kirish botning o'zida (ilovani ochmasdan) ----------
const tashToday = () => isoDay(new Date((now() + 300 * 60) * 1000));
async function botUpsertUser(env, f) {
  if (!f || !f.id) return;
  const real = [f.first_name, f.last_name].filter(Boolean).join(' ') || f.username || '';
  const name = str(real || "A'zo", 80);
  const lang = (f.language_code || '').startsWith('en') ? 'en' : 'uz';
  await env.DB.prepare('INSERT INTO users (id,name,username,photo_url,lang,member_ok_at,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(id) DO UPDATE SET name=CASE WHEN ?8 THEN excluded.name ELSE users.name END, username=COALESCE(excluded.username, users.username)')
    .bind(f.id, name, f.username || null, null, lang, 0, now(), real ? 1 : 0).run();
}
// Hozirgi (tugamagan, yashirin bo'lmagan) chellenj
async function botChallenge(env, id) {
  const q = `SELECT c.*, date(c.start, '+'||(c.days-1)||' days') AS end_day FROM challenges c WHERE IFNULL(c.hidden,0)=0`;
  return id ? env.DB.prepare(q + ' AND c.id=?').bind(id).first()
    : env.DB.prepare(q + ` AND date(c.start, '+'||(c.days-1)||' days')>=? ORDER BY c.start LIMIT 1`).bind(tashToday()).first();
}
const sumFmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const channelUrl = (env) => { const ch = String(channelId(env)); return ch.startsWith('@') ? 'https://t.me/' + ch.slice(1) : 'https://t.me/' + botUsername(env); };
function botSteps(ch, a, hasBook) {
  const granted = a.granted, review = a.review || (a.pay && a.pay.status === 'new' && !granted);
  const cur = !a.joined ? 1 : !granted ? (review ? 3 : 2) : 4;
  if (ch.gated && ch.open_join) {
    const cur2 = !a.joined ? 1 : 4;
    return ["<b>Qo'shilish yo'li:</b>", ...[[1, 'Chellenjga yozilish'], [4, "Chellenj guruhiga qo'shilish"]].map(([k, l], i) => `${k < cur2 ? '✅' : k === cur2 ? '▶️' : '▫️'} ${i + 1}. ${l}${k === 1 && a.joined && !hasBook ? " (kitobni ilovada tanlang)" : ''}`)].join('\n');
  }
  const items = ch.gated ? [[1, "Chellenjga yozilish"], [2, "Kirish shartlaridan birini bajarish"], [3, "Admin tasdig'i"], [4, "Chellenj guruhiga qo'shilish"]] : [[1, 'Chellenjga yozilish'], [4, "Guruhga qo'shilish"]];
  return ["<b>Qo'shilish yo'li:</b>", ...items.map(([k, l], i) => `${k < cur ? '✅' : k === cur ? '▶️' : '▫️'} ${i + 1}. ${l}${k === 1 && a.joined && !hasBook ? " (kitobni ilovada tanlang)" : ''}`)].join('\n');
}
async function chMenu(env, origin, ch, uid) {
  const app = { text: '📚 Ilovada ochish', web_app: { url: origin + '/' } };
  const head = [`🏁 <b>${escHtml(ch.title)}</b>`, `📅 ${ch.start} — ${ch.end_day} · kuniga kamida ${ch.pages} bet`];
  if (!(await isChannelMember(env, uid)) && String(uid) !== String(env.ADMIN_ID)) {
    return { text: [...head, '', `Qatnashish uchun avval «Ilm yo'lida» kanaliga a'zo bo'ling, keyin «Tekshirish»ni bosing.`].join('\n'),
      kb: [[{ text: "📢 Kanalga a'zo bo'lish", url: channelUrl(env) }], [{ text: '🔄 Tekshirish', callback_data: 'ch:m:' + ch.id }]] };
  }
  const a = await chAccess(env, ch, uid, false);
  const bk = a.joined ? await env.DB.prepare('SELECT book_id FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first() : null;
  head.push('', botSteps(ch, a, !!(bk && bk.book_id)));
  if (!a.joined) {
    const closed = ch.join_close && tashToday() > ch.join_close;
    const lines = [...head, ''];
    if (ch.gated && ch.open_join) lines.push(`🆓 Chellenjga hamma bepul qo'shiladi.`, `🎁 Kitob sovg'alari uchun bellashmoqchi bo'lsangiz, 3 shartdan birini bajarasiz: kanalga ${a.invites.goal} ta do'st, ${sumFmt(a.pay.amount)} so'm depozit yoki chellenjga ${a.refs.goal} ta do'st.`, '');
    else if (ch.gated) lines.push(`🔑 Qatnashish uchun 3 yo'ldan birini bajarasiz:`, `1️⃣ Kanalga ${a.invites.goal} ta do'st taklif qilish`, `2️⃣ ${sumFmt(a.pay.amount)} so'm depozit`, `3️⃣ Chellenjga ${a.refs.goal} ta do'st taklif qilish`, '');
    lines.push(closed ? "Qo'shilish yopilgan." : `Avval chellenjga qo'shiling${ch.join_close ? ` (${ch.join_close} gacha ochiq)` : ''}.`);
    return { text: lines.join('\n'), kb: closed ? [[app]] : [[{ text: "✅ Chellenjga qo'shilish", callback_data: 'ch:j:' + ch.id }], [app]] };
  }
  if (ch.gated && ch.open_join) {
    const g = groupLink(ch), kbO = [...(g ? [[{ text: '🤝 Guruhga kirish', url: g }]] : [])];
    const lines = [...head, '', `✅ Siz chellenjdasiz! Guruhga qo'shilish so'rovini yuboring: bot sizni avtomatik qabul qiladi.`, ''];
    if (a.granted) lines.push(`🎁 Siz sovg'a yo'lidasiz: kitob sovg'alari uchun bellashasiz.`);
    else if (a.review) lines.push(`🎁 Sovg'a yo'li: so'rovingiz admin tasdig'ini kutyapti.`);
    else if (prizeClosed(ch)) lines.push(`🎁 Sovg'a yo'li ${ch.join_close ? fmtUzDay(ch.join_close) + ' 23:59 da' : ''} yopildi. Chellenjda davom etasiz, lekin sovg'a uchun bellashmaysiz.`);
    else {
      lines.push(`🎁 <b>Sovg'a yo'li</b> (ixtiyoriy): kitob sovg'alari uchun bellashish uchun 3 shartdan birini bajaring.`,
        `1️⃣ Kanalga ${a.invites.goal} ta do'st: <b>${a.invites.count} / ${a.invites.goal}</b>${a.ready.invite ? ' ✅' : ''}`,
        `2️⃣ ${sumFmt(a.pay.amount)} so'm depozit${a.pay.status === 'new' ? ' · ⏳ tasdiqlash kutilyapti' : a.pay.status === 'no' ? ' · tasdiqlanmadi, qayta yuborishingiz mumkin' : ''}`,
        `3️⃣ Chellenjga ${a.refs.goal} ta do'st: <b>${a.refs.count} / ${a.refs.goal}</b>${a.ready.ref ? ' ✅' : ''}`,
        `⏳ Buni ${ch.join_close ? fmtUzDay(ch.join_close) + ' soat 23:59 gacha' : "qo'shilish yopilguncha"} bajaring.`);
      kbO.push([{ text: '🔗 Kanalga taklif havolam', callback_data: 'ch:i:' + ch.id }]);
      if (a.ready.invite) kbO.push([{ text: "✅ Bajarildi: kanalga do'stlar", callback_data: 'ch:d:' + ch.id }]);
      if (a.pay.status !== 'new') kbO.push([{ text: "💳 Depozit to'lash", callback_data: 'ch:p:' + ch.id }]);
      kbO.push([{ text: '👥 Chellenjga taklif havolam', callback_data: 'ch:r:' + ch.id }]);
      if (a.ready.ref) kbO.push([{ text: "✅ Bajarildi: chellenjga do'stlar", callback_data: 'ch:e:' + ch.id }]);
    }
    kbO.push([{ text: '🔄 Yangilash', callback_data: 'ch:m:' + ch.id }, app]);
    return { text: lines.join('\n'), kb: kbO };
  }
  if (a.granted) {
    return { text: [...head, '', `✅ Kirishingiz ochilgan. Guruhga qo'shilish so'rovini yuboring: bot sizni avtomatik qabul qiladi.`].join('\n'),
      kb: [...(groupLink(ch) ? [[{ text: '🤝 Guruhga kirish', url: groupLink(ch) }]] : []), [app]] };
  }
  if (a.review) {
    return { text: [...head, '', "⏳ So'rovingiz admin tasdig'ini kutyapti. Tasdiqlangach bot sizga xabar beradi va guruhga kirish yo'li ochiladi."].join('\n'),
      kb: [[{ text: '🔄 Yangilash', callback_data: 'ch:m:' + ch.id }], [app]] };
  }
  const pst = a.pay.status === 'new' ? " · ⏳ tasdiqlash kutilyapti" : a.pay.status === 'no' ? ' · tasdiqlanmadi, qayta yuborishingiz mumkin' : '';
  const lines = [...head, '', `🔑 Qatnashish uchun 3 yo'ldan birini bajaring:`, '',
    `1️⃣ Kanalga ${a.invites.goal} ta do'st taklif qiling: <b>${a.invites.count} / ${a.invites.goal}</b>${a.ready.invite ? ' ✅' : ''}`,
    `2️⃣ ${sumFmt(a.pay.amount)} so'm depozit, karta yoki naqd. Shartlarni to'liq bajarsangiz, 22–25-yanvar kunlari qaytariladi${pst}`,
    `3️⃣ Chellenjga ${a.refs.goal} ta do'st taklif qiling: <b>${a.refs.count} / ${a.refs.goal}</b>${a.ready.ref ? ' ✅' : ''}`, '',
    'Shart bajarilgach «✅ Bajarildi» tugmasi chiqadi. Bosing, admin tasdiqlagach guruhga kirish yo\'li ochiladi.'];
  const kb = [[{ text: '🔗 Kanalga taklif havolam', callback_data: 'ch:i:' + ch.id }]];
  if (a.ready.invite) kb.push([{ text: "✅ Bajarildi: kanalga do'stlar", callback_data: 'ch:d:' + ch.id }]);
  if (a.pay.status !== 'new') kb.push([{ text: "💳 Depozit to'lash", callback_data: 'ch:p:' + ch.id }]);
  kb.push([{ text: '👥 Chellenjga taklif havolam', callback_data: 'ch:r:' + ch.id }]);
  if (a.ready.ref) kb.push([{ text: "✅ Bajarildi: chellenjga do'stlar", callback_data: 'ch:e:' + ch.id }]);
  kb.push([{ text: '🔄 Hisobni yangilash', callback_data: 'ch:m:' + ch.id }, app]);
  return { text: lines.join('\n'), kb };
}
async function sendChMenu(env, origin, chatId, ch, uid, editId) {
  const m = await chMenu(env, origin, ch, uid);
  const body = { chat_id: chatId, text: m.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: m.kb }, link_preview_options: { is_disabled: true } };
  if (editId) { const j = await tg(env, 'editMessageText', { ...body, message_id: editId }); if (j.ok || /not modified/i.test(j.description || '')) return j; }
  return tg(env, 'sendMessage', body);
}
const PAYW = (uid) => 'payw:' + uid;
async function botChallengeCallback(env, origin, q) {
  const g = /^ch:([mjirpkcde]):(\d+)$/.exec(q.data || ''), uid = q.from && q.from.id;
  const ans = (text, alert) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: text || '', show_alert: !!alert });
  if (!g || !uid) { await ans(); return; }
  const ch = await botChallenge(env, +g[2]), chat = q.message ? q.message.chat.id : uid;
  if (!ch) { await ans('Chellenj topilmadi', true); return; }
  await botUpsertUser(env, q.from);
  const act = g[1], db = env.DB;
  const menuMsg = q.message && /^🏁/.test(q.message.text || '') ? q.message.message_id : null;
  if (act === 'm') { await ans(); await sendChMenu(env, origin, chat, ch, uid, menuMsg); return; }
  if (act === 'j') {
    if (tashToday() > ch.end_day) { await ans('Chellenj tugagan', true); return; }
    if (ch.join_close && tashToday() > ch.join_close) { await ans("Qo'shilish yopilgan", true); return; }
    if (!(await isChannelMember(env, uid)) && String(uid) !== String(env.ADMIN_ID)) { await ans("Avval kanalga a'zo bo'ling", true); await sendChMenu(env, origin, chat, ch, uid, menuMsg); return; }
    await db.prepare('INSERT OR IGNORE INTO challenge_members (challenge_id,user_id,joined_at,book_id) VALUES (?,?,?,NULL)').bind(ch.id, uid, now()).run();
    await ans("Qo'shildingiz");
    await sendChMenu(env, origin, chat, ch, uid, menuMsg);
    await tg(env, 'sendMessage', { chat_id: chat, text: "📚 Kitobingizni ilovada «Chellenj» bo'limida tanlab qo'ying: o'qigan betlaringiz va dalil kartasi shu yerda yoziladi." }).catch(() => null);
    return;
  }
  const a = await chAccess(env, ch, uid, false);
  if (!a.joined) { await ans("Avval chellenjga qo'shiling", true); return; }
  if (act === 'i') {
    const r = await ensureInviteLink(env, uid);
    if (!r.link) { await ans("Havola hozir yaratilmadi, admin bilan bog'laning", true); return; }
    await ans();
    const share = 'https://t.me/share/url?url=' + encodeURIComponent(r.link) + '&text=' + encodeURIComponent("«Ilm yo'lida» kanaliga qo'shiling: kitob, ilm va kunlik foydali fikrlar 📚");
    await tg(env, 'sendMessage', { chat_id: chat, link_preview_options: { is_disabled: true }, parse_mode: 'HTML',
      text: `🔗 Kanalga shaxsiy taklif havolangiz:\n${escHtml(r.link)}\n\nShu havola orqali kirgan har bir do'stingiz hisoblanadi: <b>${a.invites.count} / ${a.invites.goal}</b>. Har safar kimdir qo'shilganda bot sizga nechta qolganini yozadi. Do'stlaringiz 2-yanvarda ham kanalda bo'lishi kerak.`,
      reply_markup: { inline_keyboard: [[{ text: '📤 Do\'stlarga ulashish', url: share }], [{ text: '🔄 Hisobim', callback_data: 'ch:m:' + ch.id }]] } });
    return;
  }
  if (act === 'r') {
    await ans();
    const share = 'https://t.me/share/url?url=' + encodeURIComponent(a.refs.link) + '&text=' + encodeURIComponent("«Ilm yo'lida» 20 kunlik kitob chellenjiga qo'shiling! 📚");
    const names = a.refs.names.length ? '\n\nQo\'shilganlar: ' + a.refs.names.map((x) => escHtml(x.name) + (x.ok ? ' ✓' : ' ⏳')).join(', ') : '';
    await tg(env, 'sendMessage', { chat_id: chat, link_preview_options: { is_disabled: true }, parse_mode: 'HTML',
      text: `👥 Chellenjga taklif havolangiz:\n${escHtml(a.refs.link)}\n\nDo'stingiz shu havola orqali chellenjga qo'shilib, kirish olsa hisoblanadi: <b>${a.refs.count} / ${a.refs.goal}</b>.${names}`,
      reply_markup: { inline_keyboard: [[{ text: '📤 Do\'stlarga ulashish', url: share }], [{ text: '🔄 Hisobim', callback_data: 'ch:m:' + ch.id }]] } });
    return;
  }
  if (act === 'd' || act === 'e') {
    const r = await submitDone(env, ch, uid, act === 'd' ? 'invite' : 'ref');
    await ans(r.error === 'not_ready' ? "Shart hali bajarilmagan" : r.error === 'prize_closed' ? "Sovg'a yo'li yopilgan" : r.error ? 'Xatolik' : "So'rov adminga yuborildi", !!r.error);
    await sendChMenu(env, origin, chat, ch, uid, menuMsg);
    return;
  }
  if (act === 'p') {
    await ans();
    if (a.granted) { await sendChMenu(env, origin, chat, ch, uid); return; }
    await tg(env, 'sendMessage', { chat_id: chat, text: `💳 Depozit: ${sumFmt(a.pay.amount)} so'm. Chellenj shartlarini to'liq bajarsangiz, pul 22–25-yanvar kunlari qaytariladi.\n\nQanday to'laysiz?`,
      reply_markup: { inline_keyboard: [[{ text: '💳 Karta orqali', callback_data: 'ch:k:' + ch.id }, { text: "💵 Naqd to'layman", callback_data: 'ch:c:' + ch.id }]] } });
    return;
  }
  if (act === 'c') {
    const r = await submitPayment(env, ch, uid, 'cash', null);
    await ans(r.error === 'prize_closed' ? "Sovg'a yo'li yopilgan" : r.error ? "To'lov allaqachon tasdiqlangan" : 'Yuborildi');
    if (!r.error) await tg(env, 'sendMessage', { chat_id: chat, text: "✅ Yuborildi. Pulni adminga topshirganingizdan keyin admin tasdiqlaydi va bot sizga xabar beradi." });
    return;
  }
  if (act === 'k') {
    await ans();
    if (!ch.pay_card) { await tg(env, 'sendMessage', { chat_id: chat, text: "Admin hali to'lov kartasini kiritmagan. Naqd to'lashingiz yoki keyinroq urinib ko'rishingiz mumkin." }); return; }
    await db.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
    await db.prepare('INSERT INTO app_meta (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(PAYW(uid), ch.id + ':' + now()).run();
    await tg(env, 'sendMessage', { chat_id: chat, parse_mode: 'HTML',
      text: `💳 ${sumFmt(a.pay.amount)} so'mni shu kartaga o'tkazing:\n<code>${escHtml(ch.pay_card)}</code>${ch.pay_holder ? '\n' + escHtml(ch.pay_holder) : ''}\n\nKeyin chek rasmini (skrinshotini) shu chatga yuboring.` });
  }
}
// Karta orqali to'lov: «Karta orqali» bosilgandan keyin 2 soat ichida yuborilgan rasm chek sifatida qabul qilinadi
async function botReceiptPhoto(env, m) {
  const db = env.DB, uid = m.from.id;
  const st = await db.prepare('SELECT v FROM app_meta WHERE k=?').bind(PAYW(uid)).first().catch(() => null);
  if (!st) return false;
  const [chId, at] = String(st.v).split(':').map(Number);
  if (!chId || now() - at > 7200) return false;
  const ch = await botChallenge(env, chId);
  if (!ch) return false;
  const sizes = m.photo.slice().reverse(), ph = sizes.find((x) => (x.file_size || 0) < 600_000) || sizes[sizes.length - 1];
  const f = await tgDownload(env, ph.file_id);
  const buf = f ? new Uint8Array(await new Response(f.body).arrayBuffer()) : null;
  if (!buf || buf.length > 650_000) { await tg(env, 'sendMessage', { chat_id: m.chat.id, text: "Rasmni olib bo'lmadi. Kichikroq skrinshot yuboring yoki ilovada yuklang." }); return true; }
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const r = await submitPayment(env, ch, uid, 'card', btoa(bin));
  await db.prepare('DELETE FROM app_meta WHERE k=?').bind(PAYW(uid)).run();
  await tg(env, 'sendMessage', { chat_id: m.chat.id, text: r.error === 'prize_closed' ? "Sovg'a yo'li yopilgan, chek qabul qilinmadi." : r.error ? "To'lovingiz allaqachon tasdiqlangan." : "✅ Chek qabul qilindi. Admin tasdiqlagach bot sizga xabar beradi va guruhga kirish yo'li ochiladi." });
  return true;
}
// ---------- Botdan hammaga e'lon (faqat egasi botda «Hammaga yuborish»ni bosgandan keyin) ----------
const BROADCASTS = [
  { key: 'bc-2026-12-29-chellenj', text: "📚 Assalomu alaykum! «Ilm yo'lida» botidan yangilik.\n\n🏁 2-yanvarda 20 kunlik kitob chellenji boshlanadi: o'zingiz tanlagan kitobni har kuni kamida 10 bet o'qiysiz. G'oliblarga kitob sovg'alari bor.\n\nEndi chellenjga botning o'zida qo'shilsa bo'ladi: shartlar, shaxsiy taklif havolangiz va hisobingiz shu yerda. Pastdagi tugmani bosing yoki /chellenj deb yozing.\n\n⏳ Qo'shilish 1-yanvar soat 23:59 da yopiladi." },
];
// 30-dekabr: hali qo'shilmaganlarga eslatma (kechagi yuborilmagan e'lon o'rniga)
const NUDGE_KEY = 'bc-2026-12-30-nudge2';
const nudgeText = (ch) => `🎉 Yangilik: chellenjga qo'shilish shartlari osonlashdi!\n\n🎁 Faqat 1-yanvargacha: kanalga 10 ta emas, atigi ${ch.invite_goal || 7} ta do'stingizni taklif qilsangiz kifoya. Shaxsiy taklif havolangiz botda tayyor.\n\n📚 20 kunlik kitob chellenji 2-yanvarda boshlanadi. Kuniga atigi ${ch.pages || 10} bet: 20 kunda bitta kitobni tugatasiz, har kuni o'qiyotgan do'stlar guruhida bo'lasiz, eng muntazam o'qiganlarga kitob sovg'alari bor.\n\n⏳ Qo'shilish 1-yanvar soat 23:59 da yopiladi.\n\n👇 Pastdagi tugmani bosing, bot sizni qadamma-qadam olib boradi.`;
// 30-dekabr kechasi: xato eslatma uchun uzr va yozuvlar imkoniyati (hammaga, faqat egasi bossa ketadi)
const SORRY_KEY = 'bc-2026-12-30-uzr';
const SORRY_TEXT = "🙏 Kechirasiz! Kechki eslatmada ba'zilaringizga «Bugun o'qidingizmi?» degan xabar xato keldi: kitobingizda betni belgilagan bo'lsangiz ham, bot buni o'qish deb sanamagan edi. Xato tuzatildi.\n\n📍 Endi kitobingizda «Betni belgilash» orqali qaysi betdaligingizni yozsangiz, o'sha kungi o'qishingiz hisoblanadi va ketma-ketligingiz davom etadi.\n\n✍️ Yana bir imkoniyat: o'qiyotgan kitobingizdan iqtibos, xulosa va qaydlaringizni ilovada yozib borishingiz mumkin. Pastdagi ➕ tugmasini bosib, «Iqtibos yoki xulosa yozish»ni tanlang. Yozganlaringiz «O'rganganlarim» bo'limida saqlanadi, xohlasangiz ochiq qilib boshqalar bilan ulashasiz.\n\nSabr va fikrlaringiz uchun rahmat, ilovani birga yaxshilaymiz! 📚";
const APP_KB = (origin) => ({ inline_keyboard: [[{ text: '📲 Ilovani ochish', web_app: { url: origin + '/' } }]] });
// 1-yanvar: guruhga hali kirmagan ishtirokchilarga «hamma bepul, sovg'a uchun shart» xabari
const FREE_KEY = 'bc-2027-01-01-free';
const freeText = (ch) => `🎉 Yangilik: «${ch.title}»ga endi hamma bepul qatnashadi!\n\nSiz chellenjga yozilgansiz. Ertaga, 2-yanvarda boshlaymiz: har kuni kamida ${ch.pages || 10} bet o'qiysiz, ilovada kundalik yozasiz va dalil kartasini guruhga ulashasiz.\n\n🤝 Birinchi qadam: pastdagi «Guruhga kirish» tugmasini bosing va qo'shilish so'rovini yuboring. Bot sizni darhol qabul qiladi.\n\n🎁 Kitob sovg'alari uchun bellashmoqchi bo'lsangiz, 3 shartdan birini bajaring: kanalga ${ch.invite_goal || 7} ta do'st taklif qilish, ${sumFmt(ch.pay_amount ?? 25000)} so'm depozit yoki chellenjga ${ch.ref_goal || 2} ta do'st taklif qilish. Buni bugun 23:59 gacha bajaring.\n\n⏳ Qo'shilish bugun 23:59 da yopiladi.`;
// Egasi qoralamani nusxalab tahrirlasa, tepadagi «📣 ... (qoralama)» sarlavha qatorlari xabarga kirib ketmasin
const stripBcHeader = (t) => { let x = String(t || ''); for (;;) { const y = x.replace(/^\s*📣 [^\n]*\(qoralama\)[^\n]*\n*/u, ''); if (y === x) break; x = y; } return x.trim(); };
const audNg = (b) => { const m = /^ng:(\d+)$/.exec((b && b.aud) || ''); return m ? +m[1] : null; };
// Chellenj a'zolaridan guruhda yo'qlari (guruh botga ulanmagan bo'lsa, hammasi)
async function ngMembers(env, chId, after, limit) {
  const ch = await env.DB.prepare('SELECT * FROM challenges WHERE id=?').bind(chId).first();
  if (!ch) return { ch: null, ids: [], last: after, more: false };
  const r = (await env.DB.prepare('SELECT user_id FROM challenge_members WHERE challenge_id=? AND user_id>? AND user_id<>? ORDER BY user_id LIMIT ?').bind(chId, after, String(env.ADMIN_ID || 0), limit).all()).results;
  const ids = [];
  for (const x of r) {
    if (ch.group_chat) { const j = await tg(env, 'getChatMember', { chat_id: ch.group_chat, user_id: x.user_id }).catch(() => null); const st = j && j.ok && j.result && j.result.status; if (['member', 'administrator', 'creator', 'restricted'].includes(st)) continue; }
    ids.push(x.user_id);
  }
  return { ch, ids, last: r.length ? r[r.length - 1].user_id : after, more: r.length === limit };
}
const NJ_KB = { inline_keyboard: [[{ text: "🏁 Chellenjga qo'shilish", callback_data: 'ch:m:0' }]] };
// Auditoriya: hamma yoki "nj:<chellenj>" = shu chellenjda kirishi ochilmaganlar
const AUD_WHERE = `id<>?1 AND (?2 IS NULL OR NOT EXISTS (SELECT 1 FROM challenge_members m JOIN challenges c ON c.id=m.challenge_id WHERE m.challenge_id=?2 AND m.user_id=users.id AND (IFNULL(c.gated,0)=0 OR (IFNULL(m.access,'')<>'' AND m.access NOT LIKE 'rv:%'))))`;
const audCh = (b) => (/^nj:(\d+)$/.exec((b && b.aud) || '') || [])[1] ? +/^nj:(\d+)$/.exec(b.aud)[1] : null;
const BC_KB = (origin) => ({ inline_keyboard: [[{ text: "🏁 Chellenjga qo'shilish", callback_data: 'ch:m:0' }], [{ text: '📚 Ilovani ochish', web_app: { url: origin + '/' } }]] });
async function bcTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS broadcasts (id INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT UNIQUE, text TEXT NOT NULL, status TEXT DEFAULT 'draft',
    admin_msg INTEGER, cursor INTEGER DEFAULT 0, sent INTEGER DEFAULT 0, failed INTEGER DEFAULT 0, blocked INTEGER DEFAULT 0, created_at INTEGER, started_at INTEGER, done_at INTEGER)`).run();
}
const bcAudience = (db, b) => db.prepare(`SELECT COUNT(*) AS k FROM users WHERE ${AUD_WHERE}`);
async function sendBcPreview(env, origin, b) {
  const ngc = audNg(b);
  if (ngc !== null) {
    let ids = [], after = 0, more = true, ch = null;
    while (more) { const r = await ngMembers(env, ngc, after, 200); ch = r.ch; ids = ids.concat(r.ids); after = r.last; more = r.more; }
    const kb = { inline_keyboard: [[{ text: `✅ Yuborish (${ids.length} kishi)`, callback_data: 'bc:go:' + b.id }], [{ text: '❌ Bekor qilish', callback_data: 'bc:no:' + b.id }]] };
    const who = ch && ch.group_chat ? `Chellenjga yozilgan, lekin guruhga hali kirmagan ${ids.length} kishiga boradi` : `Guruh botga ulanmagani uchun guruhdagilarni ajrata olmadim: chellenjga yozilgan hamma ${ids.length} kishiga boradi`;
    if (b.image) await tg(env, 'sendPhoto', { chat_id: env.ADMIN_ID, photo: /^https:/.test(b.image) ? b.image : origin + b.image, caption: "🖼 Xabar shu rasm bilan boradi (matn rasm tagida bo'ladi)." }).catch(() => null);
    const j = await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `📣 Ishtirokchilarga xabar (qoralama). ${who}:\n\n${b.text}`, reply_markup: kb });
    if (j.ok) {
      await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, reply_to_message_id: j.result.message_id, text: "✏️ Matnni o'zgartirish uchun shu xabarga javob (reply) qilib yangi matnni yuboring." }).catch(() => null);
      await env.DB.prepare("UPDATE broadcasts SET status='sent_admin', admin_msg=? WHERE id=?").bind(j.result.message_id ?? null, b.id).run();
    }
    return j;
  }
  const n = await bcAudience(env.DB).bind(String(env.ADMIN_ID || 0), audCh(b)).first();
  const nj = audCh(b) !== null;
  const kb = { inline_keyboard: [[{ text: `✅ ${nj ? 'Yuborish' : 'Hammaga yuborish'} (${n.k} kishi)`, callback_data: 'bc:go:' + b.id }], [{ text: '❌ Bekor qilish', callback_data: 'bc:no:' + b.id }]] };
  const j = await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: nj ? `📣 Hali qo'shilmaganlarga eslatma (qoralama). Chellenjga kirishi ochilmagan ${n.k} kishiga boradi:\n\n${b.text}` : `📣 Botdan hammaga e'lon (qoralama). Botga kirgan ${n.k} kishiga boradi:\n\n${b.text}`, reply_markup: kb });
  if (j.ok) {
    await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, reply_to_message_id: j.result.message_id, text: "✏️ Matnni o'zgartirish uchun shu xabarga javob (reply) qilib yangi matnni yuboring." }).catch(() => null);
    await env.DB.prepare("UPDATE broadcasts SET status='sent_admin', admin_msg=? WHERE id=?").bind(j.result.message_id ?? null, b.id).run();
  }
  return j;
}
// Bir martalik: 29-dekabr kechqurun depozit bilan tasdiqlangan Zarinaga guruh tugmali xabarni qayta yuborish (egasining iltimosi)
async function resendGroupLink(env, origin, nowSec) {
  const db = env.DB;
  await db.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
  if (await db.prepare("SELECT v FROM app_meta WHERE k='regroup_zarina_v1'").first()) return 0;
  await db.prepare("INSERT INTO app_meta (k,v) VALUES ('regroup_zarina_v1',?)").bind(String(nowSec)).run();
  const rows = (await db.prepare("SELECT m.challenge_id, m.user_id, m.access, u.name FROM challenge_members m JOIN users u ON u.id=m.user_id WHERE u.name LIKE '%Zarina%' AND IFNULL(m.access_at,0) >= ?").bind(nowSec - 2 * 86400).all()).results.filter((r) => isGranted(r.access));
  const out = [];
  for (const r of rows) {
    const ch = await db.prepare('SELECT * FROM challenges WHERE id=?').bind(r.challenge_id).first();
    if (!ch) continue;
    let st = '';
    if (ch.group_chat) { const j = await tg(env, 'getChatMember', { chat_id: ch.group_chat, user_id: r.user_id }).catch(() => null); st = (j && j.ok && j.result && j.result.status) || ''; }
    const inGroup = ['member', 'administrator', 'creator'].includes(st) || (st === 'restricted');
    if (inGroup) { out.push(`${r.name}: guruhda bor, xabar yuborilmadi.`); continue; }
    if (!groupLink(ch)) { out.push(`${r.name}: chellenjda guruh havolasi yo'q, xabar yuborilmadi.`); continue; }
    if (ch.group_chat) await tg(env, 'approveChatJoinRequest', { chat_id: ch.group_chat, user_id: r.user_id }).catch(() => null);
    const j = await tg(env, 'sendMessage', { chat_id: r.user_id, ...accessOkMsg(origin, ch, "to'lovingiz tasdiqlandi") }).catch(() => null);
    out.push(`${r.name}: ${st ? 'guruhda yo\'q' : 'guruhdaligini tekshirib bo\'lmadi'}, ${j && j.ok ? 'tugmali xabar qayta yuborildi' : 'xabar yetmadi'}.`);
  }
  if (env.ADMIN_ID) await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: '🤝 Guruhga kirish tugmasi tekshiruvi:\n' + (out.length ? out.join('\n') : "Kecha-bugun tasdiqlangan «Zarina» ismli ishtirokchi topilmadi.") }).catch(() => null);
  return out.length;
}
async function runBroadcasts(env, origin, nowSec) {
  if (!env.ADMIN_ID) return 0;
  const db = env.DB;
  await bcTable(db);
  for (const x of BROADCASTS) await db.prepare("INSERT OR IGNORE INTO broadcasts (k,text,status,created_at) VALUES (?,?,'draft',?)").bind(x.key, x.text, nowSec).run();
  await db.prepare('ALTER TABLE broadcasts ADD COLUMN aud TEXT').run().catch(() => null);
  await db.prepare('ALTER TABLE broadcasts ADD COLUMN image TEXT').run().catch(() => null);
  // 1-yanvar: egasining tahriridagi sarlavha qatorlarini olib tashlash va sovg'a kitoblar posterini qo'shish
  if (!(await db.prepare("SELECT v FROM app_meta WHERE k='free_fix_v1'").first().catch(() => null))) {
    const fb = await db.prepare("SELECT * FROM broadcasts WHERE k='bc-2027-01-01-free' AND status IN ('draft','sent_admin')").first();
    if (fb) {
      if (fb.admin_msg && fb.status === 'sent_admin') await tg(env, 'editMessageReplyMarkup', { chat_id: env.ADMIN_ID, message_id: fb.admin_msg, reply_markup: { inline_keyboard: [[{ text: '🔄 Rasm bilan yangilandi, pastda', callback_data: 'bc:x' }]] } }).catch(() => null);
      await db.prepare("UPDATE broadcasts SET text=?, image='/posts/02b-sovgalar.jpg', status='draft' WHERE id=?").bind(stripBcHeader(fb.text).slice(0, 1000), fb.id).run();
    }
    await db.prepare("INSERT INTO app_meta (k,v) VALUES ('free_fix_v1',?)").bind(String(nowSec)).run();
  }
  await db.prepare("INSERT OR IGNORE INTO broadcasts (k,text,status,created_at,aud) VALUES (?,?,'draft',?,'app')").bind(SORRY_KEY, SORRY_TEXT, nowSec).run();
  if (!(await db.prepare('SELECT 1 FROM broadcasts WHERE k=?').bind(FREE_KEY).first())) {
    const chF = await db.prepare("SELECT * FROM challenges WHERE open_join=1 AND (join_close IS NULL OR join_close>=?1) AND date(start, '+'||(days-1)||' days')>=?1 ORDER BY start LIMIT 1").bind(tashToday()).first().catch(() => null);
    if (chF) {
      // Shart talab qilgan eski eslatma qoralamalari endi eskirdi
      const olds = (await db.prepare("SELECT * FROM broadcasts WHERE k IN ('bc-2026-12-29-chellenj','bc-2026-12-30-nudge','bc-2026-12-30-nudge2') AND status IN ('draft','sent_admin')").all()).results;
      for (const o of olds) {
        await db.prepare("UPDATE broadcasts SET status='cancelled' WHERE id=?").bind(o.id).run();
        if (o.admin_msg) await tg(env, 'editMessageReplyMarkup', { chat_id: env.ADMIN_ID, message_id: o.admin_msg, reply_markup: { inline_keyboard: [[{ text: "❌ Eskirdi: endi kirish bepul", callback_data: 'bc:x' }]] } }).catch(() => null);
      }
      await db.prepare("INSERT OR IGNORE INTO broadcasts (k,text,status,created_at,aud,image) VALUES (?,?,'draft',?,?,'/posts/02b-sovgalar.jpg')").bind(FREE_KEY, freeText(chF), nowSec, 'ng:' + chF.id).run();
    }
  }
  if (!(await db.prepare('SELECT 1 FROM broadcasts WHERE k=?').bind(NUDGE_KEY).first())) {
    const ch = await ilChallenge(env);
    if (ch && ch.gated && (!ch.join_close || ch.join_close >= tashToday())) {
      const olds = (await db.prepare("SELECT * FROM broadcasts WHERE k IN ('bc-2026-12-29-chellenj','bc-2026-12-30-nudge') AND status IN ('draft','sent_admin')").all()).results;
      for (const o of olds) {
        await db.prepare("UPDATE broadcasts SET status='cancelled' WHERE id=?").bind(o.id).run();
        if (o.admin_msg) await tg(env, 'editMessageReplyMarkup', { chat_id: env.ADMIN_ID, message_id: o.admin_msg, reply_markup: { inline_keyboard: [[{ text: "❌ Yangi matn bilan almashtirildi", callback_data: 'bc:x' }]] } }).catch(() => null);
      }
      await db.prepare("INSERT OR IGNORE INTO broadcasts (k,text,status,created_at,aud) VALUES (?,?,'draft',?,?)").bind(NUDGE_KEY, nudgeText(ch), nowSec, 'nj:' + ch.id).run();
    }
  }
  const drafts = await db.prepare("SELECT * FROM broadcasts WHERE status='draft'").all();
  for (const b of drafts.results) await sendBcPreview(env, origin, b);
  const b = await db.prepare("SELECT * FROM broadcasts WHERE status='sending' ORDER BY id LIMIT 1").first();
  if (!b) return 0;
  let us, ngCh = null, ngLast = null, ngMore = false;
  if (audNg(b) !== null) {
    const r = await ngMembers(env, audNg(b), b.cursor || 0, 18);
    ngCh = r.ch; ngLast = r.last; ngMore = r.more; us = { results: r.ids.map((id) => ({ id })) };
  } else us = await db.prepare(`SELECT id FROM users WHERE id>?3 AND ${AUD_WHERE} ORDER BY id LIMIT 35`).bind(String(env.ADMIN_ID), audCh(b), b.cursor || 0).all();
  let sent = 0, failed = 0, blocked = 0, cur = b.cursor || 0, wait = false;
  for (const u of us.results) {
    const rm = ngCh ? { inline_keyboard: [...(groupLink(ngCh) ? [[{ text: '🤝 Guruhga kirish', url: groupLink(ngCh) }]] : []), [{ text: '🏁 Chellenj menyusi', callback_data: 'ch:m:0' }]] } : null;
    const j = b.image && rm && b.text.length <= 1024 ? await tg(env, 'sendPhoto', { chat_id: u.id, photo: /^https:/.test(b.image) ? b.image : origin + b.image, caption: b.text, reply_markup: rm }).catch(() => ({ ok: false })) : await tg(env, 'sendMessage', { chat_id: u.id, text: b.text, reply_markup: ngCh ? { inline_keyboard: [...(groupLink(ngCh) ? [[{ text: '🤝 Guruhga kirish', url: groupLink(ngCh) }]] : []), [{ text: '🏁 Chellenj menyusi', callback_data: 'ch:m:0' }]] } : audCh(b) !== null ? NJ_KB : b.aud === 'app' ? APP_KB(origin) : BC_KB(origin) }).catch(() => ({ ok: false }));
    if (j.ok) sent++;
    else if (j.error_code === 429) { wait = true; break; }
    else if (j.error_code === 403 || /blocked|deactivated|chat not found/i.test(j.description || '')) blocked++;
    else failed++;
    cur = u.id;
    // Har xabardan keyin joyni saqlaymiz: ish uzilsa, keyingi safar shu joydan davom etadi, hech kimga ikki marta bormaydi
    await db.prepare('UPDATE broadcasts SET cursor=? WHERE id=?').bind(cur, b.id).run();
    await new Promise((r) => setTimeout(r, 45));
  }
  if (ngCh && !wait) cur = Math.max(cur, ngLast || 0);
  const done = ngCh ? !wait && !ngMore : !wait && us.results.length < 35;
  await db.prepare('UPDATE broadcasts SET cursor=?, sent=sent+?, failed=failed+?, blocked=blocked+?, status=?, done_at=? WHERE id=?')
    .bind(cur, sent, failed, blocked, done ? 'done' : 'sending', done ? nowSec : null, b.id).run();
  if (done) {
    const r = await db.prepare('SELECT sent, failed, blocked FROM broadcasts WHERE id=?').bind(b.id).first();
    await tg(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: `📣 E'lon yuborildi: ${r.sent} kishiga yetdi.${r.blocked ? ` ${r.blocked} kishi botni bloklagan yoki o'chirgan.` : ''}${r.failed ? ` ${r.failed} tasiga xatolik sabab bormadi.` : ''}` }).catch(() => null);
  }
  return sent;
}
async function bcCallback(env, origin, q) {
  const g = /^bc:(go|no):(\d+)$/.exec(q.data || '');
  const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: text || '' });
  if (!g || String(q.from && q.from.id) !== String(env.ADMIN_ID)) { await ans(); return; }
  await bcTable(env.DB);
  const b = await env.DB.prepare('SELECT * FROM broadcasts WHERE id=?').bind(+g[2]).first();
  const done = (label) => tg(env, 'editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: label, callback_data: 'bc:x' }]] } });
  if (!b || !['draft', 'sent_admin'].includes(b.status)) { await ans(b && b.status === 'sending' ? 'Yuborilmoqda' : b ? 'Allaqachon yuborilgan yoki bekor qilingan' : 'Topilmadi'); return; }
  if (g[1] === 'no') { await env.DB.prepare("UPDATE broadcasts SET status='cancelled' WHERE id=?").bind(b.id).run(); await ans('Bekor qilindi'); await done('❌ Bekor qilindi'); return; }
  const lock = await env.DB.prepare("UPDATE broadcasts SET status='sending', started_at=? WHERE id=? AND status IN ('draft','sent_admin')").bind(now(), b.id).run();
  if (!lock.meta.changes) { await ans('Yuborilmoqda'); return; }
  await ans('Yuborish boshlandi'); await done('⏳ Yuborilmoqda: bir necha daqiqada hammaga yetadi');
}
// ---------- Admin: ishtirokchilar ro'yxati botda (/ishtirokchilar) ----------
const IL_PAGE = 15;
const isStaff = async (env, uid) => String(uid) === String(env.ADMIN_ID) || !!(await env.DB.prepare('SELECT 1 FROM admins WHERE user_id=?').bind(uid).first().catch(() => null));
const IL_ACCESS = { '': "🚫 kirish yo'q", 'rv:invite': "⏳ tasdiq kutmoqda: kanalga do'stlar", 'rv:ref': "⏳ tasdiq kutmoqda: chellenjga do'stlar", invite: "✅ kanalga do'stlar orqali", pay: '✅ depozit orqali', ref: "✅ chellenjga do'stlar orqali", admin: '✅ admin ochgan', open: '✅ ochiq' };
// Admin: chellenjga qo'shilish bosqichlari bo'yicha raqamlar (/raqamlar). Faqat o'qiydi.
async function funnelText(env, ch) {
  const db = env.DB, q = (sql, ...b) => db.prepare(sql).bind(...b).first().then((r) => (r ? r.k : 0));
  const since = Math.floor(Date.parse('2026-12-26T00:00:00Z') / 1000);
  const users = await q('SELECT COUNT(*) AS k FROM users');
  const usersNew = await q('SELECT COUNT(*) AS k FROM users WHERE created_at>=?', since);
  const active = await q('SELECT COUNT(*) AS k FROM users WHERE IFNULL(member_ok_at,0)>=?', now() - 3 * 86400);
  const everApp = await q('SELECT COUNT(*) AS k FROM users WHERE IFNULL(member_ok_at,0)>0');
  const rows = (await db.prepare(`SELECT m.user_id, IFNULL(m.access,'') AS access, m.book_id,
      (SELECT COUNT(*) FROM channel_joins j WHERE j.inviter=m.user_id AND j.left_at IS NULL) AS inv,
      (SELECT COUNT(*) FROM channel_invites ci WHERE ci.user_id=m.user_id) AS has_link,
      (SELECT COUNT(*) FROM challenge_refs r WHERE r.challenge_id=m.challenge_id AND r.inviter=m.user_id) AS refs_all,
      (SELECT COUNT(*) FROM challenge_refs r JOIN challenge_members m2 ON m2.challenge_id=r.challenge_id AND m2.user_id=r.user_id WHERE r.challenge_id=m.challenge_id AND r.inviter=m.user_id AND IFNULL(m2.access,'')<>'' AND m2.access NOT LIKE 'rv:%') AS refs_ok,
      (SELECT p.status FROM challenge_payments p WHERE p.challenge_id=m.challenge_id AND p.user_id=m.user_id) AS pay,
      (SELECT p.method FROM challenge_payments p WHERE p.challenge_id=m.challenge_id AND p.user_id=m.user_id) AS pay_m
      FROM challenge_members m WHERE m.challenge_id=?`).bind(ch.id).all()).results;
  const staffIds = new Set([String(env.ADMIN_ID), ...(await db.prepare('SELECT user_id FROM admins').all().catch(() => ({ results: [] }))).results.map((x) => String(x.user_id))]);
  const gI = ch.invite_goal || 10, gR = ch.ref_goal || 2;
  const granted = rows.filter((x) => isGranted(x.access));
  const notGr = rows.filter((x) => !isGranted(x.access));
  const cnt = (f) => rows.filter(f).length;
  const by = (k) => granted.filter((x) => x.access === k).length;
  let inGroup = 0, checked = 0;
  if (ch.group_chat) for (const x of granted.slice(0, 120)) {
    const j = await tg(env, 'getChatMember', { chat_id: ch.group_chat, user_id: x.user_id }).catch(() => null);
    checked++; if (j && j.ok && ['member', 'administrator', 'creator', 'restricted'].includes(j.result && j.result.status)) inGroup++;
  }
  const bucket = (arr, key, cuts) => cuts.map(([lo, hi, l]) => `${l}: ${arr.filter((x) => x[key] >= lo && x[key] <= hi).length}`).join(' · ');
  const invUsers = notGr.filter((x) => x.has_link || x.inv > 0);
  const refUsers = notGr.filter((x) => x.refs_all > 0);
  const L = [
    `📊 <b>Raqamlar</b> · ${escHtml(ch.title)}`, '',
    `👤 Bazadagi foydalanuvchilar (ilova yoki botga /start): ${users} (26-dekabrdan beri yangilari: ${usersNew})`,
    `📱 Ilovani kamida bir marta ochganlar: ${everApp} · oxirgi 3 kunda: ${active}`, '',
    `<b>Chellenj bosqichlari</b>`,
    `1️⃣ Chellenjga yozilgan (kitob tanlagan): ${rows.length}${staffIds.size ? ` (shundan admin/sherik: ${cnt((x) => staffIds.has(String(x.user_id)))})` : ''}`,
    `2️⃣ Shart ustida ishlayotganlar (kirish hali yo'q): ${notGr.length}`,
    `   • kanalga taklif havolasini olgan: ${invUsers.length}`,
    `   • depozit yuborgan, tekshiruvda: ${cnt((x) => x.pay === 'new' && !isGranted(x.access))} (karta: ${cnt((x) => x.pay === 'new' && x.pay_m === 'card' && !isGranted(x.access))}, naqd: ${cnt((x) => x.pay === 'new' && x.pay_m === 'cash' && !isGranted(x.access))})`,
    `   • depozit rad etilgan: ${cnt((x) => x.pay === 'no' && !isGranted(x.access))}`,
    `   • chellenjga do'st taklif qila boshlagan: ${refUsers.length}`,
    `   • hech qaysi yo'lni boshlamagan: ${notGr.filter((x) => !x.has_link && !x.inv && !x.refs_all && !x.pay && !String(x.access).startsWith('rv:')).length}`,
    `3️⃣ «Bajarildi» bosib, tasdiq kutayotganlar: ${cnt((x) => String(x.access).startsWith('rv:'))}`,
    `✅ Kirishi ochilganlar: ${granted.length} (taklif: ${by('invite')}, depozit: ${by('pay')}, do'stlar: ${by('ref')}, admin ochgan: ${by('admin')})`,
    `4️⃣ Guruhda: ${ch.group_chat ? `${inGroup} / ${checked}` : "guruh botga ulanmagan, tekshirib bo'lmadi"}`, '',
    `<b>Kanalga taklif (kirishi yo'qlar, maqsad ${gI})</b>`,
    invUsers.length ? bucket(invUsers, 'inv', [[0, 0, '0 ta'], [1, 4, '1–4'], [5, gI - 1, `5–${gI - 1}`], [gI, 1e9, `${gI}+`]]) : "Hech kim boshlamagan",
    `<b>Chellenjga do'st (maqsad ${gR})</b>`,
    refUsers.length ? bucket(refUsers, 'refs_all', [[1, gR - 1, `1–${gR - 1} ta`], [gR, 1e9, `${gR}+ ta`]]) + ` (do'stlari kirish olganlari hisoblanadi)` : "Hech kim boshlamagan",
  ];
  L.push('', await remReport(db, tashToday()));
  return L.join('\n');
}
async function ilChallenge(env, id) {
  const q = `SELECT c.*, date(c.start, '+'||(c.days-1)||' days') AS end_day FROM challenges c`;
  if (id) return env.DB.prepare(q + ' WHERE c.id=?').bind(id).first();
  return (await env.DB.prepare(q + ` WHERE date(c.start, '+'||(c.days-1)||' days')>=? ORDER BY c.start LIMIT 1`).bind(tashToday()).first())
    || env.DB.prepare(q + ' ORDER BY c.id DESC LIMIT 1').first();
}
async function ilRender(env, ch, page, owner) {
  const db = env.DB;
  const r = await db.prepare(`SELECT m.user_id, m.access, u.name, u.username,
      (SELECT COUNT(*) FROM channel_joins j WHERE j.inviter=m.user_id AND j.left_at IS NULL) AS invites,
      (SELECT COUNT(*) FROM challenge_refs r JOIN challenge_members m2 ON m2.challenge_id=r.challenge_id AND m2.user_id=r.user_id WHERE r.challenge_id=m.challenge_id AND r.inviter=m.user_id AND IFNULL(m2.access,'')<>'' AND m2.access NOT LIKE 'rv:%') AS refs,
      (SELECT p.status FROM challenge_payments p WHERE p.challenge_id=m.challenge_id AND p.user_id=m.user_id) AS pay
      FROM challenge_members m JOIN users u ON u.id=m.user_id WHERE m.challenge_id=?`).bind(ch.id).all();
  const rank = (x) => (String(x.access || '').startsWith('rv:') || x.pay === 'new' ? 0 : !x.access ? 1 : 2);
  const rows = r.results.map((x) => ({ ...x, access: ch.gated ? (x.access || '') : 'open' })).sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
  const gI = ch.invite_goal || 10, gR = ch.ref_goal || 2;
  const wait = rows.filter((x) => String(x.access).startsWith('rv:')).length, payw = rows.filter((x) => x.pay === 'new' && !isGranted(x.access)).length;
  const ok = rows.filter((x) => isGranted(x.access)).length;
  const pages = Math.max(1, Math.ceil(rows.length / IL_PAGE)); page = Math.min(Math.max(0, page), pages - 1);
  const slice = rows.slice(page * IL_PAGE, (page + 1) * IL_PAGE);
  const lines = [`📊 <b>Ishtirokchilar</b> · ${escHtml(ch.title)}`,
    `Jami: ${rows.length} · kirgan: ${ok} · tasdiq kutmoqda: ${wait}${payw ? ` · depozit tekshiruvda: ${payw}` : ''} · kirish yo'q: ${rows.length - ok - wait}`, ''];
  slice.forEach((x, i) => {
    const st = IL_ACCESS[x.access] || x.access;
    lines.push(`${page * IL_PAGE + i + 1}. <b>${escHtml(x.name)}</b>${x.username ? ' @' + escHtml(x.username) : ''}`,
      `   ${st}${x.pay === 'new' && !isGranted(x.access) ? ' · 💳 depozit tekshiruvda' : ''}${ch.gated ? ` · 🔗 ${x.invites}/${gI} · 👥 ${x.refs}/${gR}` : ''}`);
  });
  if (!rows.length) lines.push("Hali hech kim qo'shilmagan.");
  if (payw && owner) lines.push('', "💳 Depozit cheklarini ilovada chellenj sahifasida ko'rib tasdiqlaysiz.");
  const kb = [];
  if (owner) for (const x of slice.filter((y) => String(y.access).startsWith('rv:'))) kb.push([{ text: `✅ ${String(x.name).slice(0, 24)}`, callback_data: `il:ok:${ch.id}:${x.user_id}:${page}` }, { text: '❌ Rad etish', callback_data: `il:no:${ch.id}:${x.user_id}:${page}` }]);
  const nav = [];
  if (page > 0) nav.push({ text: '◀️', callback_data: `il:p:${ch.id}:${page - 1}` });
  if (pages > 1) nav.push({ text: `${page + 1} / ${pages}`, callback_data: `il:p:${ch.id}:${page}` });
  if (page < pages - 1) nav.push({ text: '▶️', callback_data: `il:p:${ch.id}:${page + 1}` });
  if (nav.length) kb.push(nav);
  kb.push([{ text: '🔄 Yangilash', callback_data: `il:p:${ch.id}:${page}` }]);
  return { text: lines.join('\n').slice(0, 4000), kb };
}
async function ilSend(env, chatId, ch, page, owner, editId) {
  const v = await ilRender(env, ch, page, owner);
  const body = { chat_id: chatId, text: v.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: v.kb } };
  if (editId) { const j = await tg(env, 'editMessageText', { ...body, message_id: editId }); if (j.ok || /not modified/i.test(j.description || '')) return j; }
  return tg(env, 'sendMessage', body);
}
async function ilCallback(env, origin, q) {
  const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: text || '' });
  const uid = q.from && q.from.id;
  if (!uid || !(await isStaff(env, uid))) { await ans(); return; }
  const owner = String(uid) === String(env.ADMIN_ID);
  let g = /^il:p:(\d+):(\d+)$/.exec(q.data || ''), page = 0, ch;
  if (g) { ch = await ilChallenge(env, +g[1]); page = +g[2]; await ans(); }
  else {
    g = /^il:(ok|no):(\d+):(\d+):(\d+)$/.exec(q.data || '');
    if (!g || !owner) { await ans(g ? 'Faqat kanal egasi tasdiqlaydi' : ''); return; }
    const r = await decideAccess(env, origin, +g[2], +g[3], g[1] === 'ok');
    await ans(!r.ok ? 'Ishtirokchi topilmadi' : g[1] === 'ok' ? 'Tasdiqlandi' : 'Rad etildi');
    ch = await ilChallenge(env, +g[2]); page = +g[4];
  }
  if (ch) await ilSend(env, q.message.chat.id, ch, page, owner, q.message.message_id);
}
async function botWebhook(request, env) {
  if (request.headers.get('x-telegram-bot-api-secret-token') !== (await webhookSecret(env))) return new Response('no', { status: 401 });
  let up;
  try { up = await request.json(); } catch { return new Response('ok'); }
  if (up.callback_query && /^ga:/.test(up.callback_query.data || '')) {
    const q = up.callback_query, g = /^ga:(ok|no):(\d+):(\d+)$/.exec(q.data);
    const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text });
    if (!g || String(q.from && q.from.id) !== String(env.ADMIN_ID)) { await ans(''); return new Response('ok'); }
    const r = await decideAccess(env, new URL(request.url).origin, +g[2], +g[3], g[1] === 'ok');
    await ans(!r.ok ? 'Ishtirokchi topilmadi' : g[1] === 'ok' ? 'Tasdiqlandi' : 'Rad etildi');
    await tg(env, 'editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: g[1] === 'ok' ? '✅ Tasdiqlandi' : '❌ Rad etildi', callback_data: 'cp:x' }]] } }).catch(() => null);
    return new Response('ok');
  }
  // Guruhga qo'shilish so'rovi: faqat ilovada tasdiqlangan ishtirokchilarni qabul qilamiz
  if (up.chat_join_request) {
    const jr = up.chat_join_request, chatId = jr.chat && jr.chat.id, uid = jr.from && jr.from.id;
    const ch = chatId ? await env.DB.prepare('SELECT * FROM challenges WHERE group_chat=? ORDER BY id DESC LIMIT 1').bind(chatId).first() : null;
    if (!ch || !uid) return new Response('ok');
    const m = await env.DB.prepare('SELECT access FROM challenge_members WHERE challenge_id=? AND user_id=?').bind(ch.id, uid).first();
    const staff = String(uid) === String(env.ADMIN_ID) || !!(await env.DB.prepare('SELECT 1 FROM admins WHERE user_id=?').bind(uid).first().catch(() => null));
    const dm = jr.user_chat_id || uid;
    if (staff || (m && (!ch.gated || ch.open_join || isGranted(m.access)))) {
      await tg(env, 'approveChatJoinRequest', { chat_id: chatId, user_id: uid });
      await tg(env, 'sendMessage', { chat_id: dm, text: `🤝 «${ch.title}» guruhiga xush kelibsiz! Har kuni kundaligingizni ilovada yozib, dalil kartasini shu guruhga ulashasiz.` }).catch(() => null);
    } else {
      await tg(env, 'declineChatJoinRequest', { chat_id: chatId, user_id: uid });
      const why = !m ? "Avval ilovada chellenjga qo'shiling" : String(m.access || '').startsWith('rv:') ? "So'rovingiz admin tasdig'ini kutyapti, tasdiqlangach shu havola orqali qayta so'rov yuboring" : "Avval ilovada 3 shartdan birini bajarib, «Bajarildi»ni bosing";
      await tg(env, 'sendMessage', { chat_id: dm, text: `Guruhga hozircha qo'shib bo'lmadi. ${why}.`, reply_markup: { inline_keyboard: [[{ text: '📲 Ilovani ochish', web_app: { url: new URL(request.url).origin + '/' } }]] } }).catch(() => null);
    }
    return new Response('ok');
  }
  if (up.callback_query && /^il:/.test(up.callback_query.data || '')) {
    await ilCallback(env, new URL(request.url).origin, up.callback_query);
    return new Response('ok');
  }
  if (up.callback_query && /^rd:/.test(up.callback_query.data || '')) {
    const q = up.callback_query, g = /^rd:(\d+|x):(\d{4}-\d{2}-\d{2})$/.exec(q.data || ''), uid = q.from && q.from.id;
    const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: text || '' }).catch(() => null);
    if (!g || !uid) { await ans(); return new Response('ok'); }
    if (g[1] === 'x') {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
      await env.DB.prepare('INSERT INTO app_meta (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(RDW(uid), g[2] + ':' + now()).run();
      await ans(); await tg(env, 'sendMessage', { chat_id: uid, text: "Bugun necha bet o'qidingiz? Faqat raqam yozing, masalan: 15" }).catch(() => null);
      return new Response('ok');
    }
    const r = await rdLog(env, uid, g[2], Math.min(+g[1], 2000));
    await ans(r.ok ? 'Belgilandi' : '');
    if (r.ok && q.message) await tg(env, 'editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: `✅ ${r.pages} bet belgilandi`, callback_data: 'rd:done' }], [{ text: "📚 O'rganganlarimni ochish", web_app: { url: new URL(request.url).origin + '/' } }]] } }).catch(() => null);
    await tg(env, 'sendMessage', { chat_id: uid, text: rdDoneText(r) }).catch(() => null);
    return new Response('ok');
  }
  if (up.callback_query && /^bc:/.test(up.callback_query.data || '')) {
    await bcCallback(env, new URL(request.url).origin, up.callback_query);
    return new Response('ok');
  }
  if (up.callback_query && /^ch:/.test(up.callback_query.data || '')) {
    await botChallengeCallback(env, new URL(request.url).origin, up.callback_query);
    return new Response('ok');
  }
  if (up.callback_query) {
    const q = up.callback_query, mm = /^cp:(ok|no|now|at):(\d{4}-\d{2}-\d{2}(?:-\d{1,2})?)(?::(\d{4}))?$/.exec(q.data || '');
    const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text });
    if (!mm || String(q.from && q.from.id) !== String(env.ADMIN_ID)) { await ans(''); return new Response('ok'); }
    const p = await env.DB.prepare('SELECT * FROM channel_posts WHERE day=?').bind(mm[2]).first();
    if (!p) { await ans('Post topilmadi'); return new Response('ok'); }
    const origin = new URL(request.url).origin;
    const done = (label) => tg(env, 'editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: label, callback_data: 'cp:x' }]] } });
    if (p.status === 'posted') { await ans('Bu post allaqachon kanalga chiqqan'); await done('✅ Kanalga chiqqan'); return new Response('ok'); }
    if (mm[1] === 'no') { await env.DB.prepare("UPDATE channel_posts SET status='cancelled' WHERE day=?").bind(p.day).run(); await ans('Bekor qilindi'); await done('❌ Bekor qilindi'); return new Response('ok'); }
    if (mm[1] === 'at') {
      const at = nextTashkent(mm[3] || '');
      if (!at) { await ans('Vaqt noto\'g\'ri'); return new Response('ok'); }
      await env.DB.prepare("UPDATE channel_posts SET status='approved', post_at=? WHERE day=? AND status<>'posted'").bind(at, p.day).run();
      await ans('Tasdiqlandi: ' + tashkentLabel(at) + ' da chiqadi'); await done('⏰ ' + tashkentLabel(at) + ' da chiqadi');
      return new Response('ok');
    }
    if (mm[1] === 'ok' && p.post_at && p.post_at > now()) {
      await env.DB.prepare("UPDATE channel_posts SET status='approved' WHERE day=? AND status<>'posted'").bind(p.day).run();
      const hh = new Date((p.post_at + 300 * 60) * 1000).toISOString().slice(11, 16);
      await ans('Tasdiqlandi, soat ' + hh + ' da chiqadi'); await done('⏰ Tasdiqlandi, ' + hh + ' da chiqadi');
      return new Response('ok');
    }
    const j = await publishPost(env, origin, p);
    if (!j.ok) { await ans(j.description === 'already' ? 'Allaqachon yuborilgan' : 'Kanalga chiqmadi, sababi botda yozildi'); return new Response('ok'); }
    await ans('Kanalga yuborildi'); await done('✅ Kanalga yuborildi');
    return new Response('ok');
  }
  if (up.chat_member) {
    const cm = up.chat_member, st = cm.new_chat_member && cm.new_chat_member.status, nu = cm.new_chat_member && cm.new_chat_member.user, uid = nu && nu.id;
    // Faqat kanalimizdagi o'zgarishlar (guruhdan chiqish kanal hisobiga ta'sir qilmasin)
    const chan = String(channelId(env)), chat = cm.chat || {};
    const isChannel = chan.startsWith('@') ? ('@' + (chat.username || '')).toLowerCase() === chan.toLowerCase() : String(chat.id) === chan;
    if (!isChannel || !uid) return new Response('ok');
    const nm = cm.invite_link && /^ilm_u(\d+)$/.exec(cm.invite_link.name || '');
    const goalRow = await env.DB.prepare('SELECT invite_goal FROM challenges WHERE gated=1 ORDER BY id DESC LIMIT 1').first().catch(() => null);
    const goal = (goalRow && goalRow.invite_goal) || 10;
    const who = escHtml([nu.first_name, nu.last_name].filter(Boolean).join(' ') || (nu.username ? '@' + nu.username : "Do'stingiz"));
    const tell = async (inviter, head) => {
      const k = await env.DB.prepare('SELECT COUNT(*) AS k FROM channel_joins WHERE inviter=? AND left_at IS NULL').bind(inviter).first();
      const n = k ? k.k : 0, left = Math.max(0, goal - n);
      const tail = left ? `Yana <b>${left}</b> ta do'st qoldi.` : `✅ Shart bajarildi! Ilovada chellenj sahifasida «Bajarildi» tugmasini bosing.`;
      await tg(env, 'sendMessage', { chat_id: inviter, parse_mode: 'HTML', text: `${head}\nTaklif qilganlaringiz: <b>${n} / ${goal}</b>. ${tail}`,
        reply_markup: { inline_keyboard: [[{ text: '📲 Ilovani ochish', web_app: { url: new URL(request.url).origin + '/' } }]] } }).catch(() => null);
    };
    if ((st === 'member' || st === 'restricted') && nm && +nm[1] !== uid) {
      const inviter = +nm[1];
      const old = await env.DB.prepare('SELECT inviter, left_at FROM channel_joins WHERE user_id=?').bind(uid).first();
      await env.DB.prepare('INSERT INTO channel_joins (user_id,inviter,joined_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET left_at=NULL').bind(uid, inviter, now()).run();
      const cnt = old ? old.inviter : inviter;   // birinchi taklif qilgan hisoblanadi
      if (!old || old.left_at) await tell(cnt, `🎉 ${who} sizning havolangiz orqali kanalga qo'shildi.`);
    } else if (st === 'left' || st === 'kicked') {
      const old = await env.DB.prepare('SELECT inviter FROM channel_joins WHERE user_id=? AND left_at IS NULL').bind(uid).first();
      await env.DB.prepare('UPDATE channel_joins SET left_at=? WHERE user_id=?').bind(now(), uid).run();
      if (old) await tell(old.inviter, `😕 ${who} kanaldan chiqib ketdi, u hisobdan olindi.`);
    }
    return new Response('ok');
  }
  const m = up.message;
  const media = m && m.chat && m.chat.type === 'private' && (m.voice || m.audio);
  if (media && m.from) {
    const en = (m.from.language_code || '').startsWith('en');
    const url = new URL(request.url).origin + '/';
    const known = await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(m.from.id).first();
    if (!known) return new Response('ok');
    if ((media.duration || 0) > MAX_VOICE_SEC) {
      await tg(env, 'sendMessage', { chat_id: m.chat.id, text: en ? 'Please keep voice summaries under 2 minutes.' : "Ovozli xulosa 2 daqiqadan oshmasin, iltimos." });
      return new Response('ok');
    }
    await env.DB.prepare('INSERT INTO pending_voice (user_id,file_id,sec,created_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET file_id=excluded.file_id, sec=excluded.sec, created_at=excluded.created_at')
      .bind(m.from.id, (m.voice ? 'voice:' : 'audio:') + media.file_id, media.duration || 0, now()).run();
    await tg(env, 'sendMessage', {
      chat_id: m.chat.id,
      text: en ? '🎙 Got it. Open the app and tap "Attach voice" under the book or video it belongs to.'
        : "🎙 Ovoz qabul qilindi. Ilovani oching va kerakli kitob yoki video ostida «Ovozni biriktirish» tugmasini bosing.",
      reply_markup: { inline_keyboard: [[{ text: en ? '📚 Open the app' : '📚 Ilovani ochish', web_app: { url } }]] },
    });
    return new Response('ok');
  }
  // Admin bot ichida postni tahrirlaydi: qoralama xabariga javob qilib yangi matn, rasm yoki vaqt yuboradi
  if (m && m.chat && m.chat.type === 'private' && m.reply_to_message && String(m.from && m.from.id) === String(env.ADMIN_ID)) {
    const rid = m.reply_to_message.message_id;
    if (typeof m.text === 'string' && m.text.trim()) {
      await bcTable(env.DB);
      const b = await env.DB.prepare("SELECT * FROM broadcasts WHERE status='sent_admin' AND admin_msg IN (?,?) ORDER BY id DESC LIMIT 1").bind(rid, rid - 1).first();
      if (b) {
        await env.DB.prepare("UPDATE broadcasts SET text=?, status='draft' WHERE id=?").bind(stripBcHeader(m.text).slice(0, b.image ? 1000 : 3500), b.id).run();
        if (b.admin_msg) await tg(env, 'editMessageReplyMarkup', { chat_id: m.chat.id, message_id: b.admin_msg, reply_markup: { inline_keyboard: [[{ text: '✏️ Tahrirlandi, yangisi pastda', callback_data: 'bc:x' }]] } }).catch(() => null);
        const nb = await env.DB.prepare('SELECT * FROM broadcasts WHERE id=?').bind(b.id).first();
        await sendBcPreview(env, new URL(request.url).origin, nb);
        return new Response('ok');
      }
    }
    const p = await env.DB.prepare("SELECT * FROM channel_posts WHERE admin_msg=? AND status<>'posted' ORDER BY updated_at DESC LIMIT 1").bind(rid).first()
      || await env.DB.prepare("SELECT * FROM channel_posts WHERE admin_msg=? AND status<>'posted' ORDER BY updated_at DESC LIMIT 1").bind(rid - 1).first();
    if (p) {
      const origin = new URL(request.url).origin, txt = typeof m.text === 'string' ? m.text.trim() : '';
      const tm = /^(\d{1,2})[:.](\d{2})$/.exec(txt);
      if (tm) {
        const at = nextTashkent(tm[1].padStart(2, '0') + tm[2]);
        if (!at) { await tg(env, 'sendMessage', { chat_id: m.chat.id, text: "Vaqt noto'g'ri. Masalan: 14:30" }); return new Response('ok'); }
        await env.DB.prepare("UPDATE channel_posts SET status='approved', post_at=? WHERE day=?").bind(at, p.day).run();
        await tg(env, 'sendMessage', { chat_id: m.chat.id, text: `⏰ Tasdiqlandi: ${tashkentLabel(at)} da kanalga chiqadi.` });
        return new Response('ok');
      }
      const ph = m.photo && m.photo.length ? m.photo[m.photo.length - 1].file_id : null;
      const fmt = ph ? (m.caption ? entitiesToHtml(m.caption, m.caption_entities) : null) : entitiesToHtml(m.text || '', m.entities);
      const newText = fmt ? fmt.trim() : ph ? (typeof m.caption === 'string' && m.caption.trim() ? m.caption.trim() : p.text) : txt;
      if (!newText) return new Response('ok');
      await env.DB.prepare("UPDATE channel_posts SET text=?, photo_id=COALESCE(?, photo_id), status='draft', updated_at=? WHERE day=?").bind(newText.slice(0, fmt ? 3000 : 1000), ph, now(), p.day).run();
      if (p.admin_msg) await tg(env, 'editMessageReplyMarkup', { chat_id: m.chat.id, message_id: p.admin_msg, reply_markup: { inline_keyboard: [[{ text: '✏️ Tahrirlandi, yangisi pastda', callback_data: 'cp:x' }]] } }).catch(() => null);
      const np = await env.DB.prepare('SELECT * FROM channel_posts WHERE day=?').bind(p.day).first();
      await sendPostPreview(env, origin, np);
      return new Response('ok');
    }
  }
  if (m && m.chat && m.chat.type === 'private' && m.from && m.photo && m.photo.length && (await botReceiptPhoto(env, m))) return new Response('ok');
  if (m && m.chat && (m.chat.type === 'group' || m.chat.type === 'supergroup') && typeof m.text === 'string' && /^\/ulash(@\w+)?\b/.test(m.text)) {
    if (String(m.from && m.from.id) !== String(env.ADMIN_ID)) return new Response('ok');
    const today = isoDay(new Date((now() + 300 * 60) * 1000));
    const r = await env.DB.prepare(`UPDATE challenges SET group_chat=? WHERE IFNULL(group_url,'')<>'' AND date(start, '+'||(days-1)||' days')>=?`).bind(m.chat.id, today).run();
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: r.meta.changes ? "✅ Guruh chellenjga ulandi. Kunlik statistika admin yoqqandan keyin shu yerga chiqadi." : "Ulanadigan chellenj topilmadi: chellenj sahifasida guruh havolasi bo'lishi kerak." });
    return new Response('ok');
  }
  const sr = m && m.chat && m.chat.type === 'private' && typeof m.text === 'string' && /^\/start r(\d+)_(\d+)\b/.exec(m.text);
  if (sr && m.from && +sr[2] !== m.from.id) {
    await env.DB.prepare('INSERT OR IGNORE INTO challenge_refs (user_id,challenge_id,inviter,created_at) VALUES (?,?,?,?)').bind(m.from.id, +sr[1], +sr[2], now()).run();
  }
  // Eski marafon botining pastki tugmalari bosilsa ham shu yerga keladi
  const oldBtn = m && m.chat && m.chat.type === 'private' && typeof m.text === 'string' && /Holatim|Guruhga kirish|Do.stlarga ulashish|^Menyu|^Menu/i.test(m.text);
  if (m && m.chat && m.chat.type === 'private' && m.from && typeof m.text === 'string' && !m.reply_to_message && /^\s*\d{1,4}\s*(bet)?\s*$/i.test(m.text)) {
    const w = await env.DB.prepare('SELECT v FROM app_meta WHERE k=?').bind(RDW(m.from.id)).first().catch(() => null);
    const [wd, wt] = w ? String(w.v).split(':') : [];
    if (wd && now() - +wt < 2 * 3600) {
      await env.DB.prepare('DELETE FROM app_meta WHERE k=?').bind(RDW(m.from.id)).run();
      const pages = Math.min(parseInt(m.text, 10) || 0, 2000);
      if (pages > 0) { const r = await rdLog(env, m.from.id, wd, pages); await tg(env, 'sendMessage', { chat_id: m.chat.id, text: rdDoneText(r) }).catch(() => null); }
      return new Response('ok');
    }
  }
  // Egasi: kutib turgan e'lon qoralamalarini hozir qayta ko'rsatish
  if (m && m.chat && m.chat.type === 'private' && m.from && typeof m.text === 'string' && /^\/qoralama\b/i.test(m.text) && String(m.from.id) === String(env.ADMIN_ID)) {
    await bcTable(env.DB);
    await env.DB.prepare('ALTER TABLE broadcasts ADD COLUMN image TEXT').run().catch(() => null);
    const rows = (await env.DB.prepare("SELECT * FROM broadcasts WHERE status IN ('draft','sent_admin') ORDER BY id").all()).results;
    if (!rows.length) await tg(env, 'sendMessage', { chat_id: m.chat.id, text: "Kutib turgan qoralama yo'q." });
    for (const b of rows) {
      if (b.admin_msg) await tg(env, 'editMessageReplyMarkup', { chat_id: m.chat.id, message_id: b.admin_msg, reply_markup: { inline_keyboard: [[{ text: '🔄 Qayta yuborildi, pastda', callback_data: 'bc:x' }]] } }).catch(() => null);
      await sendBcPreview(env, new URL(request.url).origin, b);
    }
    return new Response('ok');
  }
  if (m && m.chat && m.chat.type === 'private' && m.from && typeof m.text === 'string' && /^\/raqamlar\b/i.test(m.text)) {
    if (!(await isStaff(env, m.from.id))) return new Response('ok');
    const ch = await ilChallenge(env);
    await tg(env, 'sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: ch ? await funnelText(env, ch) : 'Hali chellenj yaratilmagan.' });
    return new Response('ok');
  }
  if (m && m.chat && m.chat.type === 'private' && m.from && typeof m.text === 'string' && /^\/ishtirokchilar\b/i.test(m.text)) {
    if (!(await isStaff(env, m.from.id))) return new Response('ok');
    const ch = await ilChallenge(env);
    if (ch) await ilSend(env, m.chat.id, ch, 0, String(m.from.id) === String(env.ADMIN_ID));
    else await tg(env, 'sendMessage', { chat_id: m.chat.id, text: 'Hali chellenj yaratilmagan.' });
    return new Response('ok');
  }
  if (m && m.chat && m.chat.type === 'private' && m.from && typeof m.text === 'string' && /^(\/chellenj\b|\/challenge\b|🏁|\/start chellenj\b)/i.test(m.text)) {
    await botUpsertUser(env, m.from);
    const ch = await botChallenge(env);
    if (ch) await sendChMenu(env, new URL(request.url).origin, m.chat.id, ch, m.from.id);
    else await tg(env, 'sendMessage', { chat_id: m.chat.id, text: "Hozircha ochiq chellenj yo'q. Yangisi e'lon qilinganda kanalda xabar beramiz." });
    return new Response('ok');
  }
  if (m && m.chat && m.chat.type === 'private' && typeof m.text === 'string' && (/^\/(start|app)\b/.test(m.text) || oldBtn)) {
    const url = new URL(request.url).origin + '/';
    const en = (m.from?.language_code || '').startsWith('en');
    const chNow = await botChallenge(env).catch(() => null);
    if (m.from) await botUpsertUser(env, m.from).catch(() => null);
    // Eski pastki tugmalar panelini olib tashlaymiz
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: en ? "Welcome to Ilm yo'lida!" : "Ilm yo'lida ilovasiga xush kelibsiz!", reply_markup: { remove_keyboard: true } }).catch(() => null);
    await tg(env, 'sendMessage', {
      chat_id: m.chat.id,
      text: en ? 'Read, listen, take notes and share them. The challenge, your books and videos are all in the app: tap the button below.'
        : "O'qing, tinglang, yozib boring va ulashing. Chellenj, kitoblaringiz va videolaringiz hammasi ilovada: pastdagi tugmani bosing.",
      reply_markup: { inline_keyboard: [[{ text: en ? '📚 Open the app' : '📚 Ilovani ochish', web_app: { url } }], ...(chNow ? [[{ text: en ? '🏁 Join the challenge' : "🏁 Chellenjga qo'shilish", callback_data: 'ch:m:' + chNow.id }]] : [])] },
    });
    // Chellenj havolasi orqali kelgan bo'lsa, shartlar darhol ko'rsatiladi
    if (chNow && sr) { await botUpsertUser(env, m.from); await sendChMenu(env, new URL(request.url).origin, m.chat.id, chNow, m.from.id); }
  }
  return new Response('ok');
}

// ---------- Kirish nuqtasi ----------
export async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  if (!env.DB || !env.BOT_TOKEN) return err('server_not_configured', 500);
  if (path === '/bot' && request.method === 'POST') { await ensureReactCol(env.DB); return botWebhook(request, env); }
  if (path === '/cron' && request.method === 'POST') {
    if (!env.CRON_SECRET || env.CRON_SECRET.length < 16 || request.headers.get('x-cron-key') !== env.CRON_SECRET) return err('forbidden', 403);
    return json(await runCron(env, url.origin));
  }
  const sh = path.match(/^\/share\/([a-f0-9]{32})\.jpg$/);
  if (sh && request.method === 'GET') return shareImage(env, sh[1]);
  const route = routes.find((r) => r.method === request.method && r.re.test(path));
  if (!route) return err('not_found', 404);
  const a = await auth(request, env);
  if (a.res) return a.res;
  const m = path.match(route.re), p = {};
  route.keys.forEach((k, i) => { p[k] = int(m[i + 1]); });
  let body = {};
  if (request.method !== 'GET') {
    try { body = (await request.json()) || {}; } catch { body = {}; }
  }
  try {
    await ensureReactCol(env.DB);
    return await route.fn({ env, request, url, p, body, user: a.user, isAdmin: a.isAdmin, isOwner: a.isOwner, perms: a.perms, today: clientDay(request) });
  } catch (e) {
    console.error(e);
    return err('server', 500);
  }
}
