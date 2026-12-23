// Ilm yo'lida — Telegram mini ilovasi (front end)
(() => {
'use strict';
const TG = window.Telegram && window.Telegram.WebApp;
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const localDay = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const addDays = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fmtTs = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(x); };
const CHANNEL_URL = 'https://t.me/ilmm_yolida';
const BOT_URL = 'https://t.me/ilmm_yolidabot';

// ---------- Tarjimalar (O'zbek lotin / English) ----------
const T = {
  tagline: ["Tingla, o'qi, yoz, ulash", 'Listen, read, write, share'],
  st_streak: ['kun ketma-ket', 'day streak'], st_books: ['kitob tugatildi', 'books finished'], st_notes: ['yozuv', 'notes'],
  tab_feed: ['Lenta', 'Feed'], tab_mine: ["O'rganganlarim", 'My learnings'], tab_ch: ['Chellenj', 'Challenges'], tab_me: ['Profil', 'Profile'],
  feed_following: ['Obunalarim', 'Following'], feed_all: ['Hammasi', 'Everyone'],
  feed_empty: ["Hali hech narsa yo'q. \"Hammasi\" bo'limida a'zolar yozuvlarini ko'ring va yoqqanlariga obuna bo'ling.", 'Nothing yet. Open "Everyone" to see members\' notes and follow the ones you like.'],
  more: ["Yana ko'rsatish", 'Show more'],
  k_q: ['Iqtibos', 'Quote'], k_s: ['Xulosa', 'Summary'], k_n: ['Eslatma', 'Note'],
  page: ['{0}-bet', 'p. {0}'],
  send_ch: ['Kanalga uzatish', 'Send to channel'], sent_ch: ['Kanalga yuborildi', 'Sent to channel'], no_consent: ["Muallif rozilik bermagan", "Author hasn't consented"],
  send_ok: ['Kanalga yuborildi', 'Sent to the channel'], confirm_send: ["Bu yozuv muallif nomi bilan kanalga chiqadi. Yuboraymi?", "This note will be posted to the channel under the author's name. Send it?"],
  comments: ['Izohlar {0}', 'Comments {0}'], write_comment: ['Izoh yozing', 'Write a comment'], send: ['Yuborish', 'Send'],
  del: ["O'chirish", 'Delete'], confirm_del: ["O'chirilsinmi?", 'Delete this?'], confirm_del_book: ["Kitob va undagi barcha yozuvlar o'chiriladi. Davom etaymi?", 'The book and all its notes will be deleted. Continue?'],
  confirm_del_vid: ["Video va undagi barcha yozuvlar o'chiriladi. Davom etaymi?", 'The video and all its notes will be deleted. Continue?'],
  read_today: ["Bugun o'qidingizmi?", 'Did you read today?'], pages_q: ['Necha bet?', 'How many pages?'], log: ['Belgilash', 'Log'], update: ['Yangilash', 'Update'],
  today: ['Bugun', 'Today'], yesterday: ['Kecha', 'Yesterday'], read_n: ["Bugun {0} bet o'qidingiz.", 'You read {0} pages today.'], streak_n: ['{0} kun', '{0} days'],
  read_ok: ["Zo'r! Ketma-ket: {0} kun", 'Great! Streak: {0} days'], need_pages: ["Necha bet o'qiganingizni yozing", 'Enter how many pages you read'],
  add_book: ["Kitob qo'shish", 'Add a book'], book_title: ['Kitob nomi', 'Book title'], author: ['Muallif', 'Author'], cover: ['Muqova rasmi (ixtiyoriy)', 'Cover image (optional)'],
  add: ["Qo'shish", 'Add'], need_title: ['Kitob nomini yozing', 'Enter the book title'], write: ['Yozish', 'Write'], finished: ['Tugatdim', 'Finished'], reread: ["Qayta o'qiyapman", 'Reading again'],
  st_reading: ["o'qiyapman", 'reading'], st_done: ['tugatdim', 'finished'], no_books: ["Hali kitob yo'q. Birinchi kitobingizni qo'shing.", 'No books yet. Add your first one.'],
  write_here: ['Yozing...', 'Write...'], page_opt: ['Bet (ixtiyoriy)', 'Page (optional)'], share_prof: ['Profilimda ulashish', 'Share on my profile'], save: ['Saqlash', 'Save'], cancel: ['Bekor', 'Cancel'],
  pub: ['Ochiq ✓', 'Public ✓'], priv: ['Shaxsiy', 'Private'], poster: ['Poster', 'Poster'], saved: ["O'rganganlarimga saqlandi", 'Saved to My learnings'], need_text: ['Avval yozing', 'Write something first'],
  now_pub: ["Profilingizda ko'rinadi", 'Visible on your profile'], now_priv: ["Faqat sizga ko'rinadi", 'Visible only to you'],
  video_room: ['Video xona', 'Video room'], add_yt: ["YouTube havolasini qo'shing", 'Add a YouTube link'], vid_title: ["Nomi (podkast, kino, ma'ruza)", 'Title (podcast, film, lecture)'],
  bad_url: ["YouTube havolasini qo'ying", 'Paste a YouTube link'], note_here: ['Shu joyda yozish', 'Note at this moment'], ts_at: ['Vaqt belgisi: {0}', 'Timestamp: {0}'],
  no_vids: ["Hali video yo'q. YouTube'dan podkast yoki ma'ruza havolasini qo'shing.", 'No videos yet. Add a podcast or lecture link from YouTube.'],
  add_to_room: ["Video xonamga qo'shish", 'Add to my video room'], watching_other: ["Bu video sizning ro'yxatingizda emas.", "This video isn't in your list."],
  open_yt: ["YouTube'da ochish", 'Open on YouTube'],
  challenges: ['Chellenjlar', 'Challenges'], new_ch: ["Yangi o'qish chellenji", 'New reading challenge'], admin_only: ["Faqat admin ko'radi.", 'Only the admin sees this.'],
  ch_name: ['Nomi, masalan: Yanvar marafoni', 'Name, e.g. January marathon'], ch_book: ['Kitob (ixtiyoriy)', 'Book (optional)'], ch_days: ['Necha kun', 'Days'], ch_pages: ['Kuniga necha bet', 'Pages per day'],
  ch_prize: ["Sovg'a (masalan: 3 g'olibga kitob)", 'Prize (e.g. a book for 3 winners)'], ch_start: ['Boshlanish sanasi', 'Start date'], announce_create: ["Yaratish", 'Create'],
  ch_fields: ['Nomi, kunlar va betlarni kiriting', 'Enter the name, days and pages'], ch_created: ['Chellenj yaratildi', 'Challenge created'],
  ch_meta: ['{0} kun, kuniga {1} bet', '{0} days, {1} pages a day'], prize: ["Sovg'a", 'Prize'], join: ["Qo'shilish", 'Join'], leave: ['Chiqish', 'Leave'],
  ch_prog: ['{0} / {1} kun bajarildi', '{0} / {1} days done'], ch_hint: ['Har kuni o\'qigan betingizni "O\'rganganlarim"da belgilang', 'Log your pages every day in My learnings'],
  members_n: ['{0} ishtirokchi', '{0} members'], rating: ['Reyting', 'Leaderboard'], announce: ["Kanalda e'lon qilish", 'Announce in channel'],
  confirm_announce: ["Chellenj haqida kanalga post chiqadi. Yuboraymi?", 'A post about this challenge will go to the channel. Send it?'], announced: ["E'lon kanalga yuborildi", 'Announcement sent to the channel'],
  ch_soon: ['Boshlanmagan', 'Not started'], ch_live: ['Davom etmoqda', 'In progress'], ch_over: ['Tugagan', 'Ended'], no_ch: ["Hozircha chellenj yo'q.", 'No challenges yet.'],
  goals: ['Shaxsiy maqsadlar', 'Personal goals'], g_streak: ["30 kun ketma-ket o'qish", 'Read 30 days in a row'], g_month: ['Bu oy 4 kitob', '4 books this month'],
  my_profile: ['Profilim', 'My profile'], bio_ph: ["O'zingiz haqingizda bir jumla", 'A line about yourself'],
  prof_counts: ['{0} ochiq yozuv · {1} obunachi · {2} obuna', '{0} public notes · {1} followers · {2} following'],
  consent: ["Admin ochiq yozuvlarimni va haftalik o'qish natijamni nomim bilan kanalga chiqarishi mumkin", 'The admin may post my public notes and my weekly reading results to the channel under my name'],
  badges: ['Nishonlar', 'Badges'], members: ["A'zolar", 'Members'], search: ['Ism bo\'yicha qidirish', 'Search by name'],
  follow: ["Obuna bo'lish", 'Follow'], following: ["Obunasiz ✓", 'Following ✓'], no_members: ["Hali boshqa a'zo yo'q.", 'No other members yet.'],
  back: ['← Orqaga', '← Back'], user_notes: ['Ochiq yozuvlari', 'Public notes'], no_pub: ["Hali ochiq yozuv yo'q.", 'No public notes yet.'],
  admin_panel: ['Admin paneli', 'Admin panel'], bot_status: ['Bot: @{0} · a\'zolar: {1}', 'Bot: @{0} · members: {1}'],
  wh_ok: ['Webhook to\'g\'ri sozlangan ✓', 'Webhook is set correctly ✓'], wh_bad: ['Webhook hozir: {0}', 'Current webhook: {0}'], wh_none: ["o'rnatilmagan", 'not set'],
  setup_bot: ['Botni sozlash', 'Set up the bot'], setup_warn: ["Bu tugma botning webhook manzilini va menyu tugmasini shu ilovaga o'rnatadi. Agar Zapier'da botdan xabar o'qiydigan trigger bo'lsa, u ishlamay qoladi. Zapier orqali kanalga post yuborish odatdagidek ishlayveradi.", "This sets the bot's webhook and menu button to this app. A Zapier trigger that reads bot messages would stop working; sending channel posts through Zapier keeps working."],
  confirm_setup: ["Webhook va menyu tugmasi o'rnatilsinmi?", 'Set the webhook and the menu button?'], setup_ok: ['Bot sozlandi', 'The bot is set up'],
  poster_title: ['Iqtibos posteri', 'Quote poster'], poster_bot: ['Botda rasm qilib olish', 'Get it as an image in the bot'], copy_text: ['Matnni nusxalash', 'Copy text'], close: ['Yopish', 'Close'],
  poster_sent: ['Rasm botga yuborildi. Uni do\'stlaringizga yoki story\'ga ulashing.', 'The image is in your chat with the bot. Share it with friends or in your story.'],
  start_bot: ["Avval botga /start yozing, keyin qayta urinib ko'ring.", 'Send /start to the bot first, then try again.'], open_bot: ['Botni ochish', 'Open the bot'],
  copied: ['Nusxalandi', 'Copied'], copy_fail: ["Nusxalab bo'lmadi", "Couldn't copy"],
  not_member_t: ["Bu ilova faqat \"Ilm yo'lida\" kanali a'zolari uchun.", "This app is for members of the \"Ilm yo'lida\" channel only."],
  not_member_d: ["Kanalga a'zo bo'ling, so'ng \"Tekshirish\"ni bosing.", 'Join the channel, then tap "Check".'],
  go_channel: ["Kanalga o'tish", 'Open the channel'], check: ['Tekshirish', 'Check'],
  open_in_tg: ["Ilovani Telegram ichida oching: @ilmm_yolidabot botidagi \"Ilova\" tugmasi orqali.", 'Open the app inside Telegram, from the "App" button in @ilmm_yolidabot.'],
  err: ["Xatolik yuz berdi. Qayta urinib ko'ring.", 'Something went wrong. Please try again.'], err_auth: ["Sessiya eskirdi. Ilovani yopib, qayta oching.", 'Your session expired. Close and reopen the app.'],
  err_cfg: ["Server hali sozlanmagan (D1 yoki BOT_TOKEN yo'q).", "The server isn't configured yet (D1 or BOT_TOKEN missing)."],
  you: ['Siz', 'You'], heart: ['Yurak', 'Heart'], loading: ['Yuklanmoqda…', 'Loading…'],
  b_first_note: ['Birinchi yozuv', 'First note'], b_notes_10: ['10 yozuv', '10 notes'], b_notes_50: ['50 yozuv', '50 notes'],
  b_first_book: ['Birinchi kitob', 'First book'], b_books_5: ['5 kitob', '5 books'], b_streak_7: ['7 kun ketma-ket', '7-day streak'],
  tags_ph: ['Teglar: sabr, shukr, tarix', 'Tags: patience, gratitude, history'], my_topics: ['Mavzularim', 'My topics'], popular_topics: ['Jamoada mashhur', 'Popular in the community'],
  no_tags: ["Yozuvga teg qo'shsangiz, shu yerda mavzular bo'yicha yig'iladi.", 'Add tags to your notes and they gather here by topic.'],
  tag_mine: ['Mening yozuvlarim', 'My notes'], tag_others: ["A'zolarning ochiq yozuvlari", "Members' public notes"], tag_empty: ["Bu mavzuda yozuv yo'q.", 'No notes on this topic.'],
  buddy: ["O'qish hamrohi", 'Reading buddy'], buddy_none: ["Profil → A'zolar bo'limidan biror kishini tanlab, hamroh bo'lishga taklif qiling. Bir-biringizning kunlik o'qishingizni ko'rib turasiz.", 'Pick someone under Profile → Members and invite them. You will see each other\'s daily reading.'],
  buddy_incoming: ["{0} sizni hamroh bo'lishga taklif qildi", '{0} invited you to be reading buddies'], accept: ['Qabul qilish', 'Accept'], decline: ['Rad etish', 'Decline'],
  buddy_out: ['Taklif yuborildi: {0}', 'Invite sent to {0}'], buddy_cancel: ['Bekor qilish', 'Cancel'], buddy_me: ['Siz', 'You'],
  buddy_today: ['bugun {0} bet · {1} kun ketma-ket', 'today {0} pages · {1}-day streak'], nudge: ['Turtib qo\'yish', 'Nudge'], nudged: ['Bugun turtildi ✓', 'Nudged today ✓'],
  nudge_ok: ['Hamrohingizga eslatma yuborildi', 'Your buddy got a reminder'], buddy_end: ['Hamrohlikni tugatish', 'End buddy pairing'],
  buddy_invite: ["🤝 Hamroh bo'lishga taklif", '🤝 Invite as reading buddy'], invite_sent: ['Taklif yuborildi', 'Invite sent'], buddy_now: ["Endi hamrohsiz!", 'You are now reading buddies!'],
  have_buddy: ['Sizda allaqachon hamroh bor', 'You already have a reading buddy'], they_have_buddy: ['Bu a\'zoning hamrohi bor', 'This member already has a buddy'],
  voice_btn: ['🎙 Ovozli xulosa', '🎙 Voice summary'], rec_start: ['Yozishni boshlash', 'Start recording'], rec_stop: ['To\'xtatish', 'Stop'], rec_again: ['Qayta yozish', 'Record again'],
  rec_hint: ['1 daqiqagacha gapiring (eng ko\'pi 90 soniya).', 'Speak for up to a minute (90 seconds max).'], voice_note_ph: ['Qisqa izoh (ixtiyoriy)', 'Short caption (optional)'],
  rec_fallback: ["Bu qurilmada ilova ichida ovoz yozib bo'lmadi. Ovozli xabarni @ilmm_yolidabot botiga yuboring, so'ng shu yerda «Ovozni biriktirish» tugmasini bosing.", 'Recording isn\'t available here. Send a voice message to @ilmm_yolidabot, then tap "Attach voice" here.'],
  pending_voice: ['Botga yuborgan ovozingiz ({0}) hali biriktirilmagan. Kerakli kitob yoki video ostida «Ovozni biriktirish»ni bosing.', 'Your voice message ({0}) is waiting. Tap "Attach voice" under the right book or video.'],
  attach_voice: ['Ovozni biriktirish', 'Attach voice'], discard: ['O\'chirish', 'Discard'], voice_saved: ['Ovozli xulosa saqlandi', 'Voice summary saved'], voice_play: ['▶ Ovozli xulosa {0}', '▶ Voice summary {0}'], voice_stop: ['⏸ To\'xtatish', '⏸ Pause'],
  remind: ['Kunlik eslatma', 'Daily reminder'], remind_on: ['Bot har kuni eslatsin', 'Let the bot remind me daily'], remind_time: ['Eslatma vaqti', 'Reminder time'],
  recall_on: ["Eslatmaga o'z iqtibos yoki yozuvlarimdan birini qo'shsin (takrorlash uchun)", 'Include one of my own quotes or notes (spaced recall)'],
  remind_saved: ['Eslatma sozlamalari saqlandi', 'Reminder settings saved'], remind_need_start: ["Eslatma kelishi uchun botga bir marta /start yozing.", 'Send /start to the bot once so reminders can reach you.'],
  report: ["Ilm yo'lim", 'My learning year'], report_d: ["Yil davomida o'qigan, eshitgan va yozganlaringiz bitta rasmda. Story'ga ulashing.", 'Your year of reading, listening and notes in one picture, ready for your story.'],
  report_btn: ['{0} yil hisobotini ko\'rish', 'See {0} report'], share_story: ['Story\'ga ulashish', 'Share to story'],
  r_pages: ['bet o\'qildi', 'pages read'], r_days: ['kun o\'qildi', 'reading days'], r_streak: ['eng uzun ketma-ketlik', 'longest streak'], r_books: ['kitob tugatildi', 'books finished'],
  r_quotes: ['iqtibos', 'quotes'], r_summ: ['xulosa', 'summaries'], r_notes: ['eslatma', 'notes'], r_voice: ['ovozli xulosa', 'voice summaries'], r_vids: ['podkast/video', 'podcasts/videos'], r_hearts: ['yurakcha olindi', 'hearts received'],
  r_topics: ['Eng ko\'p mavzular', 'Top topics'], r_quote: ['Eng sevimli iqtibos', 'Favourite quote'],
  seg_books: ['📖 Kitoblar', '📖 Books'], seg_video: ['🎧 Video va podkastlar', '🎧 Videos & podcasts'],
  plus: ["Qo'shish", 'Add'], sh_title: ['Nima qilamiz?', 'What would you like to do?'],
  sh_pages: ["📖 Bugun o'qigan betlarim", '📖 Pages I read today'], sh_book: ["➕ Yangi kitob qo'shish", '➕ Add a new book'],
  sh_note: ['✍️ Iqtibos yoki xulosa yozish', '✍️ Write a quote or summary'], sh_video: ["🎧 YouTube video yoki podkast qo'shish", '🎧 Add a YouTube video or podcast'],
  sh_pick: ['Qaysi kitob yoki video haqida?', 'About which book or video?'], sh_nosrc: ["Avval kitob yoki video qo'shing, keyin u haqida yozasiz.", 'Add a book or video first, then write about it.'],
  total_pages: ['Jami betlar soni (ixtiyoriy)', 'Total pages (optional)'], books_visible: ["Kitoblaringiz nomi boshqa a'zolarga «Shu kitobni kim o'qiyapti» bo'limida ko'rinadi.", 'Your book titles are visible to other members under "Who is reading this".'],
  prog: ['{0} / {1} bet · {2}%', '{0} / {1} pages · {2}%'], prog_nototal: ['{0}-betdaman', 'On page {0}'], prog_set: ['Qaysi betdasiz?', 'Which page are you on?'],
  prog_btn: ['📍 Betni belgilash', '📍 Update page'], cur_page: ['Hozirgi bet', 'Current page'], prog_done: ["Tabriklayman, kitobni tugatdingiz! 🎉", 'Congratulations, you finished the book! 🎉'],
  peers: ["👥 Yana {0} kishi o'qiyapti", '👥 {0} more reading'], book_page: ['Kitob sahifasi', 'Book page'],
  readers: ["Shu kitobni o'qiyotganlar", 'Who is reading this'], readers_none: ["Hozircha faqat siz o'qiyapsiz.", "You're the only reader so far."],
  book_notes: ["A'zolarning ochiq yozuvlari", "Members' public notes"], book_notes_none: ["Bu kitob haqida hali ochiq yozuv yo'q.", 'No public notes on this book yet.'],
  me_too: ["Men ham o'qiyman", "I'm reading it too"], me_too_ok: ["Kitob O'rganganlarimga qo'shildi", 'Book added to My learnings'], open_mine: ["O'rganganlarimda ochish", 'Open in My learnings'],
  search_ph: ['🔎 Yozuvlarimdan qidirish', '🔎 Search my notes'], search_none: ["Hech narsa topilmadi.", 'Nothing found.'], search_n: ['{0} ta yozuv topildi', '{0} notes found'],
  gs_title: ['Boshlash uchun 3 qadam', '3 steps to get started'], gs_book: ["Birinchi kitobingizni qo'shing", 'Add your first book'],
  gs_pages: ["Bugun o'qigan betlaringizni belgilang", "Log today's pages"], gs_note: ['Birinchi iqtibos yoki xulosani yozing', 'Write your first quote or summary'], gs_hide: ['Yashirish', 'Hide'],
  feed_go_all: ["A'zolar yozuvlarini ko'rish", "See members' notes"], first_note_btn: ['Birinchi yozuvimni yozish', 'Write my first note'],
  no_ch_user: ["Hozircha chellenj yo'q. Admin yangi chellenj e'lon qilganda shu yerda chiqadi va qo'shilish tugmasi paydo bo'ladi.", 'No challenges yet. When the admin starts one, it appears here with a Join button.'],
  how: ['❓ Ilova qanday ishlaydi', '❓ How the app works'],
  i1_t: ["Ilm yo'lidaga xush kelibsiz!", "Welcome to Ilm yo'lida!"], i1_d: ["Bu kanal a'zolarining o'qish daftari: kitoblar, podkastlar va ulardan olgan ilmingiz bir joyda saqlanadi.", 'A reading notebook for channel members: your books, podcasts and what you learn from them, all in one place.'],
  i2_t: ["Har kuni bir oz o'qing", 'Read a little every day'], i2_d: ["Pastdagi ➕ tugmasi bilan kitob qo'shing va bugun necha bet o'qiganingizni belgilang. Ketma-ket kunlar 🔥 sizni ruhlantiradi, bot esa eslatib turadi.", 'Use the ➕ button to add a book and log how many pages you read today. Your 🔥 streak keeps you going, and the bot reminds you.'],
  i3_t: ['Yozing va ulashing', 'Write and share'], i3_d: ["Yoqqan iqtibos va xulosalarni yozing. «Ochiq» qilsangiz, a'zolar Lentada ko'radi, qizil kitob-yurakcha bosadi va izoh yozadi.", 'Save quotes and summaries you like. Make them public and members see them in the Feed, tap the red book-heart and comment.'],
  next: ['Keyingisi', 'Next'], skip: ["O'tkazib yuborish", 'Skip'], start: ['Boshladik!', "Let's start!"],
  weekly: ['🏆 Haftalik eng faollar', '🏆 Most active this week'], weekly_d: ["Oxirgi 7 kun natijasi kanal uchun tayyor post bo'lib chiqadi. Kanalga faqat siz bosganingizda yuboriladi. Faqat roziligi bor a'zolar nomi chiqadi.", "A ready post with the last 7 days' results. It goes to the channel only when you tap send. Only members who consented are named."],
  weekly_show: ["Postni ko'rish", 'Preview the post'], weekly_send: ['Kanalga yuborish', 'Send to channel'], weekly_hidden: ["{0} a'zo roziligi yo'qligi uchun ro'yxatga kirmadi.", '{0} members are left out because they have not consented.'],
  weekly_empty: ["Bu hafta ro'yxatga kiradigan natija yo'q.", 'No results to list this week.'], confirm_weekly: ["Haftalik natija kanalga chiqadi. Yuboraymi?", "This week's results will be posted to the channel. Send it?"],
  b_streak_30: ['30 kun ketma-ket', '30-day streak'], b_listener: ['Tinglovchi', 'Listener'], b_challenge: ['Chellenj g\'olibi', 'Challenge finisher'],
};
const BADGE_ICON = { first_note: '✍️', notes_10: '📝', notes_50: '🖋️', first_book: '📗', books_5: '📚', streak_7: '🔥', streak_30: '🏆', listener: '🎧', challenge: '🎯' };
let LANG = localStorage.getItem('iy_lang') || 'uz';
const t = (k, ...a) => { const v = T[k] ? T[k][LANG === 'en' ? 1 : 0] : k; return v.replace(/\{(\d)\}/g, (_, i) => a[i]); };

// ---------- Holat ----------
const S = {
  tab: 'feed', me: null, admin: false, stats: null,
  feed: { scope: 'following', items: [], more: false, loaded: false },
  lib: null, reads: null, chs: null, users: null, q: '', prof: null, adminInfo: null,
  open: null, cm: {}, vid: null, temp: null, form: {}, readDay: 'today', seg: 'books', nq: '', bookPage: null, sheet: null, weekly: null,
};

// ---------- Telegram yordamchilari ----------
function tgTry(fn) { try { fn(); } catch (e) { /* eski Telegram versiyasi */ } }
function confirmBox(msg) {
  return new Promise((res) => {
    if (TG && TG.showConfirm && TG.isVersionAtLeast && TG.isVersionAtLeast('6.2')) TG.showConfirm(msg, (ok) => res(!!ok));
    else res(window.confirm(msg));
  });
}
function openTg(url) { if (TG && TG.openTelegramLink) TG.openTelegramLink(url); else window.open(url, '_blank'); }
function openExt(url) { if (TG && TG.openLink) TG.openLink(url); else window.open(url, '_blank', 'noopener'); }
function haptic() { tgTry(() => TG.HapticFeedback.impactOccurred('light')); }
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2600); }

// ---------- API ----------
class ApiError extends Error { constructor(code, status, data) { super(code); this.code = code; this.status = status; this.data = data; } }
async function api(method, path, body) {
  const r = await fetch('/api' + path, {
    method,
    headers: { authorization: 'tma ' + ((TG && TG.initData) || ''), 'x-day': localDay(), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = {};
  try { j = await r.json(); } catch { /* bo'sh javob */ }
  if (!r.ok) throw new ApiError(j.error || 'http', r.status, j);
  return j;
}
function showErr(e) {
  console.error(e);
  if (e && e.code === 'auth') return toast(t('err_auth'));
  if (e && e.code === 'not_member') return notMember();
  if (e && e.code === 'server_not_configured') return toast(t('err_cfg'));
  toast(t('err'));
}

// ---------- Kichik bo'laklar ----------
const HB = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5C3 3.7 3.7 3 4.5 3H11v17H4.5C3.7 20 3 19.3 3 18.5z" fill="#e0245e"/><path d="M13 3h6.5c.8 0 1.5.7 1.5 1.5v14c0 .8-.7 1.5-1.5 1.5H13z" fill="#ff5c85"/><path d="M12 16.5s-4-2.4-4-5a2 2 0 0 1 4-.6 2 2 0 0 1 4 .6c0 2.6-4 5-4 5z" fill="#fff"/></svg>';
const avatar = (u, big) => u.photo || u.photo_url
  ? `<img class="av${big ? ' big' : ''}" src="${esc(u.photo || u.photo_url)}" alt="" referrerpolicy="no-referrer">`
  : `<div class="av${big ? ' big' : ''}">${esc((u.name || '?')[0])}</div>`;
const kindName = (k) => t('k_' + k);
function srcLine(n) {
  const parts = [(n.voice ? '🎙 ' : '') + kindName(n.kind)];
  if (n.book) parts.push(`📖 <button class="link" data-a="book" data-id="${n.book.id}">${esc(n.book.title)}</button>` + (n.book.author ? ' — ' + esc(n.book.author) : ''));
  if (n.video) parts.push(`🎧 ${esc(n.video.title)} · <button class="link" data-a="play" data-yt="${esc(n.video.yt)}" data-ts="${n.ts || 0}" data-title="${esc(n.video.title)}" data-vid="${n.user.id === (S.me && S.me.id) ? n.video.id : ''}">▶ ${fmtTs(n.ts)}</button>`);
  if (n.page) parts.push(t('page', esc(n.page)));
  return parts.join(' · ');
}
const voiceBtn = (n) => n.voice ? `<button class="g s vbtn" data-a="vplay" data-id="${n.id}">${playingId === n.id ? t('voice_stop') : t('voice_play', fmtTs(n.voice_sec))}</button>` : '';
const bodyHtml = (n) => (n.text ? (n.kind === 'q' ? `<q>${esc(n.text)}</q>` : esc(n.text)) : '') + (n.voice ? (n.text ? '<br>' : '') + voiceBtn(n) : '');
const tagChips = (n) => n.tags && n.tags.length ? `<div class="chips">${n.tags.map((g) => `<button class="chip" data-a="tag" data-v="${esc(g)}">#${esc(g)}</button>`).join('')}</div>` : '';
let playingId = null;

function social(n) {
  const c = S.cm[n.id];
  return `<div class="row" style="margin-top:10px"><button class="heart ${n.my_heart ? 'on' : ''}" data-a="heart" data-id="${n.id}" aria-label="${t('heart')}" aria-pressed="${n.my_heart}">${HB}<span>${n.hearts}</span></button>
  <button class="g s" data-a="cm" data-id="${n.id}">${t('comments', n.comments)}</button></div>
  ${c ? `<div style="margin-top:8px">${c.list ? c.list.map((x) => `<div class="cm"><div><b>${esc(x.name)}</b> ${esc(x.text)}</div>${x.can_delete ? `<button class="x" data-a="cmdel" data-id="${x.id}" data-note="${n.id}" aria-label="${t('del')}">✕</button>` : ''}</div>`).join('') : `<div class="mut">${t('loading')}</div>`}
  <div class="row"><input id="cmx${n.id}" placeholder="${t('write_comment')}" maxlength="1000" class="grow"><button class="s" data-a="cmadd" data-id="${n.id}" style="margin-top:8px">${t('send')}</button></div></div>` : ''}`;
}

function adminRow(n) {
  if (!S.admin || !n.public) return '';
  const own = S.me && n.user.id === S.me.id;
  let inner;
  if (n.sent) inner = `<span class="tag o">${t('sent_ch')}</span>`;
  else if (!n.user.consent && !own) inner = `<span class="mut">${t('no_consent')}</span>`;
  else inner = `<button class="g s" data-a="send" data-id="${n.id}">${t('send_ch')}</button>`;
  return `<div class="row" style="margin-top:10px">${inner}${own ? '' : `<button class="g s" data-a="ndel" data-id="${n.id}">${t('del')}</button>`}</div>`;
}

// Lenta va profillardagi yozuv kartasi
function postCard(n) {
  return `<div class="card"><div class="who">${avatar(n.user)}<div class="grow"><button class="link" data-a="user" data-id="${n.user.id}">${esc(n.user.name)}</button>
  <div class="meta">${srcLine(n)}</div></div></div>
  <p class="txt">${bodyHtml(n)}</p>${tagChips(n)}${social(n)}${adminRow(n)}</div>`;
}

// O'z yozuvim (Ilmlarim va video xonada)
function myNote(n) {
  return `<div class="note">${bodyHtml(n)}${tagChips(n)}<small>${srcLine(n)}</small>
  <div class="row" style="margin-top:6px"><button class="g s" data-a="pub" data-id="${n.id}">${n.public ? t('pub') : t('priv')}</button>
  ${n.kind === 'q' && n.text ? `<button class="g s" data-a="poster" data-id="${n.id}">${t('poster')}</button>` : ''}
  <button class="g s" data-a="ndel" data-id="${n.id}">${t('del')}</button></div>
  ${n.public ? social(n) + adminRow(n) : ''}</div>`;
}

function noteForm(key, kind) {
  return `<div class="card" style="background:var(--bg);margin-top:10px"><select id="fk">${['q', 's', 'n'].map((k) => `<option value="${k}">${kindName(k)}</option>`).join('')}</select>
  <textarea id="fx" maxlength="3500" placeholder="${t('write_here')}"></textarea>
  ${kind === 'book' ? `<input id="fp" inputmode="numeric" maxlength="20" placeholder="${t('page_opt')}">` : `<div class="mut" style="margin-top:6px">${t('ts_at', fmtTs(S.form.ts))}</div>`}
  <input id="ftg" maxlength="120" placeholder="${t('tags_ph')}">
  <label class="ck"><input type="checkbox" id="fpub"> ${t('share_prof')}</label>
  <div class="row" style="margin-top:8px"><button data-a="nsave" data-key="${key}">${t('save')}</button><button class="g" data-a="fclose">${t('cancel')}</button></div></div>`;
}

// --- Ovoz yozish paneli ---
let rec = null;
function recPanel(key) {
  let inner;
  if (S.recErr) inner = `<p class="mut">${t('rec_fallback')}</p><button class="g s" data-a="ext" data-url="${BOT_URL}">${t('open_bot')}</button>`;
  else if (rec && rec.key === key && rec.mr) inner = `<div class="row"><b id="rect" style="font-size:26px;font-variant-numeric:tabular-nums">0:00</b><span class="rec-dot"></span><button data-a="rstop">${t('rec_stop')}</button></div><p class="mut">${t('rec_hint')}</p>`;
  else if (rec && rec.key === key && rec.blob) inner = `<audio controls src="${rec.url}" style="width:100%"></audio>
    <input id="rtx" maxlength="1000" placeholder="${t('voice_note_ph')}"><input id="rtg" maxlength="120" placeholder="${t('tags_ph')}">
    <label class="ck"><input type="checkbox" id="rpub"> ${t('share_prof')}</label>
    <div class="row" style="margin-top:8px"><button data-a="rsave">${t('save')}</button><button class="g s" data-a="rstart" data-key="${key}">${t('rec_again')}</button></div>`;
  else inner = `<p class="mut">${t('rec_hint')}</p><button data-a="rstart" data-key="${key}">${t('rec_start')}</button>`;
  return `<div class="card" style="background:var(--bg);margin-top:10px">${inner}<div class="row" style="margin-top:8px"><button class="g s" data-a="rclose">${t('cancel')}</button></div></div>`;
}
const attachBtn = (key) => S.lib && S.lib.pending_voice ? `<button class="g s" data-a="vattach" data-key="${key}">🎙 ${t('attach_voice')}</button>` : '';

// --- Hamroh kartasi ---
const bars = (arr) => `<div class="streak">${arr.map((p) => `<i class="${p ? 'on' : ''}" title="${p}"></i>`).join('')}</div>`;
function buddyCard() {
  const B = S.buddy;
  if (!B) return '';
  let inner = '';
  if (B.active) {
    const a = B.active;
    inner = `<div class="row sp"><div class="who">${avatar(a.user)}<b>${esc(a.user.name)}</b></div><span class="tag o">🔥 ${a.them.streak}</span></div>
    ${bars(a.them.last7)}<div class="mut">${t('buddy_today', a.them.today, a.them.streak)}</div>
    <div style="margin-top:10px"><b>${t('buddy_me')}</b></div>${bars(a.me.last7)}<div class="mut">${t('buddy_today', a.me.today, a.me.streak)}</div>
    <div class="row" style="margin-top:10px">${a.nudged_today ? `<span class="mut">${t('nudged')}</span>` : `<button class="s" data-a="bnudge">👋 ${t('nudge')}</button>`}
    <button class="g s" data-a="brem" data-id="${a.user.id}">${t('buddy_end')}</button></div>`;
  } else {
    inner = B.incoming.map((u) => `<div class="row sp" style="padding:6px 0"><span>${t('buddy_incoming', esc(u.name))}</span><div class="row"><button class="s" data-a="bacc" data-id="${u.id}">${t('accept')}</button><button class="g s" data-a="brem" data-id="${u.id}">${t('decline')}</button></div></div>`).join('')
      + B.outgoing.map((u) => `<div class="row sp" style="padding:6px 0"><span class="mut">${t('buddy_out', esc(u.name))}</span><button class="g s" data-a="brem" data-id="${u.id}">${t('buddy_cancel')}</button></div>`).join('')
      + (!B.incoming.length && !B.outgoing.length ? `<p class="mut" style="margin:4px 0 0">${t('buddy_none')}</p>` : '');
  }
  return `<div class="card"><h3>🤝 ${t('buddy')}</h3>${inner}</div>`;
}
function topicsCard() {
  const T2 = S.tags;
  if (!T2) return '';
  const chip = (x) => `<button class="chip" data-a="tag" data-v="${esc(x.tag)}">#${esc(x.tag)} <span class="mut">${x.k}</span></button>`;
  return `<div class="card"><h3>🏷 ${t('my_topics')}</h3>${T2.mine.length ? `<div class="chips">${T2.mine.map(chip).join('')}</div>` : `<p class="mut" style="margin:4px 0 0">${t('no_tags')}</p>`}
  ${T2.popular.length ? `<div class="mut" style="margin-top:10px">${t('popular_topics')}</div><div class="chips">${T2.popular.map(chip).join('')}</div>` : ''}</div>`;
}
function tagView() {
  const P = S.tagPage;
  return `<button class="g s" data-a="tagback" style="margin-bottom:10px">${t('back')}</button><h2>#${esc(P.tag)}</h2>
  ${!P.data ? `<div class="card mut">${t('loading')}</div>` : `<h3>${t('tag_mine')}</h3>${P.data.mine.length ? P.data.mine.map((n) => `<div class="card">${myNote(n)}</div>`).join('') : `<div class="card mut">${t('tag_empty')}</div>`}
  <h3 style="margin-top:16px">${t('tag_others')}</h3>${P.data.others.length ? P.data.others.map(postCard).join('') : `<div class="card mut">${t('tag_empty')}</div>`}`}`;
}

// ---------- Ko'rinishlar ----------
const views = {};
const emptyBox = (msg, btns) => `<div class="card center empty"><p class="mut">${msg}</p>${btns ? `<div class="row" style="justify-content:center">${btns}</div>` : ''}</div>`;
const pct = (b) => b.total_pages ? Math.min(100, Math.round(((b.cur_page || 0) / b.total_pages) * 100)) : 0;
function progHtml(b) {
  const open = S.open === 'p' + b.id;
  const line = b.total_pages ? `<div class="bar"><i style="width:${pct(b)}%"></i></div><div class="mut">${t('prog', b.cur_page || 0, b.total_pages, pct(b))}</div>`
    : (b.cur_page ? `<div class="mut" style="margin-top:6px">${t('prog_nototal', b.cur_page)}</div>` : '');
  const form = open ? `<div class="row" style="margin-top:6px"><input id="pc${b.id}" inputmode="numeric" placeholder="${t('cur_page')}" value="${b.cur_page || ''}" class="grow">
    <input id="pt${b.id}" inputmode="numeric" placeholder="${t('total_pages').replace(/ \(.*\)/, '')}" value="${b.total_pages || ''}" class="grow">
    <button class="s" style="margin-top:8px" data-a="psave" data-id="${b.id}">${t('save')}</button></div>` : '';
  return line + form;
}

// Yangi a'zo uchun "Boshlash uchun 3 qadam" kartasi
function startCard() {
  const st = S.stats;
  if (!st || localStorage.getItem('iy_gs') === '1') return '';
  const steps = [['book', st.books > 0, 'gs_book'], ['pages', (st.best || 0) > 0, 'gs_pages'], ['note', st.notes > 0, 'gs_note']];
  if (steps.every((x) => x[1])) return '';
  return `<div class="card warn"><div class="row sp"><h3>${t('gs_title')}</h3><button class="x" data-a="gshide">${t('gs_hide')}</button></div>
  ${steps.map(([k, done, label], i) => `<button class="step${done ? ' done' : ''}" data-a="sheet" data-v="${k}" ${done ? 'disabled' : ''}><b>${done ? '✓' : i + 1}</b>${t(label)}</button>`).join('')}</div>`;
}
views.feed = () => {
  const f = S.feed;
  return `<h2>${t('tab_feed')}</h2>${startCard()}
  <div class="seg"><button data-a="scope" data-v="following" aria-pressed="${f.scope === 'following'}">${t('feed_following')}</button><button data-a="scope" data-v="all" aria-pressed="${f.scope === 'all'}">${t('feed_all')}</button></div>
  ${!f.loaded ? `<div class="card mut">${t('loading')}</div>` : f.items.length ? f.items.map(postCard).join('') + (f.more ? `<button class="g" style="width:100%" data-a="feedmore">${t('more')}</button>` : '') : emptyBox(t('feed_empty'), (f.scope === 'following' ? `<button class="g s" data-a="scope" data-v="all">${t('feed_go_all')}</button>` : '') + `<button class="s" data-a="sheet" data-v="note">${t('first_note_btn')}</button>`)}`;
};

function readCard() {
  const st = S.stats || {};
  const rmap = new Map(((S.reads && S.reads.reads) || []).map((r) => [r.day, r.pages]));
  const today = localDay();
  const cells = [];
  for (let i = 13; i >= 0; i--) { const d = addDays(today, -i); cells.push(`<i class="${rmap.get(d) ? 'on' : ''}" title="${d}: ${rmap.get(d) || 0}"></i>`); }
  const cur = S.readDay === 'yesterday' ? rmap.get(addDays(today, -1)) : rmap.get(today);
  return `<div class="card"><div class="row sp"><h3>${t('read_today')}</h3><span class="tag o">🔥 ${t('streak_n', st.streak || 0)}</span></div>
  <div class="streak">${cells.join('')}</div>
  <div class="seg" style="margin:10px 0 0"><button data-a="rday" data-v="today" aria-pressed="${S.readDay === 'today'}">${t('today')}</button><button data-a="rday" data-v="yesterday" aria-pressed="${S.readDay === 'yesterday'}">${t('yesterday')}</button></div>
  <div class="row" style="margin-top:4px"><input id="pg" inputmode="numeric" placeholder="${t('pages_q')}" value="${cur || ''}" class="grow" style="margin:0"><button data-a="readlog">${cur ? t('update') : t('log')}</button></div>
  ${rmap.get(today) ? `<div class="mut" style="margin-top:6px">${t('read_n', rmap.get(today))}</div>` : ''}</div>`;
}

function bookCard(b) {
  const L = S.lib;
  const ns = L.notes.filter((n) => n.book && n.book.id === b.id);
  return `<div class="card"><div class="book">${b.cover ? `<img class="cov" src="${esc(b.cover)}" alt="">` : `<div class="cov">${esc(b.title[0] || '?')}</div>`}
    <div class="grow"><div class="row sp"><h3><button class="link title" data-a="book" data-id="${b.id}">${esc(b.title)}</button></h3><span class="tag">${b.status === 'done' ? t('st_done') : t('st_reading')}</span></div><div class="mut">${esc(b.author)}</div>
    ${b.status === 'done' ? '' : progHtml(b)}
    ${b.peers ? `<button class="link s" data-a="book" data-id="${b.id}">${t('peers', b.peers)}</button>` : ''}</div></div>
    <div class="row" style="margin-top:10px"><button class="s" data-a="fopen" data-key="b${b.id}">✍️ ${t('write')}</button>
    ${b.status === 'done' ? '' : `<button class="g s" data-a="popen" data-id="${b.id}">${t('prog_btn')}</button>`}
    <button class="g s" data-a="ropen" data-key="b${b.id}">${t('voice_btn')}</button>${attachBtn('b' + b.id)}
    <button class="g s" data-a="bstatus" data-id="${b.id}" data-v="${b.status === 'done' ? 'reading' : 'done'}">${b.status === 'done' ? t('reread') : t('finished')}</button>
    <button class="g s" data-a="bdel" data-id="${b.id}">${t('del')}</button></div>
    ${S.open === 'b' + b.id ? noteForm('b' + b.id, 'book') : ''}${S.open === 'rb' + b.id ? recPanel('b' + b.id) : ''}${ns.map(myNote).join('')}</div>`;
}
// O'z yozuvlarim bo'yicha qidiruv (hammasi allaqachon yuklangan, shu yerda filtrlaymiz)
function searchHits() {
  const q = S.nq.toLocaleLowerCase();
  return S.lib.notes.filter((n) => [n.text, n.book && n.book.title, n.book && n.book.author, n.video && n.video.title, (n.tags || []).join(' ')]
    .some((x) => x && String(x).toLocaleLowerCase().includes(q)));
}
const isVideo = () => S.tab === 'mine' && S.seg === 'video' && !S.tagPage && !S.bookPage && !S.nq;
views.mine = () => {
  const L = S.lib;
  const head = `<h2>${t('tab_mine')}</h2>`;
  if (!L) return head + readCard() + `<div class="card mut">${t('loading')}</div>`;
  const search = `<input id="nq" type="search" placeholder="${t('search_ph')}" value="${esc(S.nq)}" style="margin:0 0 12px">`;
  if (S.nq) {
    const hits = searchHits();
    return head + search + `<div class="mut" style="margin-bottom:8px">${t('search_n', hits.length)}</div>` + (hits.length ? hits.map((n) => `<div class="card">${myNote(n)}</div>`).join('') : emptyBox(t('search_none')));
  }
  const seg = `<div class="seg"><button data-a="seg" data-v="books" aria-pressed="${S.seg === 'books'}">${t('seg_books')}</button><button data-a="seg" data-v="video" aria-pressed="${S.seg === 'video'}">${t('seg_video')}</button></div>`;
  const pv = L.pending_voice;
  const pvCard = pv ? `<div class="card warn">🎙 ${t('pending_voice', fmtTs(pv.sec))} <button class="g s" data-a="vdiscard">${t('discard')}</button></div>` : '';
  if (S.seg === 'video') return head + search + seg + pvCard + watchView();
  const books = L.books.map(bookCard).join('');
  return head + search + seg + pvCard + readCard() + buddyCard() + topicsCard()
    + `<button class="g" style="width:100%;margin-bottom:12px" data-a="sheet" data-v="book">${t('sh_book')}</button>`
    + (books || emptyBox(t('no_books'), `<button class="s" data-a="sheet" data-v="book">${t('add_book')}</button>`));
};

// Kitob sahifasi: shu kitobni kim o'qiyapti
function bookView() {
  const P = S.bookPage, D = P.data;
  const back = `<button class="g s" data-a="bookback" style="margin-bottom:10px">${t('back')}</button>`;
  if (!D) return back + `<div class="card mut">${t('loading')}</div>`;
  const b = D.book;
  const readers = D.readers.map((r) => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--ln)"><div class="who grow">${avatar(r.user)}<div class="grow">
    <button class="link" data-a="user" data-id="${r.user.id}">${esc(r.user.name)}</button>${S.me && r.user.id === S.me.id ? ` <span class="mut">(${t('you')})</span>` : ''}
    ${r.status === 'done' ? `<div class="mut">✓ ${t('st_done')}</div>` : r.total_pages ? `<div class="bar" style="margin:4px 0"><i style="width:${Math.min(100, Math.round((r.cur_page / r.total_pages) * 100))}%"></i></div><div class="mut">${t('prog', r.cur_page, r.total_pages, Math.min(100, Math.round((r.cur_page / r.total_pages) * 100)))}</div>` : `<div class="mut">${t('st_reading')}</div>`}</div></div></div>`).join('');
  return back + `<div class="card"><div class="book">${b.cover ? `<img class="cov" src="${esc(b.cover)}" alt="">` : `<div class="cov">${esc(b.title[0] || '?')}</div>`}
  <div class="grow"><h3>${esc(b.title)}</h3><div class="mut">${esc(b.author)}</div>
  <div class="row" style="margin-top:10px">${D.my_book_id ? `<button class="g s" data-a="bookmine" data-id="${D.my_book_id}">${t('open_mine')}</button>` : `<button class="s" data-a="metoo">${t('me_too')}</button>`}</div></div></div></div>
  <div class="card"><h3>👥 ${t('readers')}</h3>${D.readers.length > 1 || (D.readers.length === 1 && D.readers[0].user.id !== (S.me && S.me.id)) ? readers : `<p class="mut">${t('readers_none')}</p>${readers}`}</div>
  <h3>${t('book_notes')}</h3>${D.notes.length ? D.notes.map(postCard).join('') : emptyBox(t('book_notes_none'))}`;
}

// --- Video xona (YouTube IFrame API) ---
let ytReady = null, player = null, playerFor = null;
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise((res) => {
    if (window.YT && window.YT.Player) return res();
    window.onYouTubeIframeAPIReady = () => res();
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  });
  return ytReady;
}
function currentVideo() {
  if (S.temp) return S.temp;
  const vs = (S.lib && S.lib.videos) || [];
  let v = vs.find((x) => x.id === S.vid) || vs[0];
  if (v) { S.vid = v.id; return { id: v.id, yt: v.yt_id, title: v.title, start: 0 }; }
  return null;
}
function watchBody(v) {
  const L = S.lib || { notes: [] };
  const ns = v && v.id ? L.notes.filter((n) => n.video && n.video.id === v.id) : [];
  if (!v) return '';
  return `<div class="row" style="margin-top:10px"><button data-a="vnote">${t('note_here')}</button>${v.id ? `<button class="g s" data-a="ropen" data-key="v${v.id}">${t('voice_btn')}</button>${attachBtn('v' + v.id)}` : ''}
  ${v.id ? `<button class="g s" data-a="vdel" data-id="${v.id}">${t('del')}</button>` : `<button class="g s" data-a="vkeep">${t('add_to_room')}</button>`}
  <button class="link mut" data-a="ext" data-url="https://youtu.be/${esc(v.yt)}">${t('open_yt')}</button></div>
  ${!v.id ? `<div class="mut" style="margin-top:6px">${t('watching_other')}</div>` : ''}
  ${S.open === 'v' + v.id && v.id ? noteForm('v' + v.id, 'video') : ''}${S.open === 'rv' + v.id && v.id ? recPanel('v' + v.id) : ''}
  ${ns.map(myNote).join('')}`;
}
function watchView() {
  const vs = (S.lib && S.lib.videos) || [];
  const v = currentVideo();
  return `<button class="g" style="width:100%;margin-bottom:12px" data-a="sheet" data-v="video">${t('sh_video')}</button>
  ${vs.length > 1 || (S.temp && vs.length) ? `<select id="vs">${S.temp ? `<option value="">${esc(S.temp.title)}</option>` : ''}${vs.map((x) => `<option value="${x.id}" ${!S.temp && x.id === S.vid ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : ''}
  ${v ? `<div class="card" style="margin-top:12px"><h3>${esc(v.title)}</h3><div class="player" id="pshell" data-key="${esc(v.yt)}"><div id="yt"></div></div><div id="wb">${watchBody(v)}</div></div>` : emptyBox(t('no_vids'), `<button class="s" data-a="sheet" data-v="video">${t('add_yt')}</button>`)}`;
}
async function mountPlayer(v) {
  await loadYT();
  if (!document.getElementById('yt')) return;
  if (player) { tgTry(() => player.destroy()); player = null; }
  playerFor = v.yt;
  player = new YT.Player('yt', {
    videoId: v.yt,
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1, start: Math.floor(v.start || 0) },
  });
}
function seek(sec) { if (player && player.seekTo) { player.seekTo(sec, true); tgTry(() => player.playVideo()); } }
const nowTs = () => { try { return Math.floor(player.getCurrentTime() || 0); } catch { return 0; } };

// --- Chellenjlar ---
views.ch = () => {
  const today = localDay();
  const st = S.stats || {};
  const list = S.chs ? S.chs.challenges : null;
  const adminForm = S.admin ? `<div class="card warn"><h3>${t('new_ch')}</h3><div class="mut">${t('admin_only')}</div>
  <input id="cT" maxlength="120" placeholder="${t('ch_name')}"><input id="cB" maxlength="200" placeholder="${t('ch_book')}">
  <div class="row"><input id="cD" inputmode="numeric" placeholder="${t('ch_days')}" class="grow"><input id="cP" inputmode="numeric" placeholder="${t('ch_pages')}" class="grow"></div>
  <input id="cZ" maxlength="300" placeholder="${t('ch_prize')}"><label class="mut" style="display:block;margin-top:8px">${t('ch_start')}<input type="date" id="cS" value="${today}"></label>
  <button style="margin-top:10px" data-a="cadd">${t('announce_create')}</button></div>` : '';
  const cards = list ? list.map((c) => {
    const status = today < c.start ? t('ch_soon') : today > c.end_day ? t('ch_over') : t('ch_live');
    const open = S.open === 'lb' + c.id;
    return `<div class="card"><div class="row sp"><h3>${esc(c.title)}</h3><span class="tag o">${status}</span></div>
    <div class="mut">${c.book ? '📖 ' + esc(c.book) + ' · ' : ''}${t('ch_meta', c.days, c.pages)} · ${c.start} – ${c.end_day} · ${t('members_n', c.members)}</div>
    ${c.prize ? `<div style="margin-top:6px"><span class="tag o">🎁 ${t('prize')}</span> ${esc(c.prize)}</div>` : ''}
    ${c.joined ? `<div class="bar"><i style="width:${Math.min(100, (c.done / c.days) * 100)}%"></i></div><div class="mut">${t('ch_prog', c.done, c.days)} · ${t('ch_hint')}</div>` : ''}
    <div class="row" style="margin-top:8px">${c.joined ? `<button class="g s" data-a="cleave" data-id="${c.id}">${t('leave')}</button>` : today <= c.end_day ? `<button data-a="cjoin" data-id="${c.id}">${t('join')}</button>` : ''}
    <button class="g s" data-a="lb" data-id="${c.id}">${t('rating')}</button>
    ${S.admin ? `<button class="g s" data-a="cann" data-id="${c.id}">${t('announce')}</button><button class="g s" data-a="cdel" data-id="${c.id}">${t('del')}</button>` : ''}</div>
    ${open ? `<div style="margin-top:8px">${c.top.length ? c.top.map((x, i) => `<div class="lead"><span>${i + 1}. ${esc(x.name)}</span><b>${x.done}/${c.days}</b></div>`).join('') : `<div class="mut">—</div>`}</div>` : ''}</div>`;
  }).join('') || `<div class="card mut">${t('no_ch')}</div>` : `<div class="card mut">${t('loading')}</div>`;
  const goal = (title, n, g) => `<div class="card"><div class="row sp"><h3>${title}</h3><span class="mut">${Math.min(n, g)} / ${g}</span></div><div class="bar"><i style="width:${Math.min(100, (n / g) * 100)}%"></i></div></div>`;
  return `<h2>${t('challenges')}</h2>${adminForm}${cards}<h2 style="margin-top:20px">${t('goals')}</h2>
  ${goal(t('g_streak'), st.streak || 0, 30)}${goal(t('g_month'), st.books_month || 0, 4)}`;
};

// --- Profil ---
function badgesHtml(st) {
  return `<div class="badges">${(st.badges || []).map((b) => `<div class="badge ${b.on ? '' : 'off'}"><b>${BADGE_ICON[b.id] || '⭐'}</b>${t('b_' + b.id)}</div>`).join('')}</div>`;
}
views.me = () => {
  if (S.prof) {
    const P = S.prof, u = P.user, st = P.stats;
    return `<button class="g s" data-a="profback" style="margin-bottom:10px">${t('back')}</button>
    <div class="card"><div class="who">${avatar(u, true)}<div class="grow"><b style="font-size:18px">${esc(u.name)}</b>${u.username ? `<div class="mut">@${esc(u.username)}</div>` : ''}
    <div class="mut">${t('prof_counts', st.public_notes, st.followers, st.following)}</div></div></div>
    ${u.bio ? `<p class="txt">${esc(u.bio)}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="${P.following ? 'g ' : ''}s" data-a="follow" data-id="${u.id}">${P.following ? t('following') : t('follow')}</button>
    ${S.buddy && !S.buddy.active && !S.buddy.outgoing.some((x) => x.id === u.id) ? `<button class="g s" data-a="binv" data-id="${u.id}">${t('buddy_invite')}</button>` : ''}</div></div>
    <div class="card"><h3>${t('badges')}</h3>${badgesHtml(st)}</div>
    <h2>${t('user_notes')}</h2>${P.notes.length ? P.notes.map(postCard).join('') : `<div class="card mut">${t('no_pub')}</div>`}`;
  }
  const me = S.me || {}, st = S.stats || {};
  const users = S.users ? S.users.users : null;
  const ai = S.adminInfo;
  return `<h2>${t('my_profile')}</h2>
  <div class="card"><div class="who">${avatar(me, true)}<div class="grow"><b style="font-size:18px">${esc(me.name)}</b>${me.username ? `<div class="mut">@${esc(me.username)}</div>` : ''}
  <div class="mut">${t('prof_counts', st.public_notes || 0, st.followers || 0, st.following || 0)}</div><div class="mut">Telegram ID: ${esc(me.id)}</div></div></div>
  <div class="row"><input id="bio" maxlength="300" class="grow" placeholder="${t('bio_ph')}" value="${esc(me.bio)}"><button class="g s" style="margin-top:8px" data-a="biosave">${t('save')}</button></div>
  <label class="ck"><input type="checkbox" id="cons" ${me.consent ? 'checked' : ''}> ${t('consent')}</label></div>
  <div class="card"><h3>${t('badges')}</h3>${badgesHtml(st)}</div>
  <div class="card"><h3>🔔 ${t('remind')}</h3>
  <label class="ck"><input type="checkbox" id="ron" ${me.remind_on ? 'checked' : ''}> ${t('remind_on')}</label>
  <label class="mut" style="display:block;margin-top:8px">${t('remind_time')}<input type="time" id="rat" step="300" value="${esc(me.remind_at || '21:00')}"></label>
  <label class="ck"><input type="checkbox" id="rrc" ${me.recall_on ? 'checked' : ''}> ${t('recall_on')}</label>
  <p class="mut">${t('remind_need_start')}</p><button class="s" data-a="remsave">${t('save')}</button></div>
  <div class="card"><h3>🏅 ${t('report')}</h3><p class="mut" style="margin:4px 0 8px">${t('report_d')}</p>
  <div class="row">${reportYears().map((y) => `<button class="${y === reportYears()[0] ? '' : 'g '}s" data-a="report" data-v="${y}">${t('report_btn', y)}</button>`).join('')}</div></div>
  <div class="card"><h3>${t('members')}</h3><input id="uq" placeholder="${t('search')}" value="${esc(S.q)}">
  ${users ? users.length ? users.map((u) => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--ln)"><div class="who grow">${avatar(u)}<div class="grow"><button class="link" data-a="user" data-id="${u.id}">${esc(u.name)}</button><div class="mut">${u.bio ? esc(u.bio) : t('prof_counts', u.public_notes, u.followers, '').replace(/ · [^·]*$/, '')}</div></div></div>
  <button class="${u.following ? 'g ' : ''}s" data-a="follow" data-id="${u.id}">${u.following ? t('following') : t('follow')}</button></div>`).join('') : `<div class="mut" style="margin-top:8px">${t('no_members')}</div>` : `<div class="mut">${t('loading')}</div>`}</div>
  ${S.admin ? `<div class="card warn"><h3>${t('admin_panel')}</h3>
  ${ai ? `<div class="mut">${t('bot_status', esc(ai.bot), ai.users)}</div><div style="margin-top:6px">${ai.webhook_url === ai.expected_url ? t('wh_ok') : t('wh_bad', esc(ai.webhook_url || t('wh_none')))}</div>` : `<div class="mut">${t('loading')}</div>`}
  <p class="mut">${t('setup_warn')}</p><button data-a="setup">${t('setup_bot')}</button></div>
  <div class="card warn"><h3>${t('weekly')}</h3><p class="mut" style="margin:4px 0 8px">${t('weekly_d')}</p>${weeklyHtml()}</div>` : ''}
  <button class="g" style="width:100%" data-a="how">${t('how')}</button>`;
};
function weeklyHtml() {
  const W = S.weekly;
  if (!W) return `<button class="s" data-a="weeklyshow">${t('weekly_show')}</button>`;
  const plain = W.text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const has = W.top_pages.length || W.top_notes.length;
  return `<div class="pv">${esc(plain)}</div>${W.hidden ? `<p class="mut">${t('weekly_hidden', W.hidden)}</p>` : ''}
  ${has ? `<button data-a="weeklysend">${t('weekly_send')}</button>` : `<p class="mut">${t('weekly_empty')}</p>`}`;
}

function reportYears() {
  const d = new Date(), y = d.getFullYear();
  return d.getMonth() === 0 ? [y - 1, y] : [y];
}

// --- "+" pastki oyna (bitta joydan qo'shish) ---
let sheetKey = null;
function sheetBody(k) {
  const tl = (x) => `<h3 style="margin:0">${x}</h3>`;
  if (k === 'menu') return tl(t('sh_title')) + ['pages', 'book', 'note', 'video'].map((x) => `<button class="big g" data-a="sheet" data-v="${x}">${t('sh_' + x)}</button>`).join('');
  if (k === 'pages') {
    const st = S.stats || {};
    return tl(t('sh_pages')) + `<input id="shp" inputmode="numeric" placeholder="${t('pages_q')}" value="${st.today_pages || ''}"><button class="big" data-a="shpages">${st.today_pages ? t('update') : t('log')}</button>`;
  }
  if (k === 'book') return tl(t('add_book')) + `<input id="bt" maxlength="200" placeholder="${t('book_title')}"><input id="ba" maxlength="200" placeholder="${t('author')}">
    <input id="btp" inputmode="numeric" placeholder="${t('total_pages')}"><label class="mut" style="display:block;margin-top:8px">${t('cover')}<input type="file" id="bc" accept="image/*"></label>
    <p class="mut" style="margin:8px 0 0">${t('books_visible')}</p><button class="big" data-a="badd">${t('add')}</button>`;
  if (k === 'video') return tl(t('add_yt')) + `<input id="vu" placeholder="https://youtu.be/..."><input id="vt" maxlength="200" placeholder="${t('vid_title')}"><button class="big" data-a="vadd">${t('add')}</button>`;
  if (k === 'note') {
    const L = S.lib;
    if (!L) return tl(t('sh_pick')) + `<p class="mut">${t('loading')}</p>`;
    const src = L.books.filter((b) => b.status !== 'done').concat(L.books.filter((b) => b.status === 'done'))
      .map((b) => `<button class="big g" data-a="shpick" data-key="b${b.id}">📖 ${esc(b.title)}</button>`)
      .concat(L.videos.map((v) => `<button class="big g" data-a="shpick" data-key="v${v.id}">🎧 ${esc(v.title)}</button>`));
    return tl(t('sh_pick')) + (src.length ? src.join('') : `<p class="mut">${t('sh_nosrc')}</p><button class="big" data-a="sheet" data-v="book">${t('sh_book')}</button><button class="big g" data-a="sheet" data-v="video">${t('sh_video')}</button>`);
  }
  return '';
}
function drawSheet() {
  let el = $('sheet');
  const key = S.sheet ? S.sheet + ':' + LANG + ':' + (S.sheet === 'note' ? !!S.lib : '') : null;
  if (key === sheetKey) return;
  sheetKey = key;
  if (!S.sheet) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.append(el); }
  el.innerHTML = `<div class="sheet-bg" id="sheetbg"></div><div class="sheet" role="dialog" aria-modal="true"><div class="row sp" style="margin-bottom:4px">
    ${S.sheet !== 'menu' ? `<button class="x" data-a="sheet" data-v="menu">${t('back')}</button>` : '<span></span>'}<button class="x" data-a="shclose" aria-label="${t('close')}">✕</button></div>${sheetBody(S.sheet)}</div>`;
  const f = el.querySelector('input'); if (f && S.sheet !== 'book') setTimeout(() => f.focus(), 50);
}
function closeSheet() { S.sheet = null; drawSheet(); }

// --- Birinchi kirish: 3 ta qisqa ekran ---
function drawIntro() {
  let el = $('intro');
  if (S.intro == null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'intro'; document.body.append(el); }
  const i = S.intro, ic = ['📚', '🔥', '❤️'][i];
  el.innerHTML = `<div class="intro"><img src="/logo.png" alt="" class="ilogo"><div class="iic">${ic}</div><h2>${t('i' + (i + 1) + '_t')}</h2><p>${t('i' + (i + 1) + '_d')}</p>
  <div class="dots">${[0, 1, 2].map((x) => `<i class="${x === i ? 'on' : ''}"></i>`).join('')}</div>
  <button class="big" data-a="inext">${i < 2 ? t('next') : t('start')}</button>${i < 2 ? `<button class="big g" data-a="iskip">${t('skip')}</button>` : ''}</div>`;
}
function endIntro() { S.intro = null; localStorage.setItem('iy_intro', '1'); drawIntro(); }

// ---------- Chizish ----------
const TABS = [['feed', '🏠'], ['mine', '📚'], ['ch', '🎯'], ['me', '👤']];
function header() {
  $('tagline').textContent = t('tagline');
  const st = S.stats || {};
  $('stats').innerHTML = `<div><b>${st.streak || 0}</b><span>${t('st_streak')}</span></div><div><b>${st.books_done || 0}</b><span>${t('st_books')}</span></div><div><b>${st.notes || 0}</b><span>${t('st_notes')}</span></div>`;
  $('lng').innerHTML = [['uz', "O'zb"], ['en', 'Eng']].map(([k, l]) => `<button class="lb" data-a="lang" data-v="${k}" aria-pressed="${LANG === k}">${l}</button>`).join('');
  $('nav').innerHTML = TABS.map(([k, ic]) => `<button data-a="tab" data-v="${k}" aria-current="${S.tab === k}"><span>${ic}</span>${t('tab_' + k)}</button>`).join('');
}
function draw() {
  header();
  drawSheet();
  if (S.tagPage || S.bookPage) {
    if (player) { tgTry(() => player.destroy()); player = null; playerFor = null; }
    $('m').innerHTML = S.tagPage ? tagView() : bookView();
    return;
  }
  if (isVideo()) {
    const v = currentVideo();
    const shell = $('pshell');
    if (v && shell && shell.dataset.key === v.yt && playerFor === v.yt) { $('wb').innerHTML = watchBody(v); return; }
    $('m').innerHTML = views.mine();
    if (v) mountPlayer(v); else if (player) { tgTry(() => player.destroy()); player = null; playerFor = null; }
    return;
  }
  if (player) { tgTry(() => player.destroy()); player = null; playerFor = null; }
  $('m').innerHTML = views[S.tab]();
}

// ---------- Ma'lumot yuklash ----------
async function loadMe() { const j = await api('GET', '/me'); S.me = j.user; S.admin = j.admin; S.stats = j.stats; if (j.user.lang && !localStorage.getItem('iy_lang')) LANG = j.user.lang; }
async function loadFeed(append) {
  const f = S.feed;
  const before = append && f.items.length ? f.items[f.items.length - 1].id : '';
  const j = await api('GET', `/feed?scope=${f.scope}${before ? '&before=' + before : ''}`);
  f.items = append ? f.items.concat(j.notes) : j.notes;
  f.more = j.notes.length === 30; f.loaded = true;
}
async function loadLib() { const [l, r] = await Promise.all([api('GET', '/library'), api('GET', '/reads')]); S.lib = l; S.reads = r; }
async function loadBuddy() { S.buddy = await api('GET', '/buddy'); }
async function loadTags() { S.tags = await api('GET', '/tags'); }
async function loadCh() { S.chs = await api('GET', '/challenges'); }
async function loadUsers() { S.users = await api('GET', '/users?q=' + encodeURIComponent(S.q)); }
async function loadAdmin() { if (S.admin) S.adminInfo = await api('GET', '/admin/status'); }
async function refreshStats() { const j = await api('GET', '/me'); S.me = j.user; S.stats = j.stats; }
async function enterTab(tab) {
  S.tab = tab; S.open = null; S.prof = null; S.tagPage = null; S.bookPage = null; draw(); scrollTo(0, 0);
  try {
    if (tab === 'feed') await Promise.all([loadFeed(), refreshStats()]);
    else if (tab === 'mine') await Promise.all([loadLib(), loadBuddy(), loadTags()]);
    else if (tab === 'ch') await loadCh();
    else if (tab === 'me') await Promise.all([loadUsers(), loadAdmin(), refreshStats(), loadBuddy()]);
  } catch (e) { showErr(e); }
  if (S.tab === tab) draw();
}
// Yozuv bir nechta ro'yxatda bo'lishi mumkin: hammasida yangilaymiz
function eachNote(id, fn) {
  const lists = [S.feed.items, S.lib && S.lib.notes, S.prof && S.prof.notes, S.tagPage && S.tagPage.data && S.tagPage.data.mine, S.tagPage && S.tagPage.data && S.tagPage.data.others];
  lists.forEach((l) => l && l.forEach((n) => { if (n.id === id) fn(n); }));
}

// ---------- Rasm bilan ishlash ----------
function resizeCover(file) {
  return new Promise((res) => {
    if (!file) return res('');
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const w = 240, h = 340, c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), s = Math.max(w / im.width, h / im.height);
      x.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s);
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.75));
    };
    im.onerror = () => { URL.revokeObjectURL(u); res(''); };
    im.src = u;
  });
}
function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}
const logoImg = new Image(); logoImg.src = '/logo.png';
async function makePoster(n) {
  try { await document.fonts.load('600 48px Manrope'); } catch { /* shrift yuklanmasa ham davom etamiz */ }
  const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W * 0.6, W);
  g.addColorStop(0, '#1d6b46'); g.addColorStop(0.5, '#0f4a32'); g.addColorStop(1, '#06261a');
  x.fillStyle = g; x.fillRect(0, 0, W, W);
  x.strokeStyle = '#d9a93b'; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, W - 72);
  x.strokeStyle = 'rgba(217,169,59,.45)'; x.lineWidth = 2; x.strokeRect(52, 52, W - 104, W - 104);
  if (logoImg && logoImg.complete && logoImg.naturalWidth) x.drawImage(logoImg, 90, W - 210, 120, 120);
  let size = 56, lines;
  x.fillStyle = '#fff';
  do { x.font = `600 ${size}px Manrope, system-ui, sans-serif`; lines = wrapLines(x, '«' + n.text + '»', W - 180); size -= 4; } while (lines.length * size * 1.4 > 620 && size > 26);
  size += 4;
  const lh = size * 1.4, top = Math.max(110, (720 - lines.length * lh) / 2);
  lines.forEach((l, i) => x.fillText(l, 90, top + i * lh + size));
  x.font = '400 34px Manrope, system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.88)';
  const src = n.book ? n.book.title + (n.book.author ? ' — ' + n.book.author : '') : n.video ? n.video.title : '';
  if (src) wrapLines(x, src, W - 180).slice(0, 2).forEach((l, i) => x.fillText(l, 90, top + lines.length * lh + 50 + i * 44));
  x.font = '600 34px Manrope, system-ui, sans-serif'; x.fillStyle = '#d9a93b'; x.textAlign = 'right'; x.fillText('@ilmm_yolida', W - 90, W - 135);
  return c.toDataURL('image/jpeg', 0.9);
}
async function showPoster(n) {
  const img = await makePoster(n);
  const src = n.book ? n.book.title : n.video ? n.video.title : '';
  imageModal(t('poster_title'), img, `«${n.text}»\n— ${src}\n${CHANNEL_URL}`);
}
const storyOk = () => !!(TG && TG.shareToStory && TG.isVersionAtLeast && TG.isVersionAtLeast('7.8'));
// Rasm oynasi: story'ga ulashish, bot orqali rasm olish, matnni nusxalash
function imageModal(title, img, copyText) {
  const md = document.createElement('div'); md.className = 'modal';
  md.innerHTML = `<div><h3 style="color:#fff;text-align:center">${esc(title)}</h3><img src="${img}" alt="">
  <div class="row" style="justify-content:center;margin-top:12px">${storyOk() ? `<button data-m="story">${t('share_story')}</button>` : ''}
  <button ${storyOk() ? 'class="g" style="color:#fff"' : ''} data-m="bot">${t('poster_bot')}</button>
  ${copyText ? `<button class="g" style="color:#fff" data-m="copy">${t('copy_text')}</button>` : ''}
  <button class="g" style="color:#fff" data-m="close">${t('close')}</button></div></div>`;
  document.body.append(md);
  md.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]');
    if (e.target === md || (b && b.dataset.m === 'close')) return md.remove();
    if (!b) return;
    const m = b.dataset.m;
    if (m === 'copy') return navigator.clipboard.writeText(copyText).then(() => toast(t('copied')), () => toast(t('copy_fail')));
    b.disabled = true;
    try {
      if (m === 'story') {
        const j = await api('POST', '/share', { image: img });
        TG.shareToStory(j.url, { text: "@ilmm_yolida — Ilm yo'lida" });
      } else if (m === 'bot') {
        await api('POST', '/photo', { image: img }); toast(t('poster_sent')); md.remove();
      }
    } catch (er) {
      if (er.code === 'start_bot') { toast(t('start_bot')); openTg(BOT_URL); } else showErr(er);
    } finally { b.disabled = false; }
  });
}

// --- Ovoz yozish va tinglash ---
function blobToDataUrl(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
}
async function startRec(key) {
  if (rec && rec.url) URL.revokeObjectURL(rec.url);
  rec = null;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { S.recErr = true; return draw(); }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { S.recErr = true; return draw(); }
  const mime = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
  const r = { key, mr, chunks: [], start: Date.now(), stream, discard: false };
  rec = r;
  mr.ondataavailable = (e) => { if (e.data && e.data.size) r.chunks.push(e.data); };
  mr.onstop = () => {
    stream.getTracks().forEach((tr) => tr.stop());
    clearInterval(r.timer);
    if (r.discard || rec !== r) return;
    r.blob = new Blob(r.chunks, { type: (mr.mimeType || mime || 'audio/webm') });
    r.sec = Math.max(1, Math.round((Date.now() - r.start) / 1000));
    r.url = URL.createObjectURL(r.blob); r.mr = null; draw();
  };
  mr.start(1000);
  r.timer = setInterval(() => {
    const sec = Math.round((Date.now() - r.start) / 1000), el = $('rect');
    if (el) el.textContent = fmtTs(sec);
    if (sec >= 90) stopRec();
  }, 500);
  draw();
}
function stopRec(discard) {
  if (!rec || !rec.mr) return;
  rec.discard = !!discard;
  try { rec.mr.stop(); } catch { /* allaqachon to'xtagan */ }
}
const voiceCache = new Map();
let audioEl = null;
async function playVoice(id) {
  if (audioEl && playingId === id) { audioEl.pause(); playingId = null; return draw(); }
  if (audioEl) audioEl.pause();
  let url = voiceCache.get(id);
  if (!url) {
    const r = await fetch('/api/voice/' + id, { headers: { authorization: 'tma ' + ((TG && TG.initData) || '') } });
    if (!r.ok) throw new ApiError('voice', r.status);
    url = URL.createObjectURL(await r.blob()); voiceCache.set(id, url);
  }
  audioEl = new Audio(url); playingId = id;
  audioEl.onended = () => { playingId = null; draw(); };
  audioEl.play().catch(() => { playingId = null; toast(t('err')); draw(); });
  draw();
}

// --- Yillik hisobot rasmi (1080x1920, story o'lchami) ---
async function makeReport(r) {
  try { await document.fonts.load('800 60px Manrope'); } catch { /* shriftsiz ham bo'ladi */ }
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W * 0.5, H);
  g.addColorStop(0, '#1d6b46'); g.addColorStop(0.45, '#0f4a32'); g.addColorStop(1, '#05231a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#d9a93b'; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, H - 72);
  x.strokeStyle = 'rgba(217,169,59,.45)'; x.lineWidth = 2; x.strokeRect(52, 52, W - 104, H - 104);
  if (logoImg.complete && logoImg.naturalWidth) x.drawImage(logoImg, W / 2 - 90, 100, 180, 180);
  x.textAlign = 'center';
  x.fillStyle = '#d9a93b'; x.font = '800 84px Manrope, system-ui, sans-serif'; x.fillText(t('report').toUpperCase() + ' ' + r.year, W / 2, 380);
  x.fillStyle = '#fff'; x.font = '600 44px Manrope, system-ui, sans-serif'; x.fillText(r.name, W / 2, 450);
  const nf = (n) => Number(n || 0).toLocaleString('ru-RU');
  const cells = [
    [nf(r.pages), t('r_pages')], [nf(r.days_read), t('r_days')], [nf(r.best_streak), t('r_streak')],
    [nf(r.books.length), t('r_books')], [nf(r.notes.q), t('r_quotes')], [nf(r.notes.s), t('r_summ')],
    [nf(r.notes.n), t('r_notes')], [nf(r.voice), t('r_voice')], [nf(r.videos), t('r_vids')],
  ];
  const cw = (W - 160) / 3, ch = 190, top = 520;
  cells.forEach(([v, l], i) => {
    const cx = 80 + (i % 3) * cw, cy = top + Math.floor(i / 3) * (ch + 20);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(cx + 8, cy, cw - 16, ch);
    x.fillStyle = '#d9a93b'; x.font = '800 70px Manrope, system-ui, sans-serif'; x.fillText(v, cx + cw / 2, cy + 100);
    x.fillStyle = '#dfeee4'; x.font = '400 30px Manrope, system-ui, sans-serif';
    wrapLines(x, l, cw - 40).slice(0, 2).forEach((ln, k) => x.fillText(ln, cx + cw / 2, cy + 145 + k * 34));
  });
  let y = top + 3 * (ch + 20) + 50;
  x.textAlign = 'left';
  if (r.books.length) {
    x.fillStyle = '#d9a93b'; x.font = '600 36px Manrope, system-ui, sans-serif'; x.fillText('📚 ' + t('r_books'), 90, y); y += 50;
    x.fillStyle = '#fff'; x.font = '400 32px Manrope, system-ui, sans-serif';
    r.books.slice(0, 5).forEach((b) => { x.fillText('• ' + (b.title.length > 42 ? b.title.slice(0, 40) + '…' : b.title), 90, y); y += 44; });
    if (r.books.length > 5) { x.fillText('+' + (r.books.length - 5), 90, y); y += 44; }
    y += 20;
  }
  if (r.tags.length) {
    x.fillStyle = '#d9a93b'; x.font = '600 36px Manrope, system-ui, sans-serif'; x.fillText('🏷 ' + t('r_topics'), 90, y); y += 50;
    x.fillStyle = '#fff'; x.font = '400 32px Manrope, system-ui, sans-serif';
    wrapLines(x, r.tags.map((tg) => '#' + tg.tag).join('  '), W - 180).slice(0, 2).forEach((ln) => { x.fillText(ln, 90, y); y += 44; });
    y += 20;
  }
  if (r.top_quote && y < H - 380) {
    x.fillStyle = '#d9a93b'; x.font = '600 36px Manrope, system-ui, sans-serif'; x.fillText('❝ ' + t('r_quote'), 90, y); y += 54;
    x.fillStyle = '#fff'; x.font = 'italic 400 34px Manrope, system-ui, sans-serif';
    const lines = wrapLines(x, '«' + r.top_quote.text + '»', W - 180);
    const room = Math.max(1, Math.floor((H - 260 - y) / 46));
    lines.slice(0, room).forEach((ln, i) => { x.fillText(i === room - 1 && lines.length > room ? ln.slice(0, -1) + '…' : ln, 90, y); y += 46; });
    if (r.top_quote.source) { x.fillStyle = '#dfeee4'; x.font = '400 28px Manrope, system-ui, sans-serif'; x.fillText('— ' + r.top_quote.source, 90, y + 4); }
  }
  x.textAlign = 'center'; x.fillStyle = '#d9a93b'; x.font = '600 38px Manrope, system-ui, sans-serif';
  x.fillText(`❤ ${nf(r.hearts)} ${t('r_hearts')}`, W / 2, H - 170);
  x.fillText('@ilmm_yolida', W / 2, H - 100);
  return c.toDataURL('image/jpeg', 0.85);
}

// ---------- Kirish ekranlari ----------
function notMember() {
  $('nav').innerHTML = ''; $('stats').innerHTML = '';
  $('m').innerHTML = `<div class="card center"><h3>${t('not_member_t')}</h3><p class="mut">${t('not_member_d')}</p>
  <div class="row" style="justify-content:center"><button data-a="gochan">${t('go_channel')}</button><button class="g" data-a="recheck">${t('check')}</button></div></div>`;
}

// ---------- Harakatlar ----------
const A = {
  tab: (d) => enterTab(d.v),
  lang: async (d) => { LANG = d.v; localStorage.setItem('iy_lang', LANG); document.documentElement.lang = LANG; draw(); drawIntro(); if ($('fab')) $('fab').setAttribute('aria-label', t('plus')); api('PATCH', '/me', { lang: LANG }).catch(() => {}); },
  scope: async (d) => { S.feed.scope = d.v; S.feed.loaded = false; draw(); await loadFeed(); draw(); },
  feedmore: async () => { await loadFeed(true); draw(); },
  user: async (d) => { const id = +d.id; if (S.me && id === S.me.id) return enterTab('me'); S.tab = 'me'; S.tagPage = null; S.bookPage = null; const [pr] = await Promise.all([api('GET', '/users/' + id), S.buddy ? null : loadBuddy()]); S.prof = pr; draw(); scrollTo(0, 0); },
  profback: () => { S.prof = null; draw(); },
  follow: async (d) => {
    const j = await api('POST', `/users/${d.id}/follow`);
    if (S.prof && S.prof.user.id === +d.id) { S.prof.following = j.following; S.prof.stats.followers += j.following ? 1 : -1; }
    if (S.users) S.users.users.forEach((u) => { if (u.id === +d.id) { u.following = j.following; u.followers += j.following ? 1 : -1; } });
    haptic(); draw();
  },
  heart: async (d) => {
    const j = await api('POST', `/notes/${d.id}/heart`); haptic();
    eachNote(+d.id, (n) => { n.hearts = j.hearts; n.my_heart = j.mine; }); draw();
  },
  cm: async (d) => {
    const id = +d.id;
    if (S.cm[id]) { delete S.cm[id]; return draw(); }
    S.cm[id] = {}; draw();
    const j = await api('GET', `/notes/${id}/comments`); S.cm[id] = { list: j.comments }; draw();
  },
  cmadd: async (d, b) => {
    const id = +d.id, inp = $('cmx' + id), text = inp ? inp.value.trim() : '';
    if (!text) return;
    b.disabled = true;
    await api('POST', `/notes/${id}/comments`, { text });
    const j = await api('GET', `/notes/${id}/comments`); S.cm[id] = { list: j.comments };
    eachNote(id, (n) => { n.comments = j.comments.length; }); draw();
  },
  cmdel: async (d) => {
    if (!(await confirmBox(t('confirm_del')))) return;
    await api('DELETE', `/comments/${d.id}`);
    const id = +d.note, j = await api('GET', `/notes/${id}/comments`); S.cm[id] = { list: j.comments };
    eachNote(id, (n) => { n.comments = j.comments.length; }); draw();
  },
  send: async (d) => {
    if (!(await confirmBox(t('confirm_send')))) return;
    try { await api('POST', `/notes/${d.id}/send`); eachNote(+d.id, (n) => { n.sent = true; }); toast(t('send_ok')); draw(); }
    catch (e) { if (e.code === 'no_consent') toast(t('no_consent')); else if (e.code === 'already_sent') { eachNote(+d.id, (n) => { n.sent = true; }); draw(); } else showErr(e); }
  },
  ndel: async (d) => {
    if (!(await confirmBox(t('confirm_del')))) return;
    await api('DELETE', `/notes/${d.id}`); const id = +d.id;
    S.feed.items = S.feed.items.filter((n) => n.id !== id);
    if (S.lib) S.lib.notes = S.lib.notes.filter((n) => n.id !== id);
    if (S.prof) S.prof.notes = S.prof.notes.filter((n) => n.id !== id);
    if (S.stats) S.stats.notes = Math.max(0, (S.stats.notes || 1) - 1);
    draw();
  },
  pub: async (d) => {
    let n = null; eachNote(+d.id, (x) => { n = n || x; }); if (!n) return;
    const pub = !n.public;
    await api('PATCH', `/notes/${n.id}`, { public: pub }); eachNote(n.id, (x) => { x.public = pub; });
    toast(pub ? t('now_pub') : t('now_priv')); draw();
  },
  poster: (d) => { let n = null; eachNote(+d.id, (x) => { n = n || x; }); if (n) showPoster(n); },
  rday: (d) => { S.readDay = d.v; draw(); },
  readlog: async (_, b) => {
    const p = parseInt($('pg').value, 10);
    if (!(p >= 0)) return toast(t('need_pages'));
    b.disabled = true;
    const day = S.readDay === 'yesterday' ? localDay(-1) : localDay();
    const j = await api('POST', '/reads', { day, pages: p });
    S.stats = j.stats; S.reads = await api('GET', '/reads');
    if (p > 0) toast(t('read_ok', j.stats.streak)); haptic(); draw();
  },
  badd: async (_, b) => {
    const title = $('bt').value.trim(); if (!title) return toast(t('need_title'));
    b.disabled = true;
    const cover = await resizeCover($('bc').files[0]);
    const total = parseInt(($('btp') && $('btp').value) || '', 10) || 0;
    await api('POST', '/books', { title, author: $('ba').value.trim(), cover, total_pages: total });
    closeSheet(); S.tab = 'mine'; S.seg = 'books'; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null;
    await Promise.all([loadLib(), refreshStats()]); draw(); scrollTo(0, 0);
  },
  bstatus: async (d) => { await api('PATCH', `/books/${d.id}`, { status: d.v }); await loadLib(); await refreshStats(); draw(); },
  bdel: async (d) => {
    if (!(await confirmBox(t('confirm_del_book')))) return;
    await api('DELETE', `/books/${d.id}`); await loadLib(); await refreshStats(); draw();
  },
  fopen: (d) => { S.open = d.key; S.form = { ts: 0 }; draw(); const f = $('fx'); if (f) f.focus(); },
  fclose: () => { S.open = null; draw(); },
  nsave: async (d, b) => {
    const text = $('fx').value.trim(); if (!text) return toast(t('need_text'));
    b.disabled = true;
    const key = d.key, body = { kind: $('fk').value, text, public: $('fpub').checked, tags: ($('ftg') && $('ftg').value) || '' };
    if (key[0] === 'b') { body.book_id = +key.slice(1); body.page = ($('fp') && $('fp').value.trim()) || ''; } else { body.video_id = +key.slice(1); body.ts = S.form.ts; }
    await api('POST', '/notes', body);
    S.open = null; toast(t('saved')); await Promise.all([loadLib(), loadTags()]); await refreshStats(); draw();
  },
  vadd: async (_, b) => {
    const url = $('vu').value.trim();
    if (!/^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//.test(url)) return toast(t('bad_url'));
    b.disabled = true;
    try {
      const j = await api('POST', '/videos', { url, title: $('vt').value.trim() });
      closeSheet(); S.temp = null; S.tab = 'mine'; S.seg = 'video'; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null;
      await loadLib(); S.vid = j.id; draw(); scrollTo(0, 0);
    }
    catch (e) { b.disabled = false; if (e.code === 'bad_url') toast(t('bad_url')); else showErr(e); }
  },
  vkeep: async () => {
    const v = S.temp; if (!v) return;
    const j = await api('POST', '/videos', { url: 'https://youtu.be/' + v.yt, title: v.title });
    S.temp = null; await loadLib(); S.vid = j.id; draw();
  },
  vdel: async (d) => {
    if (!(await confirmBox(t('confirm_del_vid')))) return;
    await api('DELETE', `/videos/${d.id}`); S.vid = null; await loadLib(); await refreshStats(); draw();
  },
  vnote: () => {
    const v = currentVideo(); if (!v || !v.id) return;
    tgTry(() => player.pauseVideo());
    S.open = 'v' + v.id; S.form = { ts: nowTs() }; draw(); const f = $('fx'); if (f) f.focus();
  },
  play: async (d) => {
    const ts = +d.ts || 0;
    if (isVideo() && playerFor === d.yt) return seek(ts);
    if (!S.lib) await loadLib();
    const mineV = S.lib.videos.find((v) => v.yt_id === d.yt && (!d.vid || v.id === +d.vid));
    S.tab = 'mine'; S.seg = 'video'; S.nq = ''; S.open = null; S.prof = null; S.tagPage = null; S.bookPage = null;
    if (mineV) { S.temp = null; S.vid = mineV.id; } else S.temp = { id: null, yt: d.yt, title: d.title || 'YouTube', start: ts };
    draw(); scrollTo(0, 0);
    if (mineV) { const wait = () => (player && player.seekTo ? seek(ts) : setTimeout(wait, 400)); setTimeout(wait, 600); }
  },
  ext: (d) => openExt(d.url),
  cadd: async (_, b) => {
    const title = $('cT').value.trim(), days = parseInt($('cD').value, 10), pages = parseInt($('cP').value, 10);
    if (!title || !(days > 0) || !(pages > 0)) return toast(t('ch_fields'));
    b.disabled = true;
    await api('POST', '/challenges', { title, book: $('cB').value.trim(), days, pages, start: $('cS').value || localDay(), prize: $('cZ').value.trim() });
    toast(t('ch_created')); await loadCh(); draw();
  },
  cjoin: async (d) => { await api('POST', `/challenges/${d.id}/join`); await loadCh(); haptic(); draw(); },
  cleave: async (d) => { if (!(await confirmBox(t('confirm_del')))) return; await api('POST', `/challenges/${d.id}/join`, { leave: true }); await loadCh(); draw(); },
  cdel: async (d) => { if (!(await confirmBox(t('confirm_del')))) return; await api('DELETE', `/challenges/${d.id}`); await loadCh(); draw(); },
  cann: async (d) => {
    if (!(await confirmBox(t('confirm_announce')))) return;
    try { await api('POST', `/challenges/${d.id}/announce`); toast(t('announced')); } catch (e) { showErr(e); }
  },
  lb: (d) => { S.open = S.open === 'lb' + d.id ? null : 'lb' + d.id; draw(); },
  biosave: async () => { const bio = $('bio').value.trim(); await api('PATCH', '/me', { bio }); S.me.bio = bio; toast('✓'); },
  setup: async () => {
    if (!(await confirmBox(t('confirm_setup')))) return;
    const j = await api('POST', '/admin/setup');
    toast(j.webhook && j.menu ? t('setup_ok') : t('err') + ' ' + (j.detail || ''));
    await loadAdmin(); draw();
  },
  tag: async (d) => {
    S.tagPage = { tag: d.v, data: null }; S.bookPage = null; S.open = null; draw(); scrollTo(0, 0);
    const j = await api('GET', '/tag?t=' + encodeURIComponent(d.v));
    if (S.tagPage && S.tagPage.tag === d.v) { S.tagPage.data = j; draw(); }
  },
  tagback: () => { S.tagPage = null; draw(); },
  ropen: (d) => {
    S.recErr = false; if (rec && rec.mr) stopRec(true); rec = null;
    if (d.key[0] === 'v') { tgTry(() => player.pauseVideo()); S.form = { ts: nowTs() }; }
    S.open = 'r' + d.key; draw();
  },
  rclose: () => { if (rec && rec.mr) stopRec(true); rec = null; S.open = null; draw(); },
  rstart: (d) => startRec(d.key),
  rstop: () => stopRec(),
  rsave: async (_, b) => {
    if (!rec || !rec.blob) return;
    b.disabled = true;
    const audio = await blobToDataUrl(rec.blob);
    const key = rec.key, body = { audio, sec: rec.sec, text: $('rtx').value.trim(), tags: $('rtg').value, public: $('rpub').checked };
    if (key[0] === 'b') body.book_id = +key.slice(1); else { body.video_id = +key.slice(1); body.ts = S.form.ts || 0; }
    try { await api('POST', '/voice', body); }
    catch (e) { b.disabled = false; if (e.code === 'start_bot') { toast(t('start_bot')); openTg(BOT_URL); return; } throw e; }
    URL.revokeObjectURL(rec.url); rec = null; S.open = null; toast(t('voice_saved'));
    await Promise.all([loadLib(), loadTags()]); await refreshStats(); draw();
  },
  vattach: async (d) => {
    const key = d.key, body = { public: false };
    if (key[0] === 'b') body.book_id = +key.slice(1); else { body.video_id = +key.slice(1); body.ts = nowTs(); }
    await api('POST', '/voice/attach', body); toast(t('voice_saved')); await loadLib(); await refreshStats(); draw();
  },
  vdiscard: async () => { if (!(await confirmBox(t('confirm_del')))) return; await api('POST', '/voice/discard'); await loadLib(); draw(); },
  vplay: (d) => playVoice(+d.id),
  binv: async (d) => {
    try { const j = await api('POST', `/users/${d.id}/buddy`); toast(j.status === 'active' ? t('buddy_now') : t('invite_sent')); }
    catch (e) { if (e.code === 'have_buddy' || e.code === 'they_have_buddy') return toast(t(e.code)); throw e; }
    await loadBuddy(); draw();
  },
  bacc: async (d) => {
    try { await api('POST', `/buddy/${d.id}/accept`); toast(t('buddy_now')); }
    catch (e) { if (e.code === 'have_buddy' || e.code === 'they_have_buddy') return toast(t(e.code)); throw e; }
    await loadBuddy(); draw();
  },
  brem: async (d) => { if (!(await confirmBox(t('confirm_del')))) return; await api('POST', `/buddy/${d.id}/remove`); await loadBuddy(); draw(); },
  bnudge: async () => {
    try { await api('POST', '/buddy/nudge'); toast(t('nudge_ok')); } catch (e) { if (e.code !== 'already_nudged') throw e; }
    await loadBuddy(); draw();
  },
  remsave: async () => {
    const body = { remind_on: $('ron').checked, remind_at: $('rat').value || '21:00', recall_on: $('rrc').checked, tz_min: -new Date().getTimezoneOffset() };
    await api('PATCH', '/me', body); Object.assign(S.me, body); toast(t('remind_saved'));
  },
  report: async (d, b) => {
    b.disabled = true;
    try { const r = await api('GET', '/report?year=' + d.v); const img = await makeReport(r); imageModal(t('report') + ' ' + r.year, img, null); }
    finally { b.disabled = false; }
  },
  sheet: (d) => {
    S.sheet = d.v; drawSheet();
    if (d.v === 'note' && !S.lib) loadLib().then(() => { if (S.sheet === 'note') { sheetKey = null; drawSheet(); } }).catch(showErr);
  },
  shclose: () => closeSheet(),
  shpages: async (_, b) => {
    const p = parseInt($('shp').value, 10);
    if (!(p >= 0)) return toast(t('need_pages'));
    b.disabled = true;
    const j = await api('POST', '/reads', { day: localDay(), pages: p });
    S.stats = j.stats; if (S.reads) S.reads = await api('GET', '/reads');
    closeSheet(); if (p > 0) toast(t('read_ok', j.stats.streak)); haptic(); draw();
  },
  shpick: (d) => {
    const key = d.key; closeSheet();
    S.tab = 'mine'; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null;
    if (key[0] === 'b') { S.seg = 'books'; S.open = key; S.form = { ts: 0 }; draw(); }
    else { S.seg = 'video'; S.temp = null; S.vid = +key.slice(1); S.open = null; draw(); }
    const target = key[0] === 'b' ? $('fx') : $('pshell');
    if (target) { tgTry(() => target.scrollIntoView({ block: 'center' })); if (key[0] === 'b') target.focus(); }
  },
  gshide: () => { localStorage.setItem('iy_gs', '1'); draw(); },
  seg: (d) => { S.seg = d.v; S.open = null; draw(); },
  popen: (d) => { S.open = S.open === 'p' + d.id ? null : 'p' + d.id; draw(); const f = $('pc' + d.id); if (f) f.focus(); },
  psave: async (d, b) => {
    b.disabled = true;
    const body = { cur_page: parseInt($('pc' + d.id).value, 10) || 0 };
    const tp = $('pt' + d.id).value.trim(); if (tp) body.total_pages = parseInt(tp, 10) || 0;
    const j = await api('PATCH', `/books/${d.id}`, body);
    S.open = null; if (j.auto_done) toast(t('prog_done')); else toast('✓');
    await loadLib(); if (j.auto_done) await refreshStats(); haptic(); draw();
  },
  book: async (d) => {
    S.bookPage = { id: +d.id, data: null }; S.open = null; draw(); scrollTo(0, 0);
    const j = await api('GET', '/book/' + d.id);
    if (S.bookPage && S.bookPage.id === +d.id) { S.bookPage.data = j; draw(); }
  },
  bookback: () => { S.bookPage = null; draw(); },
  bookmine: (d) => { S.bookPage = null; S.tab = 'mine'; S.seg = 'books'; S.nq = ''; S.prof = null; S.tagPage = null; draw(); const el = document.querySelector(`[data-a=book][data-id="${d.id}"]`); if (el) tgTry(() => el.scrollIntoView({ block: 'center' })); if (!S.lib) loadLib().then(draw); },
  metoo: async (_, b) => {
    const D = S.bookPage && S.bookPage.data; if (!D) return;
    b.disabled = true;
    const j = await api('POST', '/books', { title: D.book.title, author: D.book.author, cover: D.book.cover || '' });
    D.my_book_id = j.id; toast(t('me_too_ok'));
    await Promise.all([loadLib(), refreshStats()]);
    S.bookPage.data = await api('GET', '/book/' + S.bookPage.id); draw();
  },
  inext: () => { if (S.intro < 2) { S.intro += 1; drawIntro(); } else endIntro(); },
  iskip: () => endIntro(),
  how: () => { S.intro = 0; drawIntro(); },
  weeklyshow: async (_, b) => { b.disabled = true; S.weekly = await api('GET', '/admin/weekly'); draw(); },
  weeklysend: async () => {
    if (!(await confirmBox(t('confirm_weekly')))) return;
    try { await api('POST', '/admin/weekly/send'); toast(t('announced')); } catch (e) { if (e.code === 'empty') toast(t('weekly_empty')); else showErr(e); }
  },
  gochan: () => openTg(CHANNEL_URL),
  recheck: () => boot(),
};

document.addEventListener('click', async (e) => {
  if (e.target.id === 'sheetbg') return closeSheet();
  const b = e.target.closest('[data-a]');
  if (!b || b.closest('.modal')) return;
  const fn = A[b.dataset.a];
  if (!fn) return;
  try { await fn(b.dataset, b); } catch (er) { if (b.isConnected) b.disabled = false; showErr(er); }
});
document.addEventListener('change', async (e) => {
  const el = e.target;
  try {
    if (el.id === 'cons') { await api('PATCH', '/me', { consent: el.checked }); S.me.consent = el.checked; }
    else if (el.id === 'vs') { if (el.value) { S.temp = null; S.vid = +el.value; } S.open = null; draw(); }
  } catch (er) { showErr(er); }
});
let qTimer = null;
let nTimer = null;
document.addEventListener('input', (e) => {
  if (e.target.id === 'nq') {
    clearTimeout(nTimer);
    nTimer = setTimeout(() => {
      S.nq = e.target.value.trim(); S.open = null;
      const pos = e.target.selectionStart; draw();
      const q = $('nq'); if (q) { q.focus(); tgTry(() => q.setSelectionRange(pos, pos)); }
    }, 250);
    return;
  }
  if (e.target.id !== 'uq') return;
  clearTimeout(qTimer);
  qTimer = setTimeout(async () => {
    S.q = e.target.value.trim();
    try { await loadUsers(); } catch (er) { return showErr(er); }
    const pos = e.target.selectionStart; draw();
    const q = $('uq'); if (q) { q.focus(); tgTry(() => q.setSelectionRange(pos, pos)); }
  }, 350);
});

// ---------- Ishga tushirish ----------
async function boot() {
  document.documentElement.lang = LANG;
  if (TG) {
    tgTry(() => TG.ready()); tgTry(() => TG.expand());
    document.documentElement.dataset.theme = TG.colorScheme === 'dark' ? 'dark' : 'light';
    tgTry(() => TG.onEvent('themeChanged', () => { document.documentElement.dataset.theme = TG.colorScheme === 'dark' ? 'dark' : 'light'; }));
    tgTry(() => TG.setHeaderColor('#0f4a32')); tgTry(() => TG.setBottomBarColor && TG.setBottomBarColor('#0f4a32'));
  }
  header();
  if (!TG || !TG.initData) {
    $('nav').innerHTML = '';
    $('m').innerHTML = `<div class="card center"><p>${t('open_in_tg')}</p><button data-a="ext" data-url="${BOT_URL}">${t('open_bot')}</button></div>`;
    return;
  }
  $('m').innerHTML = `<div class="card mut">${t('loading')}</div>`;
  try { await loadMe(); }
  catch (e) { if (e.code === 'not_member') return notMember(); $('m').innerHTML = `<div class="card">${esc(e.code === 'server_not_configured' ? t('err_cfg') : e.code === 'auth' ? t('err_auth') : t('err'))}</div>`; return; }
  document.documentElement.lang = LANG;
  if (!$('fab')) { const f = document.createElement('button'); f.id = 'fab'; f.dataset.a = 'sheet'; f.dataset.v = 'menu'; document.body.append(f); }
  $('fab').setAttribute('aria-label', t('plus')); $('fab').textContent = '+';
  if (localStorage.getItem('iy_intro') !== '1') { S.intro = 0; drawIntro(); }
  await enterTab('feed');
  // Ilmlarim ma'lumotini oldindan yuklab qo'yamiz (video tugmalari uchun)
  loadLib().catch(() => {});
}
boot();
})();
