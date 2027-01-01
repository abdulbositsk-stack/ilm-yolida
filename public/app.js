// Ilm yo'lida — Telegram mini ilovasi (front end)
(() => {
'use strict';
const TG = window.Telegram && window.Telegram.WebApp;
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const localDay = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const addDays = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const MONTH_UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (d) => { const m = +d.slice(5, 7) - 1, dd = +d.slice(8, 10), x = d.length > 10 ? ' · ' + (LANG === 'en' ? 'extra' : "qo'shimcha") : ''; return (LANG === 'en' ? `${MONTH_EN[m]} ${dd}` : `${dd}-${MONTH_UZ[m]}`) + x; };
const fmtTs = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(x); };
const CHANNEL_URL = 'https://t.me/ilmm_yolida';
const BOT_URL = 'https://t.me/ilmm_yolidabot';

// ---------- Tarjimalar (O'zbek lotin / English) ----------
const T = {
  nf_author: ["Kim aytgan (muallif, so'zlovchi)", 'Who said it (author, speaker)'], nf_font: ['Shrift', 'Font'], nf_tpl: ["Karta ko'rinishi", 'Card style'], nf_start: ['Tayyor shablon', 'Ready template'],
  fonts: { '': ['Oddiy', 'Plain'], serif: ['Kitobiy', 'Bookish'], hand: ["Qo'lyozma", 'Handwritten'], deco: ['Bezakli', 'Elegant'] },
  tpls: { '': ['Yashil', 'Green'], gold: ['Oltin', 'Gold'], light: ['Oq qog\'oz', 'White paper'], dark: ['Tungi', 'Night'], sky: ['Osmon', 'Sky'], rose: ['Gul', 'Rose'] },
  seg_learn: ["✍️ O'rganganlarim", '✍️ Learnings'], lr_all: ['Hammasi', 'All'], lr_q: ['Iqtiboslar', 'Quotes'], lr_s: ['Xulosalar', 'Summaries'], lr_n: ['Qaydlar', 'Notes'],
  lr_search: ["🔎 Mavzu, muallif yoki kitob bo'yicha qidiring", '🔎 Search by topic, author or book'], lr_empty: ["Hali yozuv yo'q. Kitob yoki video haqida birinchi iqtibos, xulosa yoki qaydni yozing.", 'No notes yet. Write your first quote, summary or note.'],
  lr_mine_n: ['Sizda: {0} ta', 'Yours: {0}'], lr_others: ["Boshqa a'zolarning ochiq yozuvlari", "Other members' public notes"], lr_write: ['✍️ Yangi yozuv', '✍️ New note'], lr_none_kind: ["Bu turda yozuv yo'q.", 'No notes of this kind.'],
  starters: { q: [['«...»', '«...»']], s: [["💡 Asosiy fikr: \n📌 Misol: \n✅ Amalda qo'llayman: ", '💡 Main idea: \n📌 Example: \n✅ I will apply: '], ["1) \n2) \n3) \n\nXulosa: ", '1) \n2) \n3) \n\nSummary: ']], n: [['❓ Savol: \n🔎 Izoh: ', '❓ Question: \n🔎 Comment: '], ["📝 Eslab qolish kerak: ", '📝 Remember: ']] },
  share_note: ['🔗 Ulashish', '🔗 Share'], vid_notes: ['{0} ta yozuv', '{0} notes'], vid_open: ['Ochish', 'Open'], v_have: ["Bu video ro'yxatingizda bor edi, o'shani ochdim.", 'This video was already in your list.'],
  tagline: ["Tingla, o'qi, yoz, ulash", 'Listen, read, write, share'],
  st_streak: ['kun ketma-ket', 'day streak'], st_books: ['kitob tugatildi', 'books finished'], st_notes: ['yozuv', 'notes'],
  tab_feed: ['Lenta', 'Feed'], tab_mine: ["O'rganganlarim", 'Learnings'], tab_ch: ['Chellenj', 'Challenges'], tab_me: ['Profil', 'Profile'],
  feed_following: ['Obunalarim', 'Following'], feed_all: ['Hammasi', 'Everyone'],
  feed_empty: ["Hali hech narsa yo'q. \"Hammasi\" bo'limida a'zolar yozuvlarini ko'ring va yoqqanlariga obuna bo'ling.", 'Nothing yet. Open "Everyone" to see members\' notes and follow the ones you like.'],
  more: ["Yana ko'rsatish", 'Show more'],
  k_q: ['Iqtibos', 'Quote'], k_s: ['Xulosa', 'Summary'], k_n: ['Qayd', 'Note'],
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
  video_room: ['Videolarim', 'My videos'], add_yt: ["YouTube havolasini qo'shing", 'Add a YouTube link'], vid_title: ["Nomi (bo'sh qoldirsangiz YouTube'dan olinadi)", 'Title (leave empty to take it from YouTube)'],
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
  you: ['Siz', 'You'], heart: ['Yurak', 'Heart'],
  rx_heart: ['Yoqdi', 'Loved it'], rx_read: ["O'qidim", 'Read it'], rx_idea: ['Foydali', 'Useful'], rx_think: ["O'ylantirdi", 'Made me think'], rx_save: ["Saqlab qo'ydim", 'Saved'], rx_you: ['Siz: {0}', 'You: {0}'], loading: ['Yuklanmoqda…', 'Loading…'],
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
  seg_books: ['📖 Kitoblar', '📖 Books'], seg_video: ['🎬 Videolarim', '🎬 My videos'],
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
  i3_t: ['🏁 Kitob chellenjlari', '🏁 Book challenges'], i3_d: ["Bosh sahifadagi chellenj kartasini oching va qadamlarni birma-bir bajaring: kitob tanlash, kirish sharti, admin tasdig'i, guruh. Har bir qadamda nima qilish kerakligi yozilgan.", 'Open the challenge card on the home screen and follow the steps one by one: pick a book, meet a condition, admin approval, the group. Each step says exactly what to do.'],
  next: ['Keyingisi', 'Next'], skip: ["O'tkazib yuborish", 'Skip'], start: ['Boshladik!', "Let's start!"],
  weekly: ['🏆 Haftalik eng faollar', '🏆 Most active this week'], weekly_d: ["Oxirgi 7 kun natijasi kanal uchun tayyor post bo'lib chiqadi. Kanalga faqat siz bosganingizda yuboriladi. Faqat roziligi bor a'zolar nomi chiqadi.", "A ready post with the last 7 days' results. It goes to the channel only when you tap send. Only members who consented are named."],
  weekly_show: ["Postni ko'rish", 'Preview the post'], weekly_send: ['Kanalga yuborish', 'Send to channel'], weekly_hidden: ["{0} a'zo roziligi yo'qligi uchun ro'yxatga kirmadi.", '{0} members are left out because they have not consented.'],
  weekly_empty: ["Bu hafta ro'yxatga kiradigan natija yo'q.", 'No results to list this week.'], confirm_weekly: ["Haftalik natija kanalga chiqadi. Yuboraymi?", "This week's results will be posted to the channel. Send it?"],
  tab_home: ['Asosiy', 'Home'], tab_books: ['Kitoblarim', 'My books'], tab_videos: ['Videolarim', 'My videos'], tab_blog: ['Shaxsiy sahifam', 'My page'], hs_home: ['Bugun', 'Today'],
  blog_d: ["Ochiq qilgan iqtibos, xulosa va qaydlaringiz shu yerda blog kabi tartib bilan chiqadi.", 'Your public quotes, summaries and notes appear here like a blog.'], blog_empty: ["Hali ochiq yozuv yo'q. O'rganganlarimdagi yozuvda «Ochiq qilish»ni bosing.", 'No public notes yet.'],
  blog_edit: ['✏️ Profil va sozlamalar', '✏️ Profile and settings'], my_profile: ['Profilim', 'My profile'], pg_short: ['bet', 'pages'], hello: ['Assalomu alaykum, {0}', 'Hello, {0}'],
  goal_today: ['Bugungi maqsad', "Today's goal"], goal_done: ['Bugungi maqsad bajarildi! 🎉', "Today's goal is done! 🎉"], goal_left: ['Yana {0} bet qoldi', '{0} pages to go'],
  log_pages: ['Betlarni belgilash', 'Log pages'], goal_change: ["Maqsadni o'zgartirish", 'Change goal'], goal_hint: ['Kunlik maqsadingiz: {0} bet', 'Your daily goal: {0} pages'],
  continue: ['Davom ettirish', 'Continue reading'], all_n: ['Barchasi ({0})', 'All ({0})'], all: ['Barchasi', 'All'],
  no_reading: ["Hozir o'qiyotgan kitobingiz yo'q. Qo'shing, shu yerda progressi ko'rinadi.", "You aren't reading a book right now. Add one and its progress shows here."],
  popular_books: ["Jamoada ko'p o'qilayotgan", 'Popular in the community'], readers_n: ['{0} kishi', '{0} readers'], pop_empty: ["A'zolar kitob qo'shganda shu yerda ko'rinadi.", 'Books appear here as members add them.'],
  new_notes: ['Yangi yozuvlar', 'New notes'], to_feed: ['Lentaga', 'Feed'],
  start_reading: ["O'qishni boshladim", 'Start reading'], st_want: ["o'qimoqchiman", 'want to read'],
  sh_reading: ["O'qiyapman", 'Reading'], sh_done: ['Tugatdim', 'Finished'], sh_want: ["O'qimoqchiman", 'Want to read'], pages_n: ['{0} bet', '{0} pages'],
  want_empty: ["O'qimoqchi bo'lgan kitoblaringizni shu ro'yxatga yig'ing.", 'Collect the books you want to read here.'], done_empty: ["Tugatgan kitoblaringiz shu yerda ko'rinadi.", 'Books you finish show up here.'],
  add_want: ["O'qimoqchi bo'lgan kitob", 'Book I want to read'],
  cards: ['Takrorlash', 'Review cards'], cards_none: ["Takrorlash uchun avval iqtibos yoki xulosa yozing.", 'Write a quote or summary first to review it here.'],
  cards_done: ["Bugungi takrorlash tugadi! 🎉 Keyingilari o'z vaqtida qaytib chiqadi.", "Today's review is done! 🎉 The rest come back when they're due."], cards_again: ['Hammasini yana bir marta', 'Go through all again'],
  cards_left: ['{0} ta qoldi', '{0} left'], cards_q: ['Bu iqtibos qaysi kitobdan?', 'Which book is this quote from?'], cards_s: ['Bu xulosa qaysi kitob haqida?', 'Which book is this summary about?'],
  cards_tap: ["Javobni ko'rish uchun bosing", 'Tap to see the answer'], cards_ans: ['Javob', 'Answer'], cards_again1: ["Yana ko'rsat", 'Show again'], cards_ok: ['Esladim', 'I remembered'],
  cards_hint: ["«Esladim» desangiz, karta 1, 3, 7, 14 kundan keyin qaytadi. Eslay olmaganingiz shu bugun yana chiqadi.", 'Cards you remember come back after 1, 3, 7, 14 days. The ones you missed come back today.'],
  cards_due: ['{0} ta karta takrorlashni kutyapti', '{0} cards are due'], cards_none_due: ['Bugun takrorlash yo\'q, hammasi o\'z vaqtida', 'Nothing due today'], cards_start: ['Boshlash', 'Start'],
  ch_edit: ['Chellenjni tahrirlash', 'Edit challenge'], ch_name_l: ['Nomi', 'Name'], ch_winners: ["G'oliblar soni", 'Number of winners'], ch_prize_l: ["Sovg'a", 'Prize'],
  ch_descr: ['Qoidalar va izoh (ixtiyoriy)', 'Rules and notes (optional)'], ch_descr_ph: ["Masalan: har kuni o'qigan betingizni ilovada belgilang. G'oliblar kanalda e'lon qilinadi.", 'E.g. log your pages in the app every day. Winners are announced in the channel.'],
  r_day: ['Kunlik', 'Today'], r_week: ['Haftalik', 'This week'], r_month: ['Oylik', 'This month'], rank_empty: ["Bu davrda hali hech kim bet belgilamagan.", 'Nobody has logged pages in this period yet.'],
  ch_dayn: ['{0}-kun / {1}', 'Day {0} of {1}'], ch_in: ['{0} kundan keyin', 'In {0} days'], ch_today: ['bugun {0}/{1} bet', 'today {0}/{1} pages'],
  ch_winners_n: ["{0} g'olibga", 'for {0} winners'], ch_joined: ["Qo'shilgansiz", 'Joined'], ch_more: ['Batafsil', 'Details'], ch_past: ['Tugagan chellenjlar', 'Past challenges'],
  ch_members: ['ishtirokchi', 'members'], ch_finished: ['oxirigacha yetdi', 'finished'], ch_ontrack: ["hamma kunni bajargan", 'on track'], ch_prizes: ["sovg'a", 'prizes'],
  ch_rules: ['Shartlar', 'Rules'], ch_rule: ["Har kim o'zi tanlagan bitta kitobni oxirigacha o'qishni maqsad qiladi. Har kuni kamida {0} bet o'qing va ilovada qaysi betdan qaysi betgacha o'qiganingizni, iqtibos va xulosangizni yozing. G'oliblar eng muntazam o'qiganlar: {1} kunning har birida me'yorni bajarganlar orasidan eng ko'p bet o'qigan {2} kishi 1-, 2-, 3-o'rinlarni oladi va sovg'a kitoblardan o'zi yoqtirganini tanlaydi.", 'Everyone picks one book and aims to finish it. Read at least {0} pages a day and log in the app which pages you read, a quote and your takeaway. Winners are the most consistent readers: among those who met the goal on every one of the {1} days, the {2} who read the most pages take 1st, 2nd and 3rd place and each picks a prize book they like.'],
  cj_title: ['Qaysi kitobni o\'qiysiz?', 'Which book will you read?'], cj_d: ["Chellenj davomida shu kitobni tugatishni maqsad qilasiz.", 'You aim to finish this book during the challenge.'],
  cj_shelf: ['Javonimdan', 'From my shelf'], cj_new: ['Yangi kitob', 'New book'], cj_total: ['Kitob necha bet?', 'How many pages?'], cj_go: ["Kitob bilan qo'shilish", 'Join with this book'], cj_need: ['Kitobni tanlang yoki nomini yozing', 'Pick a book or type its title'],
  ce_title: ['📒 Kunlik kundalik', '📒 Daily log'], ce_from: ['Qaysi betdan', 'From page'], ce_to: ['Qaysi betgacha', 'To page'], ce_q: ['Iqtiboslar', 'Quotes'], ce_q_ph: ["Bugun yoqqan jumlalar", 'Lines you liked today'], ce_s: ['Xulosa', 'Takeaway'], ce_s_ph: ["Bugun nimani o'rgandingiz?", 'What did you learn today?'],
  ce_save: ['Saqlash', 'Save'], ce_saved: ["Saqlandi! {0} bet. Admin ko'rib chiqadi.", 'Saved! {0} pages. The admin will review it.'], ce_low: ["Saqlandi, lekin bugungi me'yor {0} bet.", "Saved, but today's minimum is {0} pages."], ce_bad: ["Betlarni to'g'ri yozing: oxirgi bet birinchidan katta bo'lsin", 'Check the pages: the last page must be after the first'],
  ex_btn: ['🟡 Muhim sabab', '🟡 Important reason'], ex_d: ["Kunni o'tkazib yuborsangiz yoki muhim ish bilan vaqt topa olmasangiz, adminga sababini yozing. Admin tasdiqlasa, chellenjda davom etasiz, lekin o'rinlarga talabgorlikdan chiqasiz.", "If you miss a day or can't make time because of something important, tell the admin why. If the admin approves, you stay in the challenge but can no longer compete for places."],
  ex_day: ['Qaysi kun', 'Which day'], ex_ph: ['Sababni qisqa yozing', 'Briefly write the reason'], ex_send: ['Adminga yuborish', 'Send to the admin'], ex_sent: ["Yuborildi, admin ko'rib chiqadi", 'Sent, the admin will review it'],
  ex_st_new: ["Admin ko'rmoqda", 'With the admin'], ex_st_ok: ['Qabul qilindi', 'Approved'], ex_st_no: ['Qabul qilinmadi', 'Not approved'], ex_title: ['Muhim sabablar', 'Important reasons'],
  ex_ok: ['Tasdiqlash', 'Approve'], ex_no: ['Rad etish', 'Decline'], ex_none: ["Yangi sabab yo'q.", 'No new reasons.'],
  st_stop: ["⛔ {0} kun sababsiz qoldirilgani uchun chellenj siz uchun to'xtatildi. O'qishni belgilashda davom etishingiz mumkin, lekin guruhga karta yuborib bo'lmaydi.", "⛔ The challenge stopped for you after {0} missed days without a reason. You can keep logging, but you can't share cards to the group."],
  el_rule2: ["Muhim sabab bilan qoldirilgan kun sizni chellenjda qoldiradi, lekin o'rinlarga talabgorlikdan chiqaradi. Jami {0} kun sababsiz qoldirilsa, chellenj o'sha ishtirokchi uchun to'xtatiladi.", 'A day missed with an approved reason keeps you in the challenge, but you can no longer compete for places. After {0} missed days in total without a reason, the challenge stops for that participant.'],
  gst_title: ['📣 Guruhga kunlik statistika', '📣 Daily stats to the group'], gst_d: ["Har kuni 23:59 dan keyin bot kechagi natijalarni guruhga yozadi. Avval botni guruhga admin qilib qo'shing va guruhda /ulash deb yozing.", 'After 23:59 each day the bot posts the results to the group. First add the bot to the group as an admin and send /ulash in the group.'],
  gst_bound: ['✓ Guruh ulangan', '✓ Group connected'], gst_unbound: ["Guruh hali ulanmagan", 'Group not connected yet'], gst_on: ['Statistikani yoqish', 'Turn stats on'], gst_off: ["Statistikani o'chirish", 'Turn stats off'], gst_is_on: ['Yoqilgan', 'On'], gst_is_off: ["O'chiq", 'Off'], gst_prev: ["Namuna (kechagi kun)", 'Preview (yesterday)'], gst_confirm: ["Har kuni 23:59 dan keyin bot guruhga ishtirokchilar ismi va natijalarini yozadi. Yoqaymi?", "Every day after 23:59 the bot will post participants' names and results to the group. Turn on?"],
  pc_stopped: ["Chellenj siz uchun to'xtatilgan, guruhga karta yuborib bo'lmaydi", "The challenge stopped for you, so you can't share to the group"],
  jp_title: ["🏁 Chellenjga qo'shilish yo'li", '🏁 How to join'], jp_d: ["Qadamlarni birma-bir bajaring. Har bir qadamda bitta ish bor.", 'Follow the steps one by one. Each step has one thing to do.'],
  js1: ["Chellenjga yoziling va kitobingizni tanlang", 'Sign up and pick your book'], js1_h: ["Chellenj davomida o'qiydigan kitobingiz", 'The book you will read during the challenge'],
  js2: ["Kirish shartlaridan birini bajaring", 'Complete one access condition'], js2_h: ["3 yo'ldan bittasi yetarli", 'Any one of the 3 is enough'],
  js3: ["Admin tasdig'ini kuting", 'Wait for admin approval'], js3_h: ["Tasdiqlangach bot sizga xabar beradi", 'The bot tells you once approved'],
  js4: ["Chellenj guruhiga qo'shiling", 'Join the challenge group'], js4_h: ["Har kuni dalil kartasini shu guruhga ulashasiz", 'You share your daily proof card there'],
  js1_ok: ["✅ 1-qadam bajarildi. Endi 2-qadam: kirish shartlaridan birini tanlang.", '✅ Step 1 done. Now step 2: pick one access condition.'],
  js_next: ['{0}-qadam: {1}', 'Step {0}: {1}'], js_go: ['Davom etish', 'Continue'], js_choose: ["Qaysi yo'l sizga qulay? Bittasini tanlang:", 'Which way suits you? Pick one:'],
  js_other: ["◀ Boshqa yo'lni tanlash", '◀ Pick another way'], js_inv: ["Kanalga {0} ta do'st", '{0} friends to the channel'], js_pay: ["{0} so'm depozit", '{0} so‘m deposit'], js_ref: ["Chellenjga {0} ta do'st", '{0} friends to the challenge'],
  js_ready: ["✅ Siz ro'yxatdasiz", "✅ You're in"], js_ready_d: ['Chellenj {0} kuni boshlanadi. Shu kuni ilovada birinchi kundaligingizni yozasiz.', 'The challenge starts on {0}. That day you write your first log in the app.'],
  pz_free: ["Qo'shilish bepul. Kitob sovg'alari uchun bellashish ixtiyoriy: qo'shilgach «🎁 Sovg'a yo'li»da qo'shilish yopilguncha 3 shartdan birini bajarasiz.", 'Joining is free. Competing for the book prizes is optional: after joining, complete one of 3 conditions under «Prize track».'],
  pz_title: ["Sovg'a yo'li", 'Prize track'], pz_d: ["Chellenjda hamma bepul qatnashadi. Kitob sovg'alari uchun bellashmoqchi bo'lsangiz, quyidagi 3 shartdan birini {0} soat 23:59 gacha bajaring.", 'Everyone takes part for free. To compete for the book prizes, complete any one of these 3 by 23:59 on {0}.'], pz_closed: ["🎁 Sovg'a yo'li {0} soat 23:59 da yopildi. Chellenjda davom etasiz, lekin sovg'a uchun bellashmaysiz.", 'The prize track closed at 23:59 on {0}. You stay in the challenge without competing for prizes.'], pz_in: ["Siz sovg'a yo'lidasiz: kitob sovg'alari uchun bellashasiz", "You're on the prize track"], pz_no: ["Sovg'a uchun bellashish uchun 3 shartdan birini bajaring", 'Complete one condition to compete for prizes'],
  js_rules: ["📋 Qoidalar va sovg'alar", '📋 Rules and prizes'], js_book_ok: ['Kitob: {0}', 'Book: {0}'],
  ac_title: ['🔑 Qatnashish shartlari', '🔑 How to get access'], ac_d: ["Chellenjda qatnashish uchun quyidagi 3 yo'ldan bittasini bajaring. Bajarilgach «Bajarildi» tugmasi yonadi: bosing, admin tasdiqlagach chellenj guruhiga kirish yo'li ochiladi.", 'Complete any one of these 3. When done, the «Done» button lights up: press it, and after the admin approves, the group link opens.'],
  ac_inv: ["Kanalga {0} ta do'stingizni shaxsiy havolangiz orqali taklif qiling. Ular 2-yanvarda ham kanalda bo'lishi kerak.", 'Invite {0} friends to the channel with your personal link. They must still be in the channel on January 2.'],
  ac_pay: ["{0} so'm depozit to'lang: karta orqali yoki naqd. Chellenj shartlarini to'liq bajarsangiz, pul 22–25-yanvar kunlari qaytariladi.", 'Pay a {0} so‘m deposit by card or in cash. If you meet all the challenge conditions, it is returned on January 22–25.'],
  ac_ref: ["Chellenjga {0} ta do'stingizni taklif qiling: ular sizning havolangiz orqali qo'shilib, kirish olishsa, shart bajariladi.", 'Invite {0} friends to the challenge: once they join through your link and get access, this is done.'],
  ac_ok: ['✓ Kirish ochilgan', '✓ Access granted'], ac_done: ['✅ Bajarildi', '✅ Done'], ac_link_fail: ["Havola hozir yaratilmadi. Admin bilan bog'laning.", "Couldn't create the link right now. Please contact the admin."], ac_inv_note: ["Har bir do'stingiz qo'shilganda bot sizga nechta qolganini yozadi.", 'The bot tells you how many are left each time a friend joins.'], ac_rv: ["⏳ So'rovingiz admin tasdig'ini kutyapti. Tasdiqlangach shu yerda guruhga kirish tugmasi ochiladi va bot sizga xabar beradi.", '⏳ Waiting for admin approval.'],
  ac_group_d: ["Tugmani bosing va guruhga qo'shilish so'rovini yuboring: bot sizni avtomatik qabul qiladi.", 'Press it and send a join request: the bot will accept you.'], ac_sent: ["So'rov adminga yuborildi", 'Sent to the admin'],
  ad_rv: ["Kirish so'rovlari", 'Access requests'], ad_ok: ['Tasdiqlash', 'Approve'], ad_no: ['Rad etish', 'Decline'], ac_by: { invite: ["do'stlar kanalga taklif qilindi", 'invited friends'], pay: ["depozit to'langan", 'deposit paid'], ref: ["do'stlar chellenjga taklif qilindi", 'referred friends'], admin: ['admin ochgan', 'granted by admin'] },
  ac_need: ["Kundalik yozish uchun avval kirish shartlaridan birini bajaring.", 'Complete one of the access conditions before logging.'],
  ac_link: ['Havolani olish', 'Get my link'], ac_copy: ['Nusxalash', 'Copy'], ac_share: ['Ulashish', 'Share'], ac_prog: ['{0} / {1}', '{0} / {1}'],
  ac_card: ["Karta orqali to'lash", 'Pay by card'], ac_cash: ["Naqd to'layman", "I'll pay in cash"], ac_card_d: ["{0} so'mni shu kartaga o'tkazing va chek rasmini yuklang:", 'Transfer {0} so‘m to this card and upload the receipt:'],
  ac_receipt: ['Chek rasmi', 'Receipt photo'], ac_send: ['Yuborish', 'Send'], ac_wait: ['⏳ Tasdiqlash kutilyapti', '⏳ Waiting for confirmation'], ac_no: ["To'lov tasdiqlanmadi. Qayta yuborishingiz mumkin.", 'Payment not confirmed. You can send it again.'], ac_nocard: ["Admin hali to'lov kartasini kiritmagan.", "The admin hasn't added a payment card yet."], ac_cash_ok: ["Yuborildi. Pulni adminga topshirganingizdan keyin admin tasdiqlaydi.", 'Sent. The admin confirms once you hand over the money.'],
  ac_refunded: ["✓ Depozit qaytarildi", '✓ Deposit returned'], ac_friends: ["Qo'shilganlar: {0}", 'Joined: {0}'], ac_share_t: ["«Ilm yo'lida» kitob chellenjiga qo'shiling!", "Join the Ilm yo'lida book challenge!"],
  ch_gated: ["Kirish shartlari (3 yo'ldan biri)", 'Access conditions (any one of 3)'], ch_amt: ["Depozit (so'm)", 'Deposit (so‘m)'], ch_card: ["To'lov kartasi (faqat to'lovchilarga ko'rinadi)", 'Payment card (shown only to people paying)'], ch_card_set: ['Kiritilgan: •••• {0}. O\'zgartirish uchun yangisini yozing.', 'Saved: •••• {0}. Type a new one to change it.'], ch_holder: ['Karta egasi', 'Card holder'],
  pq_title: ["💳 To'lovlar", '💳 Payments'], pq_none: ["To'lov yo'q.", 'No payments.'], pq_cash: ['naqd', 'cash'], pq_card: ['karta', 'card'], pq_view: ["Chekni ko'rish", 'View receipt'], pq_ok: ['Tasdiqlash', 'Approve'], pq_no: ['Rad etish', 'Decline'], pq_refund: ['Qaytarildi deb belgilash', 'Mark as returned'], pq_due: ['qaytarish kerak', 'to return'], pq_st_new: ['kutilmoqda', 'pending'], pq_st_ok: ['tasdiqlangan', 'approved'], pq_st_no: ['rad etilgan', 'declined'], pq_refunded: ['qaytarilgan', 'returned'],
  ad_grant: ['Kirish berish', 'Grant access'], ad_access: { '': ['⏳ kirish yo\'q', '⏳ no access'], 'rv:invite': ['🔔 tasdiq kutmoqda (taklif)', '🔔 waiting (invites)'], 'rv:ref': ["🔔 tasdiq kutmoqda (do'stlar)", '🔔 waiting (referrals)'], invite: ['✓ taklif', '✓ invites'], pay: ["✓ to'lov", '✓ paid'], ref: ["✓ do'stlar", '✓ referrals'], admin: ['✓ admin', '✓ admin'], open: ['', ''] },
  jc_until: ["Qo'shilish {0} kuni 23:59 gacha ochiq.", 'Joining is open until 23:59 on {0}.'], jc_closed: ["Qo'shilish yopilgan.", 'Joining is closed.'],
  sw_book: ['📚 Kitobni almashtirish', '📚 Change book'], sw_d: ["Kitobingizni tugatdingizmi yoki boshqasini boshlamoqchimisiz? Yangi kitobni tanlang, betlaringiz jamiga qo'shilaveradi.", 'Finished your book or want another? Pick the new one; your pages keep adding up.'],
  po_title: ["📣 Kanal e'lonlari", '📣 Channel posts'], po_d: ["Har kuni 19:00 da o'sha kungi post bot orqali sizga keladi. «Kanalga yuborish»ni bossangizgina kanalga chiqadi.", "Every day at 19:00 the bot sends you that day's post. It goes to the channel only when you press «Kanalga yuborish»."],
  po_load: ["Postlarni ko'rish", 'Show posts'], po_prev: ['Botga hozir yuborish', 'Send to me now'], po_sent: ['Botga yuborildi, Telegramni tekshiring', 'Sent to you in Telegram'],
  aa_title: ['Adminlar (sheriklar)', 'Admins (partners)'], aa_d: ["Sheriklar siz ko'rgan hamma narsani ko'radi: chellenj rejasi, jadval, kundaliklar, to'lov holati. To'lovni tasdiqlash, kanalga post, to'lov kartasi va adminlar faqat sizda.", 'Partners see everything you see. Confirming payments, channel posts, the payment card and admins stay with you.'],
  aa_load: ["Ro'yxatni ochish", 'Open list'], aa_rm: ['Olib tashlash', 'Remove'], aa_empty: ["Hozircha sherik admin yo'q.", 'No partner admins yet.'], aa_add: ["Yangi admin qo'shish", 'Add an admin'],
  aa_q: ['Ism yoki @username', 'Name or @username'], aa_make: ['Admin qilish', 'Make admin'], aa_def: ["Yangi admin huquqlari: {0}. Keyin o'zgartirsa bo'ladi.", 'New admin rights: {0}. You can change them later.'],
  aa_you: ["Siz adminsiz: hamma narsani ko'rasiz", "You're an admin: you can see everything"], aa_none: ["Hozircha huquq berilmagan", 'No rights yet'], aa_saved: ['Saqlandi', 'Saved'], aa_rm_q: ['Bu odamni adminlikdan olib tashlaysizmi?', 'Remove this admin?'],
  aa_perm: { entries: ['Kundaliklarni belgilash', 'Mark logs'], entries_send: ["Kundalikni kanalga yuborish", 'Send logs to channel'], excuses: ['Muhim sababni tasdiqlash', 'Approve excuses'],
    challenges: ["Chellenjni tahrirlash", 'Edit challenges'], tips: ['Maslahatlarni tahrirlash', 'Edit tips'] },
  po_st: { draft: ['qoralama', 'draft'], approved: ['tasdiqlangan, vaqti kutilmoqda', 'approved, scheduled'], failed: ['kanalga chiqmadi, sababi botda', 'failed, see the bot'], sent_admin: ['sizda, tasdiqlash kutilmoqda', 'with you, waiting'], posted: ['kanalga chiqqan', 'posted'], cancelled: ['bekor qilingan', 'cancelled'] }, po_none: ["Post yo'q.", 'No posts.'],
  gal_title: ["🎁 Sovg'a kitoblar", '🎁 Prize books'], el_rule: ["Sovg'aga talabgor bo'lish uchun: har kuni kamida {0} bet o'qing va o'sha kuni soat 23:59 gacha (Toshkent vaqti) kundalikni to'ldirib, dalil kartasini ulashing.", 'To qualify for a prize: read at least {0} pages every day, and by 23:59 Tashkent time fill in the log and share your proof card.'],
  el_ok: ["✓ O'rinlarga talabgorsiz", '✓ You are competing for places'], el_bad: ["O'rinlarga talabgor emassiz: {0} kun qoldirilgan", 'Not competing for places: {0} days missed'], el_none: ['Hali kun yo\'q', 'No days yet'],
  group_join: ['🤝 «{0}» guruhiga kirish', '🤝 Join the «{0}» group'], ch_group: ['Ishtirokchilar guruhi havolasi (https://t.me/...)', 'Participants group link (https://t.me/...)'],
  pc_share: ['📤 Dalil kartasini ulashish', '📤 Share proof card'], pc_title: ['DALIL KARTASI', 'PROOF CARD'], pc_dm: ["Karta botga yuborildi. Uni guruhga uzating (forward).", 'The card was sent to the bot. Forward it to the group.'], pc_done: ['Ulashildi ✓', 'Shared ✓'], pc_need: ['Avval kundalikni saqlang', 'Save the log first'],
  st_ok: ["me'yor", 'goal'], st_time: ["o'z vaqtida", 'on time'], st_late: ['kechikdi', 'late'], st_sh: ['ulashildi', 'shared'], st_nosh: ['ulashilmagan', 'not shared'],
  ad_title: ['📊 Ishtirokchilar', '📊 Participants'], ad_load: ["Ko'rish", 'Show'], ad_sum: ["{0} ishtirokchi · {1} kishi sovg'aga talabgor", "{0} participants · {1} qualify"], ad_none: ["Hali ishtirokchi yo'q.", 'No participants yet.'], ad_nobook: ['Kitob tanlanmagan', 'No book chosen'], ad_days: ['{0} kun bajarildi · {1} kun qoldirildi', '{0} days done · {1} missed'],
  ce_pace: ['tugatish uchun kuniga ~{0} bet', '~{0} pages a day to finish'],
  ce_hist: ['Mening kundaligim', 'My log'], ce_st_new: ["Admin ko'rmoqda", 'With the admin'], ce_st_sent: ['Kanalga chiqdi', 'Posted'], ce_st_skip: ["Saqlab qo'yildi", 'Kept'], ce_pages: ['{0}–{1}-betlar', 'pages {0}–{1}'],
  ce_cons: ["Admin kundaligimni nomim bilan kanalga chiqarishi mumkin", 'The admin may post my log to the channel under my name'], ce_book: ['Kitob: {0}/{1} bet', 'Book: {0}/{1} pages'], ce_done_book: ['🎉 Kitob tugadi!', '🎉 Book finished!'], ce_choose: ['Kitobni tanlash', 'Choose a book'],
  eq_title: ['📥 Yangi kundaliklar', '📥 New logs'], eq_none: ["Hozircha yangi yozuv yo'q.", 'No new logs yet.'], eq_send: ['Kanalga yuborish', 'Send to channel'], eq_skip: ["O'tkazib yuborish", 'Skip'], eq_edit: ["Matnni tahrirlash mumkin. O'zgartirsangiz, oddiy matn bo'lib ketadi.", 'You can edit the text. If you change it, it goes as plain text.'], eq_nocons: ["Ishtirokchi rozilik bermagan, kanalga yuborib bo'lmaydi.", "The member hasn't consented, so it can't be posted."], eq_load: ["Ko'rish", 'Show'], eq_sent: ['Kanalga yuborildi', 'Sent to the channel'],
  ch_finished_book: ['kitobni tugatdi', 'finished the book'],
  ch_join_note: ["G'oliblar ismi faqat admin tasdiqlagach kanalda e'lon qilinadi.", "Winners' names are announced in the channel only after the admin confirms."], ch_my: ['Mening natijam', 'My progress'],
  cal_ok: ['bajarildi', 'done'], cal_part: ['kam', 'partly'], cal_miss: ["o'tkazib yuborildi", 'missed'], ch_noone: ["Hali hech kim qo'shilmagan.", 'Nobody has joined yet.'],
  ch_results: ['Natijalar', 'Results'], ch_res_early: ["Chellenj hali tugamagan, bu hozirgi holat.", "The challenge hasn't ended yet; this is the current standing."],
  ch_res_sent: ["Natijalar kanalga yuborilgan", 'Results were posted to the channel'], ch_res_send: ["G'oliblarni kanalda e'lon qilish", 'Announce winners in the channel'],
  confirm_results: ["Natijalar va g'oliblar ismi kanalga chiqadi. Yuboraymi?", 'The results and winners will be posted to the channel. Send it?'],
  ch_joined_ok: ["Chellenjga qo'shildingiz! Har kuni betlaringizni belgilang.", 'You joined! Log your pages every day.'], confirm_leave: ['Chellenjdan chiqasizmi?', 'Leave the challenge?'],
  stats: ['Statistika', 'Statistics'], stats_months: ["Oyma-oy o'qilgan betlar", 'Pages read by month'],
  settings: ['Sozlamalar', 'Settings'], s_lang: ['Til', 'Language'], s_theme: ['Mavzu', 'Theme'], s_light: ['Kunduzgi', 'Light'], s_dark: ['Tungi', 'Dark'],
  s_font: ['Shrift', 'Text size'], s_small: ['Kichik', 'Small'], s_mid: ["O'rta", 'Medium'], s_big: ['Katta', 'Large'], s_goal: ['Kunlik maqsad', 'Daily goal'],
  s_privacy: ['Maxfiylik', 'Privacy'], settings_saved: ['Sozlamalar saqlandi', 'Settings saved'],
  sp_badge: ['🏁 Yangi chellenj', '🏁 New challenge'], sp_lead: ["Har kuni o'qing va chellenj oxirida kitob sovg'alarini yutib oling!", 'Read every day and win book prizes at the end of the challenge!'],
  sp_days: ['kun', 'days'], sp_pages: ['bet kuniga', 'pages a day'], sp_start: ['boshlanadi', 'starts'], sp_more: ["Batafsil ma'lumot", 'Learn more'], sp_skip: ['Yopish', 'Close'],
  ch_promo: ['Ilova ochilganda 5 soniyalik reklama posteri', 'Show a 5-second poster when the app opens'], ch_hidden: ["Qoralama (a'zolarga ko'rinmaydi)", 'Draft (hidden from members)'],
  ch_draft: ['Qoralama', 'Draft'], ch_poster: ['Poster', 'Poster'], ch_publish: ["A'zolarga ko'rsatish", 'Show to members'], confirm_publish: ["Chellenj barcha a'zolarga ko'rinadi va reklama posteri chiqa boshlaydi. Davom etaymi?", 'The challenge becomes visible to all members and the poster starts showing. Continue?'],
  tips: ['📣 Kunlik bot xabarlari', '📣 Daily bot messages'], tips_d: ["Tasdiqlangan xabar o'sha kuni har bir a'zoning kunlik eslatmasiga qo'shiladi. Tasdiqlanmaganlari hech kimga yuborilmaydi.", "An approved message is added to every member's daily reminder on that day. Unapproved ones are never sent."],
  tips_load: ["Xabarlarni ko'rish", 'Show messages'], tips_ok: ['Tasdiqlangan, yuboriladi', 'Approved, will be sent'], tips_add: ["Kun qo'shish", 'Add a day'], tips_none: ["Hali xabar yo'q.", 'No messages yet.'],
  b_streak_30: ['30 kun ketma-ket', '30-day streak'], b_listener: ['Tinglovchi', 'Listener'], b_challenge: ['Chellenj g\'olibi', 'Challenge finisher'],
};
const BADGE_ICON = { first_note: '✍️', notes_10: '📝', notes_50: '🖋️', first_book: '📗', books_5: '📚', streak_7: '🔥', streak_30: '🏆', listener: '🎧', challenge: '🎯' };
let LANG = localStorage.getItem('iy_lang') || 'uz';
const tl = (pair) => (pair ? pair[LANG === 'en' ? 1 : 0] : '');
const fmtSum = (n) => String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const t = (k, ...a) => { const v = T[k] ? T[k][LANG === 'en' ? 1 : 0] : k; return v.replace(/\{(\d)\}/g, (_, i) => a[i]); };

// ---------- Holat ----------
const S = {
  tab: 'home', me: null, admin: false, stats: null, shelf: 'reading', themePref: localStorage.getItem('iy_theme') || 'tg', fontPref: localStorage.getItem('iy_font') || 'm', sheetDay: 'today',
  feed: { scope: 'following', items: [], more: false, loaded: false, tag: '' },
  lib: null, reads: null, chs: null, users: null, q: '', prof: null, adminInfo: null,
  open: null, cm: {}, vid: null, temp: null, form: {}, readDay: 'today', seg: 'learn', lkind: '', lsearch: null, nq: '', bookPage: null, sheet: null, weekly: null,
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
const FONT_CSS = { '': "Manrope, system-ui, sans-serif", serif: "Lora, Georgia, serif", hand: "Caveat, 'Comic Sans MS', cursive", deco: "'Playfair Display', Georgia, serif" };
const fcls = (n) => (n.font ? ' f-' + n.font : '');
const byLine = (n) => (n.author ? `<span class="by">— ${esc(n.author)}</span>` : '');
const ytLink = (n) => (n.video ? `https://youtu.be/${n.video.yt}${n.ts ? '?t=' + n.ts : ''}` : '');
function noteShareText(n) {
  const src = n.book ? '📖 ' + n.book.title + (n.book.author ? ' — ' + n.book.author : '') + (n.page ? ', ' + n.page + '-bet' : '')
    : n.video ? '🎧 ' + n.video.title + (n.video.author ? ' · ' + n.video.author : '') + ' · ' + fmtTs(n.ts) : '';
  return [n.kind === 'q' ? '«' + n.text + '»' : kindName(n.kind) + ':\n' + n.text, n.author ? '— ' + n.author : '', src, n.video ? '▶ ' + ytLink(n) : '',
    (n.tags || []).map((g) => '#' + g).join(' '), "📚 Ilm yo'lida: " + CHANNEL_URL].filter(Boolean).join('\n');
}
function srcLine(n) {
  const parts = [(n.voice ? '🎙 ' : '') + kindName(n.kind)];
  if (n.book) parts.push(`📖 <button class="link" data-a="book" data-id="${n.book.id}">${esc(n.book.title)}</button>` + (n.book.author ? ' — ' + esc(n.book.author) : ''));
  if (n.video) parts.push(`🎧 ${esc(n.video.title)}${n.video.author ? ' · ' + esc(n.video.author) : ''} · <button class="link" data-a="play" data-yt="${esc(n.video.yt)}" data-ts="${n.ts || 0}" data-title="${esc(n.video.title)}" data-vid="${n.user.id === (S.me && S.me.id) ? n.video.id : ''}">▶ ${fmtTs(n.ts)}</button>`);
  if (n.page) parts.push(t('page', esc(n.page)));
  return parts.join(' · ');
}
const voiceBtn = (n) => n.voice ? `<button class="g s vbtn" data-a="vplay" data-id="${n.id}">${playingId === n.id ? t('voice_stop') : t('voice_play', fmtTs(n.voice_sec))}</button>` : '';
const bodyHtml = (n) => (n.text ? `<span class="nt${fcls(n)}">${n.kind === 'q' ? `<q>${esc(n.text)}</q>` : esc(n.text)}</span>${byLine(n)}` : '') + (n.voice ? (n.text ? '<br>' : '') + voiceBtn(n) : '');
const tagChips = (n) => n.tags && n.tags.length ? `<div class="chips">${n.tags.map((g) => `<button class="chip" data-a="tag" data-v="${esc(g)}">#${esc(g)}</button>`).join('')}</div>` : '';
let playingId = null;
const RX = [['heart', ''], ['read', '📖'], ['idea', '💡'], ['think', '🤔'], ['save', '🔖']];

function social(n) {
  const c = S.cm[n.id];
  const rc = n.reacts || (n.hearts ? { heart: n.hearts } : {}), my = n.my_react || (n.my_heart ? 'heart' : '');
  const rb = RX.map(([k, ic]) => `<button class="rx ${my === k ? 'on' : ''}" data-a="heart" data-id="${n.id}" data-v="${k}" aria-label="${t('rx_' + k)}" aria-pressed="${my === k}" title="${t('rx_' + k)}">${k === 'heart' ? HB : `<span class="ri">${ic}</span>`}${rc[k] ? `<span>${rc[k]}</span>` : ''}</button>`).join('');
  return `<div class="rxs" style="margin-top:10px">${rb}</div>
  <div class="row" style="margin-top:6px">${my ? `<span class="mut" style="font-size:13px">${t('rx_you', t('rx_' + my))}</span>` : ''}<button class="g s" data-a="cm" data-id="${n.id}">${t('comments', n.comments)}</button></div>
  ${c ? `<div style="margin-top:8px">${c.list ? c.list.map((x) => `<div class="cm"><div><b>${esc(x.name)}</b> ${esc(x.text)}</div>${x.can_delete ? `<button class="x" data-a="cmdel" data-id="${x.id}" data-note="${n.id}" aria-label="${t('del')}">✕</button>` : ''}</div>`).join('') : `<div class="mut">${t('loading')}</div>`}
  <div class="row"><input id="cmx${n.id}" placeholder="${t('write_comment')}" maxlength="1000" class="grow"><button class="s" data-a="cmadd" data-id="${n.id}" style="margin-top:8px">${t('send')}</button></div></div>` : ''}`;
}

function adminRow(n) {
  if (!S.owner || !n.public) return '';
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
  return `<div class="note${n.tpl ? ' t-' + n.tpl : ''}">${bodyHtml(n)}${tagChips(n)}<small>${srcLine(n)}</small>
  <div class="row" style="margin-top:6px"><button class="g s" data-a="pub" data-id="${n.id}">${n.public ? t('pub') : t('priv')}</button>
  ${n.text ? `<button class="g s" data-a="poster" data-id="${n.id}">${t('poster')}</button><button class="g s" data-a="nshare" data-id="${n.id}">${t('share_note')}</button>` : ''}
  <button class="g s" data-a="ndel" data-id="${n.id}">${t('del')}</button></div>
  ${n.public ? social(n) + adminRow(n) : ''}</div>`;
}

function noteForm(key, kind) {
  const F = S.form || (S.form = {});
  const defAuthor = F.author != null ? F.author : kind === 'video' ? ((currentVideo() || {}).author || '') : '';
  const chips = (act, map, cur) => Object.keys(map).map((k) => `<button class="chip${act === 'nfont' && k ? ' f-' + k : ''}" data-a="${act}" data-v="${k}" aria-pressed="${(cur || '') === k}">${tl(map[k])}</button>`).join('');
  const kk = F.kind || 'q';
  return `<div class="card nform" style="background:var(--bg);margin-top:10px"><select id="fk">${['q', 's', 'n'].map((k) => `<option value="${k}" ${k === kk ? 'selected' : ''}>${kindName(k)}</option>`).join('')}</select>
  <div class="chips" id="fst" style="margin-top:6px"><span class="mut">${t('nf_start')}:</span>${T.starters[kk].map((x, i) => `<button class="chip" data-a="nstart" data-v="${i}">${esc(tl(x).split('\n')[0].slice(0, 22))}…</button>`).join('')}</div>
  <textarea id="fx" maxlength="3500" class="${F.font ? 'f-' + F.font : ''}" placeholder="${t('write_here')}"></textarea>
  <input id="fau" maxlength="120" placeholder="${t('nf_author')}" value="${esc(defAuthor)}">
  <div class="mut" style="margin-top:6px">${t('nf_font')}</div><div class="chips" id="ffont">${chips('nfont', T.fonts, F.font)}</div>
  <div class="mut" style="margin-top:6px">${t('nf_tpl')}</div><div class="chips" id="ftpl">${chips('ntpl', T.tpls, F.tpl)}</div>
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
  return `<div class="card hi"><div class="row sp"><h3>${t('gs_title')}</h3><button class="x" data-a="gshide">${t('gs_hide')}</button></div>
  ${steps.map(([k, done, label], i) => `<button class="step${done ? ' done' : ''}" data-a="sheet" data-v="${k}" ${done ? 'disabled' : ''}><b>${done ? '✓' : i + 1}</b>${t(label)}</button>`).join('')}</div>`;
}
const cover = (b, cls = '') => b.cover ? `<img class="cov ${cls}" src="${esc(b.cover)}" alt="">` : `<div class="cov ${cls}" style="background:${coverBg(b.title)}"><span>${esc(b.title)}</span></div>`;
function coverBg(title) {
  const P = [['#7a2e1d', '#c4622d'], ['#173b6c', '#3f74b8'], ['#24443a', '#5c8b6e'], ['#4b2a5e', '#8a5aa8'], ['#5e4a1a', '#b48a2a'], ['#2a2a2a', '#6b6b6b']];
  let h = 0; for (const ch of String(title || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = P[h % P.length]; return `linear-gradient(160deg,${a},${b})`;
}
function ring(v, g) {
  const r = 40, c = 2 * Math.PI * r, p = g ? Math.min(1, v / g) : 0;
  return `<div class="ring" id="goal"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--ln)" stroke-width="10"/><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--ac)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"/></svg><div><b>${v}</b><small>/ ${g} ${t('pg_short')}</small></div></div>`;
}
const chState = (c, today) => today < c.start ? 'soon' : today > c.end_day ? 'over' : 'live';
const dayNo = (c, today) => Math.round((Date.parse(today) - Date.parse(c.start)) / 864e5) + 1;
function chMini(c) {
  const today = localDay(), stt = chState(c, today);
  const line = stt === 'live' ? t('ch_dayn', dayNo(c, today), c.days) : stt === 'soon' ? t('ch_in', Math.round((Date.parse(c.start) - Date.parse(today)) / 864e5)) : t('ch_over');
  return `<button class="card chm" data-a="chopen" data-id="${c.id}"><div class="row sp"><b>🏁 ${esc(c.title)}</b><span class="tag ${stt === 'live' ? 'o' : ''}">${line}</span></div>
  ${c.joined && stt === 'live' ? `<div class="bar"><i style="width:${Math.min(100, (c.today_pages / c.pages) * 100)}%"></i></div><div class="mut">${t('ch_today', c.today_pages, c.pages)} · ${t('ch_prog', c.done, c.days)}</div>`
    : `<div class="mut">${t('ch_meta', c.days, c.pages)}${c.prize ? ' · 🎁 ' + esc(c.prize) : ''}</div>`}</button>`;
}

views.home = () => {
  const st = S.stats || {}, me = S.me || {}, goal = me.goal_pages || 20, tp = st.today_pages || 0;
  const L = S.lib, reading = L ? L.books.filter((b) => b.status === 'reading') : [];
  const cur = reading[0];
  const left = Math.max(0, goal - tp);
  const chs = S.chs ? S.chs.challenges.filter((c) => chState(c, localDay()) !== 'over') : [];
  const B = S.buddy;
  const pop = S.popular ? S.popular.books : null;
  const hf = S.homeFeed;
  const today = localDay();
  // Avval qo'shilishni boshlagan, lekin tugatmagan chellenj; bo'lmasa eng yaqin ochiq chellenj
  const jc = chs.find((c) => c.my && joinState(c, c.my, null).cur < 4) || chs.slice().sort((a, b) => (a.start < b.start ? -1 : 1)).find((c) => c.my ? chState(c, today) === 'soon' : joinOpen(c, today));
  const jh = jc ? joinHome(jc, today) : '';
  return homeSeg() + `<h2>${t('hello', esc((me.name || '').split(' ')[0]))}</h2>${jh || startCard()}
  <div class="card row goalc">${ring(tp, goal)}<div class="grow"><h3>${t('goal_today')}</h3><div class="mut">${tp >= goal ? t('goal_done') : t('goal_left', left)}</div>
  <div class="streakline">🔥 <b>${t('streak_n', st.streak || 0)}</b> <span class="mut">${t('st_streak')}</span></div>
  <div class="row" style="margin-top:8px"><button class="s" data-a="sheet" data-v="pages">${tp ? t('update') : t('log_pages')}</button><button class="g s" data-a="tab" data-v="set">${t('goal_change')}</button></div></div></div>
  <div class="sh"><h3>${t('continue')}</h3>${reading.length > 1 ? `<button class="link" data-a="shelfgo" data-v="reading">${t('all_n', reading.length)} →</button>` : ''}</div>
  ${cur ? `<div class="card"><div class="book">${cover(cur)}<div class="grow"><button class="link title" data-a="mybook" data-id="${cur.id}">${esc(cur.title)}</button><div class="mut">${esc(cur.author)}</div>
    ${progHtml(cur)}<div class="row" style="margin-top:8px"><button class="g s" data-a="popen" data-id="${cur.id}">${t('prog_btn')}</button><button class="g s" data-a="notefor" data-key="b${cur.id}">✍️ ${t('write')}</button></div></div></div></div>`
    : L ? emptyBox(t('no_reading'), `<button class="s" data-a="sheet" data-v="book">${t('add_book')}</button>`) : `<div class="card mut">${t('loading')}</div>`}
  ${chs.filter((c) => !jh || c !== jc).length ? `<div class="sh"><h3>${t('challenges')}</h3><button class="link" data-a="tab" data-v="ch">${t('all')} →</button></div>${chs.filter((c) => !jh || c !== jc).slice(0, 2).map(chMini).join('')}` : ''}
  ${B && (B.active || B.incoming.length) ? buddyCard() : ''}
  <div class="sh"><h3>${t('popular_books')}</h3></div>
  ${pop ? pop.length ? `<div class="hs" id="pop">${pop.map((b) => `<button class="hcard" data-a="book" data-id="${b.id}">${cover(b, 'lg')}<b>${esc(b.title)}</b><span class="mut">👥 ${t('readers_n', b.readers)}</span></button>`).join('')}</div>` : `<div class="card mut">${t('pop_empty')}</div>` : `<div class="card mut">${t('loading')}</div>`}
  <div class="sh"><h3>${t('new_notes')}</h3><button class="link" data-a="tab" data-v="feed">${t('to_feed')} →</button></div>
  ${hf ? hf.length ? hf.map(postCard).join('') : emptyBox(t('feed_empty'), `<button class="s" data-a="sheet" data-v="note">${t('first_note_btn')}</button>`) : `<div class="card mut">${t('loading')}</div>`}`;
};

views.books = (...a) => views.mine(...a);
views.videos = (...a) => views.mine(...a);
// Asosiy bo'lim ichidagi uch qism: Bugun, Lenta, Shaxsiy sahifam
const homeSeg = () => `<div class="seg" id="hseg">${[['home', 'hs_home'], ['feed', 'tab_feed'], ['blog', 'tab_blog']].map(([k, l]) => `<button data-a="tab" data-v="${k}" aria-pressed="${S.tab === k}">${t(l)}</button>`).join('')}</div>`;
views.blog = () => {
  const me = S.me || {}, st = S.stats || {}, L = S.lib;
  const pubs = L ? L.notes.filter((n) => n.public && (n.text || n.voice)).sort((a, b) => b.created_at - a.created_at) : null;
  return homeSeg() + `<div class="card"><div class="who">${avatar(me, true)}<div class="grow"><b style="font-size:1.15em">${esc(me.name || '')}</b>${me.username ? `<div class="mut">@${esc(me.username)}</div>` : ''}
  <div class="mut">${t('prof_counts', st.public_notes || 0, st.followers || 0, st.following || 0)}</div></div></div>${me.bio ? `<p class="txt">${esc(me.bio)}</p>` : ''}
  <p class="mut" style="margin:8px 0">${t('blog_d')}</p><div class="row"><button class="g s" data-a="tab" data-v="me">${t('blog_edit')}</button><button class="s" data-a="sheet" data-v="note">${t('lr_write')}</button></div></div>
  ${pubs ? pubs.length ? `<div class="lgrid">${pubs.map((n) => learnCard(n)).join('')}</div>` : emptyBox(t('blog_empty')) : `<div class="card mut">${t('loading')}</div>`}`;
};
views.feed = () => {
  const f = S.feed, tags = S.tags ? S.tags.popular : [];
  return homeSeg() + `<h2>${t('tab_feed')}</h2>
  <div class="seg"><button data-a="scope" data-v="following" aria-pressed="${f.scope === 'following'}">${t('feed_following')}</button><button data-a="scope" data-v="all" aria-pressed="${f.scope === 'all'}">${t('feed_all')}</button></div>
  ${tags.length ? `<div class="hs chips" id="fchips"><button class="chip" data-a="ftag" data-v="" aria-pressed="${!f.tag}">${t('all')}</button>${tags.map((x) => `<button class="chip" data-a="ftag" data-v="${esc(x.tag)}" aria-pressed="${f.tag === x.tag}">#${esc(x.tag)}</button>`).join('')}</div>` : ''}
  ${!f.loaded ? `<div class="card mut">${t('loading')}</div>` : f.items.length ? f.items.map(postCard).join('') + (f.more ? `<button class="g" style="width:100%" data-a="feedmore">${t('more')}</button>` : '')
    : emptyBox(f.tag ? t('tag_empty') : t('feed_empty'), (f.scope === 'following' ? `<button class="g s" data-a="scope" data-v="all">${t('feed_go_all')}</button>` : '') + `<button class="s" data-a="sheet" data-v="note">${t('first_note_btn')}</button>`)}`;
};

function statusBtn(b) {
  if (b.status === 'want') return `<button class="s" data-a="bstatus" data-id="${b.id}" data-v="reading">📖 ${t('start_reading')}</button>`;
  if (b.status === 'reading') return `<button class="g s" data-a="bstatus" data-id="${b.id}" data-v="done">✓ ${t('finished')}</button>`;
  return `<button class="g s" data-a="bstatus" data-id="${b.id}" data-v="reading">${t('reread')}</button>`;
}
const stName = (s) => s === 'done' ? t('st_done') : s === 'want' ? t('st_want') : t('st_reading');
function bookCard(b) {
  const L = S.lib;
  const ns = L.notes.filter((n) => n.book && n.book.id === b.id);
  return `<div class="card"><div class="book">${cover(b)}
    <div class="grow"><div class="row sp"><h3><button class="link title" data-a="book" data-id="${b.id}">${esc(b.title)}</button></h3><span class="tag">${stName(b.status)}</span></div><div class="mut">${esc(b.author)}</div>
    ${b.status === 'done' ? '' : progHtml(b)}
    ${b.peers ? `<button class="link s" data-a="book" data-id="${b.id}">${t('peers', b.peers)}</button>` : ''}</div></div>
    <div class="row" style="margin-top:10px"><button class="s" data-a="fopen" data-key="b${b.id}">✍️ ${t('write')}</button>
    ${b.status === 'done' ? '' : `<button class="g s" data-a="popen" data-id="${b.id}">${t('prog_btn')}</button>`}
    <button class="g s" data-a="ropen" data-key="b${b.id}">${t('voice_btn')}</button>${attachBtn('b' + b.id)}
    ${statusBtn(b)}<button class="g s" data-a="bdel" data-id="${b.id}">${t('del')}</button></div>
    ${S.open === 'b' + b.id ? noteForm('b' + b.id, 'book') : ''}${S.open === 'rb' + b.id ? recPanel('b' + b.id) : ''}${ns.map(myNote).join('')}</div>`;
}
// O'z yozuvlarim bo'yicha qidiruv (hammasi allaqachon yuklangan, shu yerda filtrlaymiz): har bir so'z topilishi kerak
const noteHay = (n) => [n.text, n.author, kindName(n.kind), n.book && n.book.title, n.book && n.book.author, n.video && n.video.title, n.video && n.video.author, (n.tags || []).join(' ')].filter(Boolean).join(' ').toLocaleLowerCase();
function searchHits(q0) {
  const words = String(q0 != null ? q0 : S.nq).toLocaleLowerCase().replace(/#/g, ' ').split(/\s+/).filter(Boolean);
  return S.lib.notes.filter((n) => { const h = noteHay(n); return words.every((w) => h.includes(w)); });
}
// Yozuv kartasi: rangli dizayn, muallif va to'liq manba bilan
const AUTO_TPL = ['', 'gold', 'sky', 'rose', 'light', 'dark'];
const noteTpl = (n) => n.tpl || AUTO_TPL[(n.id || 0) % AUTO_TPL.length];
const noteAuthor = (n) => n.author || (n.kind === 'q' && n.book && n.book.author) || '';
function learnCard(n, other) {
  const tpl = noteTpl(n), au = noteAuthor(n);
  const src = n.book ? `📖 <button class="link" data-a="book" data-id="${n.book.id}">${esc(n.book.title)}</button>${n.book.author ? ' — ' + esc(n.book.author) : ''}${n.page ? ' · ' + t('page', esc(n.page)) : ''}`
    : n.video ? `🎧 ${esc(n.video.title)}${n.video.author ? ' · ' + esc(n.video.author) : ''} · <button class="link" data-a="play" data-yt="${esc(n.video.yt)}" data-ts="${n.ts || 0}" data-title="${esc(n.video.title)}" data-vid="${other ? '' : n.video.id}">▶ ${fmtTs(n.ts)}</button>` : '';
  return `<div class="lcard lc-${tpl || 'green'}"><div class="row sp"><span class="lk">${n.voice ? '🎙 ' : ''}${kindName(n.kind)}</span>${other ? `<button class="link lu" data-a="user" data-id="${n.user.id}">${esc(n.user.name)}</button>` : n.public ? '<span class="lu">👁</span>' : ''}</div>
  ${n.text ? `<div class="lt${fcls(n)}${n.kind === 'q' ? ' lq' : ''}">${esc(n.text)}</div>` : ''}${n.voice ? voiceBtn(n) : ''}
  ${au ? `<div class="la">— ${esc(au)}</div>` : ''}${src ? `<div class="ls">${src}</div>` : ''}${tagChips(n)}
  ${other ? '' : `<div class="row la2"><button class="g s" data-a="pub" data-id="${n.id}">${n.public ? t('pub') : t('priv')}</button>${n.text ? `<button class="g s" data-a="poster" data-id="${n.id}">${t('poster')}</button><button class="g s" data-a="nshare" data-id="${n.id}">${t('share_note')}</button>` : ''}<button class="g s" data-a="ndel" data-id="${n.id}">${t('del')}</button></div>`}
  ${!other && n.public ? social(n) + adminRow(n) : ''}</div>`;
}
let lsT = null;
function lsearchRun() {
  const q = S.nq || ''; clearTimeout(lsT); if (!q.trim()) return;
  lsT = setTimeout(async () => {
    try {
      const j = await api('GET', '/notes/search?q=' + encodeURIComponent(q));
      if ((S.nq || '') !== q) return;
      S.lsearch = { q, notes: j.notes };
      if (S.tab !== 'mine') return;
      const el = $('nq'), focused = document.activeElement === el, pos = el ? el.selectionStart : 0;
      draw(); const q2 = $('nq'); if (focused && q2) { q2.focus(); tgTry(() => q2.setSelectionRange(pos, pos)); }
    } catch { /* tarmoq xatosi: faqat o'z yozuvlari ko'rinadi */ }
  }, 450);
}
function learnView() {
  const L = S.lib, all = L.notes;
  const q = S.nq || '';
  const kinds = [['', t('lr_all')], ['q', t('lr_q')], ['s', t('lr_s')], ['n', t('lr_n')]];
  let list = q ? searchHits(q) : all;
  const cnt = (k) => list.filter((n) => !k || n.kind === k).length;
  list = list.filter((n) => !S.lkind || n.kind === S.lkind);
  const chipsK = `<div class="chips" id="lkinds">${kinds.map(([k, l]) => `<button class="chip" data-a="lkind" data-v="${k}" aria-pressed="${S.lkind === k}">${l} <span class="mut">${cnt(k)}</span></button>`).join('')}</div>`;
  const T2 = S.tags, topics = T2 && T2.mine.length && !q ? `<div class="hs chips" style="margin-top:4px">${T2.mine.slice(0, 20).map((x) => `<button class="chip" data-a="lq" data-v="${esc(x.tag)}">#${esc(x.tag)}</button>`).join('')}</div>` : '';
  const O = S.lsearch && S.lsearch.q === q ? S.lsearch : null;
  const others = q ? `<h3 style="margin-top:16px">${t('lr_others')}</h3>${O ? (O.notes.filter((n) => !S.lkind || n.kind === S.lkind).map((n) => learnCard(n, true)).join('') || `<p class="mut">${t('search_none')}</p>`) : `<p class="mut">${t('loading')}</p>`}` : '';
  return `<button class="g" style="width:100%;margin-bottom:10px" data-a="sheet" data-v="note">${t('lr_write')}</button>${chipsK}${topics}
  ${q ? `<div class="mut" style="margin:8px 0">${t('lr_mine_n', list.length)}</div>` : ''}
  <div class="lgrid">${list.length ? list.map((n) => learnCard(n)).join('') : emptyBox(q ? t('search_none') : all.length ? t('lr_none_kind') : t('lr_empty'))}</div>${others}`;
}
const isVideo = () => S.tab === 'videos' && !S.tagPage && !S.bookPage && !S.nq && !S.myBook && !S.cards;
// --- Takrorlash kartalari (o'z iqtibos va xulosalaridan) ---
function cardStore() { try { return JSON.parse(localStorage.getItem('iy_cards') || '{}'); } catch { return {}; } }
function cardPool() { return S.lib ? S.lib.notes.filter((n) => n.text && (n.kind === 'q' || n.kind === 's') && (n.book || n.video)) : []; }
function dueCards() { const st = cardStore(), nowMs = Date.now(); return cardPool().filter((n) => !st[n.id] || st[n.id].due <= nowMs); }
function cardsView() {
  const all = cardPool();
  const back = `<button class="g s" data-a="cardsback" style="margin-bottom:10px">${t('back')}</button>`;
  if (!all.length) return back + `<h2>${t('cards')}</h2>` + emptyBox(t('cards_none'), `<button class="s" data-a="cardsback">${t('back')}</button>`);
  const due = dueCards();
  if (!S.cardQ) S.cardQ = due.map((n) => n.id);
  const id = S.cardQ[0], n = all.find((x) => x.id === id);
  if (!n) return back + `<h2>${t('cards')}</h2>` + emptyBox(t('cards_done'), `<button class="s" data-a="cardsall">${t('cards_again')}</button>`);
  const src = n.book ? '📖 ' + esc(n.book.title) + (n.page ? ' · ' + t('page', esc(n.page)) : '') : '🎧 ' + esc(n.video.title) + ' · ' + fmtTs(n.ts);
  return back + `<div class="row sp"><h2>${t('cards')}</h2><span class="mut">${t('cards_left', S.cardQ.length)}</span></div>
  <button class="flip${S.flipped ? ' on' : ''}" id="flip" data-a="flip"><span class="fl"><span class="fc"><small>${n.kind === 'q' ? t('cards_q') : t('cards_s')}</small><q>${esc(n.text.slice(0, 400))}</q><small>${t('cards_tap')}</small></span>
  <span class="fc bk"><small>${t('cards_ans')}</small><b>${src}</b>${n.book && n.book.author ? `<span class="mut">${esc(n.book.author)}</span>` : ''}</span></span></button>
  <div class="row" style="margin-top:12px"><button class="g grow" data-a="cardnext" data-v="0">${t('cards_again1')}</button><button class="grow" data-a="cardnext" data-v="1">${t('cards_ok')} ✓</button></div>
  <p class="mut">${t('cards_hint')}</p>`;
}
views.mine = () => {
  const L = S.lib;
  S.seg = S.tab === 'books' ? 'books' : S.tab === 'videos' ? 'video' : 'learn';
  const head = `<h2>${t(S.tab === 'books' ? 'tab_books' : S.tab === 'videos' ? 'tab_videos' : 'tab_mine')}</h2>`;
  if (!L) return head + `<div class="card mut">${t('loading')}</div>`;
  if (S.cards) return cardsView();
  if (S.myBook) {
    const b = L.books.find((x) => x.id === S.myBook);
    if (b) return `<button class="g s" data-a="mybookback" style="margin-bottom:10px">${t('back')}</button>${bookCard(b)}`;
    S.myBook = null;
  }
  const search = `<input id="nq" type="search" placeholder="${t('lr_search')}" value="${esc(S.nq)}" style="margin:0 0 12px">`;
  const seg = '';
  if (S.seg === 'learn') return head + search + learnView();
  const pv = L.pending_voice;
  const pvCard = pv ? `<div class="card hi">🎙 ${t('pending_voice', fmtTs(pv.sec))} <button class="g s" data-a="vdiscard">${t('discard')}</button></div>` : '';
  if (S.seg === 'video') return head + seg + pvCard + watchView();
  const lists = [['reading', t('sh_reading')], ['done', t('sh_done')], ['want', t('sh_want')]];
  const list = L.books.filter((b) => b.status === S.shelf);
  const tile = (b) => `<button class="tile" data-a="mybook" data-id="${b.id}">${cover(b, 'lg')}<b>${esc(b.title)}</b>
    ${b.status === 'reading' ? (b.total_pages ? `<span class="bar"><i style="width:${pct(b)}%"></i></span><span class="mut">${pct(b)}%</span>` : `<span class="mut">${b.cur_page ? t('prog_nototal', b.cur_page) : t('st_reading')}</span>`)
      : b.status === 'done' ? `<span class="mut">✓ ${t('st_done')}</span>` : `<span class="mut">${b.total_pages ? t('pages_n', b.total_pages) : t('st_want')}</span>`}</button>`;
  const due = dueCards().length, pool = cardPool().length;
  return head + seg + pvCard
    + `<div class="seg sub" id="shelf">${lists.map(([k, l]) => `<button data-a="shelf" data-v="${k}" aria-pressed="${S.shelf === k}">${l} <span>${L.books.filter((b) => b.status === k).length}</span></button>`).join('')}</div>`
    + (list.length ? `<div class="grid">${list.map(tile).join('')}</div>` : emptyBox(S.shelf === 'want' ? t('want_empty') : S.shelf === 'done' ? t('done_empty') : t('no_books'), `<button class="s" data-a="sheet" data-v="${S.shelf === 'want' ? 'want' : 'book'}">${t('add_book')}</button>`))
    + `<button class="g" style="width:100%;margin:12px 0" data-a="sheet" data-v="${S.shelf === 'want' ? 'want' : 'book'}">${t('sh_book')}</button>`
    + (pool ? `<div class="card row"><div class="grow"><h3>🧠 ${t('cards')}</h3><div class="mut">${due ? t('cards_due', due) : t('cards_none_due')}</div></div><button class="s" data-a="cards">${t('cards_start')}</button></div>` : '')
    + topicsCard();
};

// Kitob sahifasi: shu kitobni kim o'qiyapti
function bookView() {
  const P = S.bookPage, D = P.data;
  const back = `<button class="g s" data-a="bookback" style="margin-bottom:10px">${t('back')}</button>`;
  if (!D) return back + `<div class="card mut">${t('loading')}</div>`;
  const b = D.book;
  const bar = (r) => r.total_pages ? Math.min(100, Math.round((r.cur_page / r.total_pages) * 100)) : 0;
  const readers = D.readers.map((r) => `<div class="lead"><div class="who grow">${avatar(r.user)}<div class="grow">
    <button class="link" data-a="user" data-id="${r.user.id}">${esc(r.user.name)}</button>${S.me && r.user.id === S.me.id ? ` <span class="mut">(${t('you')})</span>` : ''}
    ${r.status === 'done' ? `<div class="mut">✓ ${t('st_done')}</div>` : r.status === 'want' ? `<div class="mut">${t('st_want')}</div>` : r.total_pages ? `<div class="bar" style="margin:4px 0"><i style="width:${bar(r)}%"></i></div><div class="mut">${t('prog', r.cur_page, r.total_pages, bar(r))}</div>` : `<div class="mut">${t('st_reading')}</div>`}</div></div></div>`).join('');
  return back + `<div class="card"><div class="book">${cover(b, 'big')}
  <div class="grow"><h2 style="margin:0">${esc(b.title)}</h2><div class="mut">${esc(b.author)}</div>
  <div class="row" style="margin-top:10px">${D.my_book_id ? `<button class="g s" data-a="bookmine" data-id="${D.my_book_id}">${t('open_mine')}</button>` : `<button class="s" data-a="metoo">${t('me_too')}</button><button class="g s" data-a="metoo" data-v="want">${t('sh_want')}</button>`}</div></div></div></div>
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
  if (v) { S.vid = v.id; return { id: v.id, yt: v.yt_id, title: v.title, author: v.author || '', start: 0 }; }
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
  ${vs.length > 1 || (S.temp && vs.length) ? `<div class="vlist">${vs.map((x) => { const k = ((S.lib && S.lib.notes) || []).filter((n) => n.video && n.video.id === x.id).length; return `<button class="vit" data-a="vpick" data-id="${x.id}" aria-pressed="${!S.temp && x.id === S.vid}"><img src="https://i.ytimg.com/vi/${esc(x.yt_id)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><b>${esc(x.title)}</b><span class="mut">${x.author ? esc(x.author) + ' · ' : ''}${t('vid_notes', k)}</span></button>`; }).join('')}</div>` : ''}
  ${v ? `<div class="card" style="margin-top:12px"><h3>${esc(v.title)}</h3>${v.author ? `<div class="mut">${esc(v.author)}</div>` : ''}<div class="player" id="pshell" data-key="${esc(v.yt)}"><div id="yt"></div></div><div id="wb">${watchBody(v)}</div></div>` : emptyBox(t('no_vids'), `<button class="s" data-a="sheet" data-v="video">${t('add_yt')}</button>`)}`;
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
function chForm(c) {
  const v = (k, d = '') => esc(c ? c[k] ?? d : d);
  const id = c ? c.id : '';
  return `<div class="card hi"><h3>${c ? t('ch_edit') : t('new_ch')}</h3><div class="mut">${t('admin_only')}</div>
  <label class="fl2">${t('ch_name_l')}<input id="cT${id}" maxlength="120" placeholder="${t('ch_name')}" value="${v('title')}"></label>
  <label class="fl2">${t('ch_book')}<input id="cB${id}" maxlength="200" value="${v('book')}"></label>
  <div class="row"><label class="fl2 grow">${t('ch_days')}<input id="cD${id}" inputmode="numeric" value="${v('days', '30')}"></label><label class="fl2 grow">${t('ch_pages')}<input id="cP${id}" inputmode="numeric" value="${v('pages', '20')}"></label></div>
  <div class="row"><label class="fl2 grow">${t('ch_start')}<input type="date" id="cS${id}" value="${v('start', localDay(1))}"></label><label class="fl2 grow">${t('ch_winners')}<input id="cW${id}" inputmode="numeric" value="${v('winners', '3')}"></label></div>
  <label class="fl2">${t('ch_prize_l')}<input id="cZ${id}" maxlength="300" placeholder="${t('ch_prize')}" value="${v('prize')}"></label>
  <label class="fl2">${t('ch_descr')}<textarea id="cR${id}" maxlength="1000" placeholder="${t('ch_descr_ph')}">${v('descr')}</textarea></label>
  ${c ? `<label class="fl2">${t('ch_group')}<input id="cG${id}" maxlength="200" inputmode="url" value="${v('group_url')}"></label>
  <label class="ck"><input type="checkbox" id="cX${id}" ${c.gated ? 'checked' : ''}> ${t('ch_gated')}</label>
  <div class="row"><label class="fl2 grow">${t('ch_amt')}<input id="cA${id}" inputmode="numeric" value="${esc(String(c.pay_amount ?? 25000))}"></label><label class="fl2 grow">${t('ch_holder')}<input id="cK${id}" maxlength="80" value=""></label></div>
  ${S.owner ? `<label class="fl2">${t('ch_card')}<input id="cC${id}" inputmode="numeric" autocomplete="off" maxlength="23" value="" placeholder="${S.adm && S.adm.data && S.adm.data.pay_card_tail ? esc(t('ch_card_set', S.adm.data.pay_card_tail)) : '8600 ...'}"></label>` : ''}` : ''}
  <label class="ck"><input type="checkbox" id="cO${id}" ${c && c.promo ? 'checked' : ''}> ${t('ch_promo')}</label>
  <label class="ck"><input type="checkbox" id="cH${id}" ${c ? (c.hidden ? 'checked' : '') : ''}> ${t('ch_hidden')}</label>
  <div class="row" style="margin-top:10px"><button data-a="${c ? 'csave' : 'cadd'}" data-id="${id}">${c ? t('save') : t('announce_create')}</button><button class="g" data-a="${c ? 'ceditx' : 'cformx'}">${t('cancel')}</button></div></div>`;
}
function rankCard() {
  const R = S.rank || { p: 'w' };
  return `<div class="card" id="rank"><h3>🏆 ${t('rating')}</h3>
  <div class="seg sub" style="margin-top:8px">${[['d', t('r_day')], ['w', t('r_week')], ['m', t('r_month')]].map(([k, l]) => `<button data-a="rankp" data-v="${k}" aria-pressed="${R.p === k}">${l}</button>`).join('')}</div>
  ${!R.data ? `<div class="mut">${t('loading')}</div>` : R.data.top.length ? R.data.top.map((x, i) => `<div class="lead${S.me && x.user.id === S.me.id ? ' me' : ''}"><span class="n">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(x.user)}<button class="link grow" data-a="user" data-id="${x.user.id}">${esc(x.user.name)}</button><b>${t('pages_n', x.pages)}</b></div>`).join('')
    + (R.data.me.rank && R.data.me.rank > 10 ? `<div class="lead me"><span class="n">${R.data.me.rank}</span><span class="grow">${t('you')}</span><b>${t('pages_n', R.data.me.pages)}</b></div>` : '') : `<p class="mut">${t('rank_empty')}</p>`}</div>`;
}
views.ch = () => {
  if (S.chOpen) return chDetail();
  const today = localDay();
  const list = S.chs ? S.chs.challenges : null;
  const card = (c) => {
    const stt = chState(c, today);
    const badge = stt === 'live' ? t('ch_dayn', dayNo(c, today), c.days) : stt === 'soon' ? t('ch_in', Math.round((Date.parse(c.start) - Date.parse(today)) / 864e5)) : t('ch_over');
    return `<div class="card"><div class="row sp"><h3><button class="link title" data-a="chopen" data-id="${c.id}">${esc(c.title)}</button></h3><span class="row">${c.hidden ? `<span class="tag" style="background:var(--mut)">${t('ch_draft')}</span>` : ''}<span class="tag ${stt === 'live' ? 'o' : ''}">${badge}</span></span></div>
    <div class="mut">${c.book ? '📖 ' + esc(c.book) + ' · ' : ''}${t('ch_meta', c.days, c.pages)} · ${t('members_n', c.members)}</div>
    ${c.prize ? `<div class="prize">🎁 ${esc(c.prize)} <span class="mut">· ${t('ch_winners_n', c.winners)}</span></div>` : ''}
    ${c.joined && stt !== 'soon' ? `<div class="bar"><i style="width:${Math.min(100, (c.done / c.days) * 100)}%"></i></div><div class="mut">${t('ch_prog', c.done, c.days)}${stt === 'live' ? ' · ' + t('ch_today', c.today_pages, c.pages) : ''}</div>` : ''}
    <div class="row" style="margin-top:10px">${c.joined ? (stt === 'live' ? `<button class="s" data-a="sheet" data-v="pages">${t('log_pages')}</button>` : `<span class="tag o">✓ ${t('ch_joined')}</span>`) : stt !== 'over' ? `<button class="s" data-a="cjoin" data-id="${c.id}">${t('join')}</button>` : ''}
    <button class="g s" data-a="chopen" data-id="${c.id}">${t('ch_more')}</button></div></div>`;
  };
  const live = list ? list.filter((c) => chState(c, today) !== 'over') : [], over = list ? list.filter((c) => chState(c, today) === 'over') : [];
  return `<h2>${t('challenges')}</h2>
  ${canP('challenges') ? (S.chForm ? chForm(null) : `<button class="g" style="width:100%;margin-bottom:12px" data-a="cform">➕ ${t('new_ch')}</button>`) : ''}
  ${!list ? `<div class="card mut">${t('loading')}</div>` : live.length ? live.map(card).join('') : emptyBox(t('no_ch_user'))}
  ${rankCard()}
  ${over.length ? `<div class="sh"><h3>${t('ch_past')}</h3></div>${over.map(card).join('')}` : ''}`;
};
function chDetail() {
  const P = S.chOpen, D = P.data, today = localDay();
  const back = `<button class="g s" data-a="chback" style="margin-bottom:10px">${t('back')}</button>`;
  if (!D) return back + `<div class="card mut">${t('loading')}</div>`;
  const c = D.challenge, stt = chState(c, today);
  if (S.chEdit) return back + chForm(c);
  const dm = new Map(((D.mine && D.mine.days) || []).map((x) => [x.day, x.pages]));
  const cal = [];
  for (let i = 0; i < c.days; i++) {
    const d = addDays(c.start, i), p = dm.get(d) || 0;
    const cls = d > today ? 'fut' : p >= c.pages ? 'ok' : p > 0 ? 'part' : d === today ? 'now' : 'miss';
    cal.push(`<i class="${cls}${d === today ? ' today' : ''}" title="${d}: ${p}">${i + 1}</i>`);
  }
  const R = S.chRes;
  const showPath = stt !== 'over' && (c.joined || joinOpen(c, today)) && joinState(c, { book: !!(D.mine && D.mine.book) }, P.acc).cur < 4 && !S.chSwitch;
  return back + `<div class="card hero"><div class="row sp"><span class="tag ${stt === 'live' ? 'o' : ''}">${stt === 'live' ? t('ch_dayn', dayNo(c, today), c.days) : stt === 'soon' ? t('ch_in', Math.round((Date.parse(c.start) - Date.parse(today)) / 864e5)) : t('ch_over')}</span><span class="mut">${c.start} – ${c.end_day}</span></div>
  <h2 style="margin:10px 0 4px">${esc(c.title)}</h2><div class="mut">${c.book ? '📖 ' + esc(c.book) + ' · ' : ''}${t('ch_meta', c.days, c.pages)}</div>
  <div class="kp" style="margin-top:12px"><div><b>${c.members}</b><span>${t('ch_members')}</span></div><div><b>${D.finishers}</b><span>${stt === 'over' ? t('ch_finished') : t('ch_ontrack')}</span></div><div><b>${c.winners}</b><span>${t('ch_prizes')}</span></div></div>
  ${c.prize ? `<div class="prize">🎁 ${esc(c.prize)}</div>` : ''}</div>
  ${showPath ? joinPath(c, D, P.acc, today) + `<details class="card rules"><summary><b>${t('js_rules')}</b></summary><p class="txt" style="margin-top:4px">${t('ch_rule', c.pages, c.days, c.winners)}</p><p class="txt"><b>${t('el_rule', c.pages)}</b> ${t('el_rule2', 2)}</p>
  ${c.descr ? `<p class="txt">${esc(c.descr)}</p>` : ''}${c.gallery && c.gallery.length ? `<h3 style="margin-top:10px">${t('gal_title')}</h3>${galleryHtml(c.gallery)}` : ''}<p class="mut">${t('ch_join_note')}</p></details>` : `  ${c.gallery && c.gallery.length ? `<div class="card"><h3>${t('gal_title')}</h3>${galleryHtml(c.gallery)}</div>` : ''}
  ${c.joined && c.prize_gated ? `<div class="card hi"><div class="elig y">${t('js_ready')}</div>${c.group_url ? `<button style="margin-top:10px;width:100%" data-a="opengroup" data-v="${esc(c.group_url)}">${t('group_join', esc(c.title))}</button><p class="mut" style="margin-top:6px">${t('ac_group_d')}</p>` : ''}</div>` : ''}
  <div class="card"><h3>${t('ch_rules')}</h3><p class="txt" style="margin-top:4px">${t('ch_rule', c.pages, c.days, c.winners)}</p><p class="txt"><b>${t('el_rule', c.pages)}</b> ${t('el_rule2', 2)}</p>
  ${c.gated ? `<h3 style="margin-top:12px">${t('ac_title')}</h3><p class="mut">${t('ac_d')}</p><ol class="acl"><li>${t('ac_inv', c.invite_goal || 10)}</li><li>${t('ac_pay', fmtSum(c.pay_amount ?? 25000))}</li><li>${t('ac_ref', c.ref_goal || 2)}</li></ol>` : ''}${c.prize_gated && !c.joined ? `<h3 style="margin-top:12px">🎁 ${t('pz_title')}</h3><p class="mut">${t('pz_d', c.join_close ? esc(fmtDay(c.join_close)) : '')}</p><ol class="acl"><li>${t('ac_inv', c.invite_goal || 10)}</li><li>${t('ac_pay', fmtSum(c.pay_amount ?? 25000))}</li><li>${t('ac_ref', c.ref_goal || 2)}</li></ol>` : ''}${c.descr ? `<p class="txt">${esc(c.descr)}</p>` : ''}
  ${c.joined && c.group_url && !c.gated && !c.prize_gated ? `<button class="g" style="margin-top:10px;width:100%" data-a="opengroup" data-v="${esc(c.group_url)}">${t('group_join', esc(c.title))}</button>` : ''}
  ${c.join_close ? `<p class="mut">${today > c.join_close ? t('jc_closed') : t('jc_until', esc(fmtDay(c.join_close)))}</p>` : ''}
  ${!c.joined && stt !== 'over' && !(c.join_close && today > c.join_close) ? (S.chJoin ? '' : `<button style="margin-top:10px;width:100%" data-a="cjoin" data-id="${c.id}">${t('join')}</button>`) + `<p class="mut">${t('ch_join_note')}</p>` : ''}</div>
  ${!c.joined && stt !== 'over' && S.chJoin && !(c.join_close && today > c.join_close) ? joinForm(c) : ''}
  ${c.joined && (!D.mine || !D.mine.book || S.chSwitch) && stt !== 'over' ? joinForm(c, true) : ''}
  ${c.joined && c.gated && P.acc ? accessHtml(c, P.acc) : ''}
  ${c.joined && c.prize_gated && P.acc ? prizeHtml(c, P.acc) : ''}
`}
  ${c.joined && D.mine && D.mine.book && (!c.gated || (P.acc && P.acc.granted)) ? entryForm(c, D.mine, stt, today) : ''}
  ${c.joined && !showPath ? `<div class="card"><div class="row sp"><h3>${t('ch_my')}</h3>${D.my_rank ? `<span class="tag o">#${D.my_rank}</span>` : ''}</div>
    <div class="mut">${t('ch_prog', c.done, c.days)} · ${t('pages_n', c.my_pages)}</div>
    ${stt === 'live' ? `<div class="bar"><i style="width:${Math.min(100, (c.today_pages / c.pages) * 100)}%"></i></div><div class="row sp"><span>${t('ch_today', c.today_pages, c.pages)}</span><button class="s" data-a="sheet" data-v="pages">${t('log_pages')}</button></div>` : ''}
    <div class="cal">${cal.join('')}</div><div class="mut legend"><i class="ok"></i>${t('cal_ok')} <i class="part"></i>${t('cal_part')} <i class="miss"></i>${t('cal_miss')}</div>
    ${stt !== 'over' ? `<button class="link mut" data-a="cleave" data-id="${c.id}">${t('leave')}</button>` : ''}</div>` : ''}
  <div class="card"><h3>${t('rating')}</h3>${D.board.length ? D.board.map((x, i) => `<div class="lead${S.me && x.id === S.me.id ? ' me' : ''}"><span class="n">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(x.user)}<button class="link grow" data-a="user" data-id="${x.id}">${esc(x.name)}${x.finished ? ` <span title="${t('ch_finished_book')}">📗</span>` : ''}</button><span class="mut">${x.done}/${c.days}</span><b>${t('pages_n', x.pages)}</b></div>`).join('') : `<p class="mut">${t('ch_noone')}</p>`}</div>
  ${S.admin ? `<div class="card hi"><h3>${t('admin_panel')}</h3>${canP('challenges') ? `<div class="row" style="margin-top:8px">${c.hidden ? `<button class="s" data-a="cpub" data-id="${c.id}">👁 ${t('ch_publish')}</button>` : ''}<button class="g s" data-a="cedit">✏️ ${t('ch_edit')}</button><button class="g s" data-a="cposter">📸 ${t('ch_poster')}</button>${S.owner ? `<button class="g s" data-a="cann" data-id="${c.id}">📣 ${t('announce')}</button>` : ''}<button class="g s" data-a="cdel" data-id="${c.id}">${t('del')}</button></div>` : ''}<div class="row" style="margin-top:8px"><button class="g s" data-a="cres" data-id="${c.id}">🏁 ${t('ch_results')}</button></div>
    ${adminBoard(c)}
    ${queueHtml(c)}
    ${R && R.id === c.id ? `<div class="pv">${esc(R.text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))}</div>${R.ended ? '' : `<p class="mut">${t('ch_res_early')}</p>`}${R.announced ? `<p class="mut">✓ ${t('ch_res_sent')}</p>` : ''}${S.owner ? `<button data-a="cressend" data-id="${c.id}">${t('ch_res_send')}</button>` : ''}` : ''}</div>` : ''}`;
}

// ---------- Chellenjga qo'shilish yo'li: har bir qadamda bitta aniq ish ----------
const grantedA = (a) => !!a && !String(a).startsWith('rv:');
function joinState(c, my, acc) {
  const joined = !!c.joined, book = !!(my && my.book);
  const access = acc ? acc.access : my ? my.access : '';
  const granted = !c.gated || (acc ? acc.granted : grantedA(access));
  const payNew = (acc ? acc.pay && acc.pay.status : my && my.pay) === 'new';
  const review = !granted && (String(access).startsWith('rv:') || payNew);
  const cur = !joined || !book ? 1 : !granted ? (review ? 3 : 2) : 4;
  return { cur, joined, book, granted, review, steps: c.gated ? [1, 2, 3, 4] : [1, 4] };
}
const joinOpen = (c, today) => chState(c, today) !== 'over' && !(c.join_close && today > c.join_close);
function stepDots(J) {
  return `<div class="jdots">${J.steps.map((k, i) => `<span class="${k < J.cur ? 'd' : k === J.cur ? 'c' : ''}"><b>${k < J.cur ? '✓' : i + 1}</b>${t('js' + k)}</span>`).join('')}</div>`;
}
// Bosh sahifa: chellenj boshlanguncha eng muhim karta
function joinHome(c, today) {
  const J = joinState(c, c.my, null), stt = chState(c, today);
  const badge = stt === 'live' ? t('ch_dayn', dayNo(c, today), c.days) : t('ch_in', Math.round((Date.parse(c.start) - Date.parse(today)) / 864e5));
  const head = `<div class="row sp"><b class="jt">🏁 ${esc(c.title)}</b><span class="tag ${stt === 'live' ? 'o' : ''}">${badge}</span></div>
    <div class="mut">${t('ch_meta', c.days, c.pages)}${c.prize ? ' · 🎁 ' + esc(c.prize) : ''}</div>`;
  if (J.cur === 4) return `<button class="card jhome ok" data-a="chopen" data-id="${c.id}">${head}<div class="elig y" style="margin-top:8px">${t('js_ready')}</div>${stt === 'soon' ? `<div class="mut">${t('js_ready_d', esc(fmtDay(c.start)))}</div>` : ''}</button>`;
  if (!c.joined && !joinOpen(c, today)) return '';
  const idx = J.steps.indexOf(J.cur) + 1;
  return `<div class="card jhome">${head}${stepDots(J)}
    <button class="big" style="margin-top:10px" data-a="chopen" data-id="${c.id}">${t('js_next', idx, t('js' + J.cur))} →</button>
    ${c.join_close && !c.joined ? `<div class="mut" style="margin-top:6px;text-align:center">⏳ ${t('jc_until', esc(fmtDay(c.join_close)))}</div>` : ''}</div>`;
}
// Chellenj sahifasi: qadamlar ro'yxati, faqat hozirgi qadam ochiq
function joinPath(c, D, A2, today) {
  const J = joinState(c, { book: !!(D.mine && D.mine.book) }, A2);
  const body = (k) => {
    if (k === 1) return c.joined ? joinForm(c, true, true) : joinOpen(c, today) ? joinForm(c, false, true) : `<p class="mut">${t('jc_closed')}</p>`;
    if (k === 2) return A2 ? accChoose(c, A2) : `<div class="mut">${t('loading')}</div>`;
    if (k === 3) return `<div class="elig n" style="background:var(--bg);color:var(--ink)">${A2 && A2.pay && A2.pay.status === 'new' && !String(A2.access).startsWith('rv:') ? t('ac_wait') + ' · ' + (A2.pay.method === 'cash' ? t('pq_cash') : t('pq_card')) : t('ac_rv')}</div>`;
    return '';
  };
  const done = (k) => k === 1 && D.mine && D.mine.book ? t('js_book_ok', esc(D.mine.book.title)) : k === 2 && A2 ? (String(A2.access).startsWith('rv:') ? tl(T.ac_by[A2.access.slice(3)] || ['', '']) : A2.pay && A2.pay.status === 'new' ? t('js_pay', fmtSum(A2.pay.amount)) : tl(T.ac_by[A2.access] || ['', ''])) : '';
  return `<div class="card hi" id="jpath"><h3>${t('jp_title')}</h3><p class="mut" style="margin-bottom:6px">${t('jp_d')}</p>${c.prize_gated ? `<div class="tip" style="margin:6px 0">🆓 ${t('pz_free')}</div>` : ''}
  ${J.steps.map((k, i) => `<div class="jstep ${k < J.cur ? 'd' : k === J.cur ? 'c' : 'n'}"><div class="row"><b class="jn">${k < J.cur ? '✓' : i + 1}</b><div class="grow"><b>${t('js' + k)}</b><div class="mut">${k < J.cur ? done(k) : t('js' + k + '_h')}</div></div></div>${k === J.cur ? `<div class="jbody">${body(k)}</div>` : ''}</div>`).join('')}
  ${c.join_close && !c.joined ? `<p class="mut" style="margin-top:8px">⏳ ${today > c.join_close ? t('jc_closed') : t('jc_until', esc(fmtDay(c.join_close)))}</p>` : ''}</div>`;
}
// 2-qadam: 3 yo'ldan birini tanlash, keyin faqat o'sha yo'l ko'rinadi
function accChoose(c, A2) {
  const path = S.acPath || (A2.ready && A2.ready.invite ? 'invite' : A2.ready && A2.ready.ref ? 'ref' : A2.pay && A2.pay.status === 'no' ? 'pay' : '');
  if (!path) {
    const opt = (v, ic, label, prog) => `<button class="jopt" data-a="acpath" data-v="${v}"><span class="ji">${ic}</span><span class="grow"><b>${label}</b>${prog ? `<span class="mut">${prog}</span>` : ''}</span><span>›</span></button>`;
    return `<p class="mut" style="margin:2px 0 6px">${t('js_choose')}</p>
      ${opt('invite', '🔗', t('js_inv', A2.invites.goal), t('ac_prog', A2.invites.count, A2.invites.goal))}
      ${opt('pay', '💳', t('js_pay', fmtSum(A2.pay.amount)), '')}
      ${opt('ref', '👥', t('js_ref', A2.refs.goal), t('ac_prog', A2.refs.count, A2.refs.goal))}`;
  }
  return accTip(c, A2, path) + `<button class="link" style="margin-top:8px" data-a="acpath" data-v="">${t('js_other')}</button>`;
}
function accessHtml(c, A2) {
  if (A2.granted) return `<div class="card"><div class="elig y">${t('ac_ok')} · ${tl(T.ac_by[A2.access] || ['', ''])}</div>${A2.pay.refunded ? `<p class="mut">${t('ac_refunded')}</p>` : ''}
    ${c.group_url ? `<button style="margin-top:10px;width:100%" data-a="opengroup" data-v="${esc(c.group_url)}">${t('group_join', esc(c.title))}</button><p class="mut" style="margin-top:6px">${t('ac_group_d')}</p>` : ''}</div>`;
  if (A2.review) return `<div class="card hi" id="acc"><h3>${t('ac_title')}</h3><div class="elig n" style="background:var(--bg);color:var(--ink)">${t('ac_rv')}</div></div>`;
  return `<div class="card hi" id="acc"><h3>${t('ac_title')}</h3><p class="mut">${t('ac_d')}</p>${accTip(c, A2, 'invite')}${accTip(c, A2, 'pay')}${accTip(c, A2, 'ref')}</div>`;
}
// Bepul kirishli chellenjda: sovg'a yo'li (ixtiyoriy, 3 shartdan biri)
function prizeHtml(c, A2) {
  if (A2.granted) return `<div class="card"><div class="elig y">🎁 ${t('pz_in')}</div></div>`;
  if (!A2.review && c.join_close && localDay() > c.join_close) return `<div class="card"><div class="elig n">${t('pz_closed', esc(fmtDay(c.join_close)))}</div></div>`;
  if (A2.review) return `<div class="card hi" id="acc"><h3>🎁 ${t('pz_title')}</h3><div class="elig n" style="background:var(--bg);color:var(--ink)">${t('ac_rv')}</div></div>`;
  return `<div class="card hi" id="acc"><h3>🎁 ${t('pz_title')}</h3><p class="mut">${t('pz_d', c.join_close ? esc(fmtDay(c.join_close)) : '')}</p>${accTip(c, A2, 'invite')}${accTip(c, A2, 'pay')}${accTip(c, A2, 'ref')}</div>`;
}
function accTip(c, A2, path) {
  const doneBtn = (p) => A2.ready && A2.ready[p] ? `<button style="margin-top:8px;width:100%" data-a="acdone" data-id="${c.id}" data-v="${p}">${t('ac_done')}</button>` : `<button class="g" style="margin-top:8px;width:100%" disabled>${t('ac_done')}</button>`;
  const bar = (n, g) => `<div class="bar"><i style="width:${Math.min(100, (n / g) * 100)}%"></i></div><div class="mut">${t('ac_prog', n, g)}</div>`;
  if (path === 'invite') return `<div class="tip"><b>🔗 ${t('ac_inv', A2.invites.goal)}</b>${bar(A2.invites.count, A2.invites.goal)}<div class="mut">${t('ac_inv_note')}</div>
    ${A2.invites.link ? `<div class="row" style="margin-top:6px"><code class="grow">${esc(A2.invites.link)}</code><button class="g s" data-a="acshare" data-v="${esc(A2.invites.link)}">${t('ac_share')}</button></div>` : `<button class="g s" style="margin-top:6px" data-a="invlink" data-id="${c.id}">${t('ac_link')}</button>`}${doneBtn('invite')}</div>`;
  if (path === 'ref') return `<div class="tip"><b>👥 ${t('ac_ref', A2.refs.goal)}</b>${bar(A2.refs.count, A2.refs.goal)}
    ${A2.refs.names.length ? `<div class="mut">${t('ac_friends', A2.refs.names.map((x) => esc(x.name) + (x.ok ? ' ✓' : ' ⏳')).join(', '))}</div>` : ''}
    <div class="row" style="margin-top:6px"><code class="grow">${esc(A2.refs.link)}</code><button class="g s" data-a="acshare" data-v="${esc(A2.refs.link)}">${t('ac_share')}</button></div>${doneBtn('ref')}</div>`;
  const P2 = A2.pay, step = S.payStep;
  const payBox = P2.status === 'new' ? `<div class="elig n" style="background:var(--bg);color:var(--ink)">${t('ac_wait')} · ${P2.method === 'cash' ? t('pq_cash') : t('pq_card')}</div>`
    : step === 'card' ? (P2.card ? `<p class="mut">${t('ac_card_d', fmtSum(P2.amount))}</p><div class="cardno"><b id="paycard">${esc(P2.card)}</b>${P2.holder ? `<span>${esc(P2.holder)}</span>` : ''}<button class="g s" data-a="copycard">${t('ac_copy')}</button></div>
        <label class="fl2">${t('ac_receipt')}<input type="file" id="payR" accept="image/*"></label><div class="row" style="margin-top:8px"><button class="s" data-a="paysend" data-id="${c.id}" data-v="card">${t('ac_send')}</button><button class="g s" data-a="paystep" data-v="">${t('cancel')}</button></div>` : `<p class="mut">${t('ac_nocard')}</p>`)
    : `${P2.status === 'no' ? `<p class="mut">${t('ac_no')}</p>` : ''}<div class="row"><button class="s" data-a="paystep" data-id="${c.id}" data-v="card">${t('ac_card')}</button><button class="g s" data-a="paysend" data-id="${c.id}" data-v="cash">${t('ac_cash')}</button></div>`;
  return `<div class="tip"><b>💳 ${t('ac_pay', fmtSum(P2.amount))}</b><div style="margin-top:6px">${payBox}</div></div>`;
}
function joinForm(c, pickOnly, bare) {
  const L = S.lib, books = L ? L.books.filter((b) => b.status !== 'done') : [];
  const J = S.chJoinMode || (books.length ? 'shelf' : 'new');
  return `<div class="${bare ? '' : 'card hi'}" id="cjoin">${bare ? '' : `<h3>${pickOnly ? (S.chSwitch ? t('sw_book') : t('ce_choose')) : t('cj_title')}</h3><p class="mut" style="margin:4px 0 8px">${S.chSwitch ? t('sw_d') : t('cj_d')}</p>`}
  ${books.length ? `<div class="seg"><button aria-pressed="${J === 'shelf'}" data-a="cjmode" data-v="shelf">${t('cj_shelf')}</button><button aria-pressed="${J === 'new'}" data-a="cjmode" data-v="new">${t('cj_new')}</button></div>` : ''}
  ${J === 'shelf' && books.length ? `<select id="cjb">${books.map((b) => `<option value="${b.id}">${esc(b.title)}${b.author ? ' — ' + esc(b.author) : ''}</option>`).join('')}</select>`
    : `<input id="cjt" maxlength="200" placeholder="${t('book_title')}"><input id="cja" maxlength="200" placeholder="${t('author')}">`}
  <input id="cjp" type="number" inputmode="numeric" min="1" max="20000" placeholder="${t('cj_total')}">
  <label class="ck"><input type="checkbox" id="cons2" ${S.me && S.me.consent ? 'checked' : ''}> ${t('ce_cons')}</label>
  <button style="margin-top:10px;width:100%" data-a="cjgo" data-id="${c.id}">${S.chSwitch ? t('save') : t('cj_go')}</button>${S.chSwitch ? `<button class="g" style="margin-top:8px;width:100%" data-a="swbook">${t('cancel')}</button>` : ''}</div>`;
}
function entryForm(c, M, stt, today) {
  const b = M.book, E = M.entries || [];
  const day = S.ceDay === 'y' ? addDays(today, -1) : today;
  const cur = E.find((x) => x.day === day);
  const last = E.find((x) => x.day < day);
  const from = cur ? cur.from_page : (b.cur_page || 0) + 1;
  const canLog = stt === 'live' || (stt === 'over' && addDays(today, -1) <= c.end_day && S.ceDay === 'y');
  const pct = b.total_pages ? Math.min(100, (b.cur_page / b.total_pages) * 100) : 0;
  const left = Math.max(1, Math.round((Date.parse(c.end_day) - Date.parse(today > c.start ? today : c.start)) / 864e5) + 1);
  const pace = b.total_pages && b.cur_page < b.total_pages ? Math.max(c.pages, Math.ceil((b.total_pages - (b.cur_page || 0)) / left)) : 0;
  const stTag = (x) => `<span class="tag${x.status === 'sent' ? ' o' : ''}">${t('ce_st_' + x.status)}</span>`;
  const chips = (x) => `<div class="chips"><span class="${x.ok ? 'y' : 'n'}">${x.ok ? '✓' : '✕'} ${t('st_ok')}</span><span class="${x.on_time ? 'y' : 'n'}">${x.on_time ? '✓ ' + t('st_time') : '✕ ' + t('st_late')}</span><span class="${x.shared_on_time ? 'y' : 'n'}">${x.shared ? '✓ ' + t('st_sh') : '✕ ' + t('st_nosh')}</span></div>`;
  const EL = M.eligible;
  return `<div class="card hi" id="centry"><div class="row sp"><h3>${t('ce_title')}</h3>${stt === 'live' ? `<div class="seg" style="margin:0"><button aria-pressed="${S.ceDay !== 'y'}" data-a="ceday" data-v="t">${t('today')}</button>${today > c.start ? `<button aria-pressed="${S.ceDay === 'y'}" data-a="ceday" data-v="y">${t('yesterday')}</button>` : ''}</div>` : ''}</div>
  ${EL ? (EL.stopped ? `<div class="elig n">${t('st_stop', EL.missed.length)}</div>` : `<div class="elig ${EL.ok ? 'y' : 'n'}">${EL.ok ? t('el_ok') : EL.noprize && !EL.missed.length && !(EL.excused || []).length ? '🎁 ' + t('pz_no') : t('el_bad', EL.missed.length + (EL.excused || []).length)}</div>`) : ''}
  <div class="who" style="margin-top:8px">${cover(b)}<div class="grow"><b>${esc(b.title)}</b>${b.author ? `<div class="mut">${esc(b.author)}</div>` : ''}
  <button class="link mut" data-a="swbook">${t('sw_book')}</button>
  ${b.total_pages ? `<div class="bar"><i style="width:${pct}%"></i></div><div class="mut">${b.cur_page >= b.total_pages ? t('ce_done_book') : t('ce_book', b.cur_page || 0, b.total_pages) + (pace ? ' · ' + t('ce_pace', pace) : '')}</div>` : ''}</div></div>
  ${canLog || stt === 'live' ? `<div class="row" style="margin-top:10px"><label class="fl2 grow">${t('ce_from')}<input id="ceF" type="number" inputmode="numeric" min="0" value="${from}"></label><label class="fl2 grow">${t('ce_to')}<input id="ceT" type="number" inputmode="numeric" min="0" value="${cur ? cur.to_page : ''}" placeholder="${from + c.pages - 1}"></label></div>
  <label class="fl2">${t('ce_q')}<textarea id="ceQ" maxlength="2000" placeholder="${t('ce_q_ph')}">${cur ? esc(cur.quotes) : ''}</textarea></label>
  <label class="fl2">${t('ce_s')}<textarea id="ceS" maxlength="2000" placeholder="${t('ce_s_ph')}">${cur ? esc(cur.summary) : ''}</textarea></label>
  ${S.me && !S.me.consent ? `<label class="ck"><input type="checkbox" id="cons2"> ${t('ce_cons')}</label>` : ''}
  <button style="margin-top:10px;width:100%" data-a="cesave" data-id="${c.id}" data-day="${day}">${t('ce_save')}</button>
  ${cur && !(EL && EL.stopped) ? `<button class="${cur.shared ? 'g ' : ''}" style="margin-top:8px;width:100%" data-a="pcshare" data-id="${c.id}" data-day="${day}">${cur.shared ? t('pc_done') + ' · ' : ''}${t('pc_share')}</button>` : ''}` : ''}
  ${stt !== 'soon' ? excuseHtml(c, M, today) : ''}
  ${E.length ? `<h3 style="margin-top:16px">${t('ce_hist')}</h3>${E.slice(0, 7).map((x) => `<div class="tip"><div class="row sp"><b>${esc(fmtDay(x.day))} · ${t('ce_pages', x.from_page, x.to_page)}</b>${stTag(x)}</div>${chips(x)}${x.quotes ? `<blockquote>${esc(x.quotes)}</blockquote>` : ''}${x.summary ? `<p class="txt">${esc(x.summary)}</p>` : ''}</div>`).join('')}` : ''}</div>`;
}
function excuseHtml(c, M, today) {
  const X = M.excuses || [], open = S.exOpen === c.id;
  const days = []; for (let i = 0; i <= 3; i++) { const d = addDays(today, -i); if (d >= c.start && d <= c.end_day) days.push(d); }
  return `<div style="margin-top:14px">${open ? `<div class="card" style="margin:0;background:var(--bg)"><b>${t('ex_btn')}</b><p class="mut">${t('ex_d')}</p>
    <label class="fl2">${t('ex_day')}<select id="exD">${days.map((d) => `<option value="${d}">${esc(fmtDay(d))}</option>`).join('')}</select></label>
    <textarea id="exR" maxlength="500" placeholder="${t('ex_ph')}"></textarea>
    <div class="row" style="margin-top:8px"><button class="s" data-a="exsend" data-id="${c.id}">${t('ex_send')}</button><button class="g s" data-a="exopen" data-id="${c.id}">${t('cancel')}</button></div></div>`
    : days.length ? `<button class="g s" data-a="exopen" data-id="${c.id}">${t('ex_btn')}</button>` : ''}
  ${X.length ? X.slice(0, 5).map((x) => `<div class="tip"><div class="row sp"><b>${esc(fmtDay(x.day))}</b><span class="tag${x.status === 'ok' ? ' o' : ''}">${t('ex_st_' + x.status)}</span></div><p class="txt">${esc(x.reason)}</p></div>`).join('') : ''}</div>`;
}
const plain = (h) => h.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
function adminBoard(c) {
  const A2 = S.adm && S.adm.ch === c.id ? S.adm.data : null;
  if (!A2) return `<div style="margin-top:14px"><div class="row sp"><b>${t('ad_title')}</b><button class="g s" data-a="admload" data-id="${c.id}">${t('ad_load')}</button></div></div>`;
  const days = []; for (let i = 0; i < c.days; i++) days.push(addDays(c.start, i));
  const exs = A2.excuses || [];
  const gs = `<div class="tip" id="gstats"><b>${t('gst_title')}</b><p class="mut">${t('gst_d')}</p><div class="row sp"><span class="tag ${A2.group_bound ? 'o' : ''}">${A2.group_bound ? t('gst_bound') : t('gst_unbound')}</span><span class="mut">${A2.stats_on ? t('gst_is_on') : t('gst_is_off')}</span></div>
    ${A2.group_bound && canP('challenges') ? `<button class="${A2.stats_on ? 'g ' : ''}s" style="margin-top:8px" data-a="gstoggle" data-id="${c.id}" data-v="${A2.stats_on ? 0 : 1}">${A2.stats_on ? t('gst_off') : t('gst_on')}</button>` : ''}
    <details style="margin-top:8px"><summary>${t('gst_prev')}</summary><div class="pv">${esc(plain(A2.stats_preview || ''))}</div></details></div>`;
  const exHtml = `<div class="tip" id="exq"><b>${t('ex_title')} (${exs.length})</b>${exs.length ? exs.map((x) => `<div style="margin-top:8px"><b>${esc(x.name)}</b> · ${esc(fmtDay(x.day))}<p class="txt">${esc(x.reason)}</p>${canP('excuses') ? `<div class="row"><button class="s" data-a="exdec" data-id="${x.id}" data-v="ok">${t('ex_ok')}</button><button class="g s" data-a="exdec" data-id="${x.id}" data-v="no">${t('ex_no')}</button></div>` : ''}</div>`).join('') : `<p class="mut">${t('ex_none')}</p>`}</div>`;
  const pays = A2.payments || [];
  const pq = A2.gated ? `<div class="tip" id="payq"><b>${t('pq_title')} (${pays.length})</b>${pays.length ? pays.map((p) => `<div style="margin-top:8px"><div class="row sp"><b>${esc(p.name)}</b><span class="mut">${p.method === 'cash' ? t('pq_cash') : t('pq_card')} · ${p.refunded_at ? t('pq_refunded') : p.refund_due ? '<b>' + t('pq_due') + '</b>' : t('pq_st_' + p.status)}</span></div>
    ${S.rcpt && S.rcpt.id === p.id && S.rcpt.img ? `<img src="${S.rcpt.img}" alt="" style="max-width:100%;border-radius:10px;margin-top:6px">` : ''}
    <div class="row" style="margin-top:6px">${p.has_receipt ? `<button class="g s" data-a="rcpt" data-id="${p.id}">${t('pq_view')}</button>` : ''}${S.owner && p.status !== 'ok' ? `<button class="s" data-a="pdec" data-id="${p.id}" data-v="ok">${t('pq_ok')}</button>` : ''}${S.owner && p.status === 'new' ? `<button class="g s" data-a="pdec" data-id="${p.id}" data-v="no">${t('pq_no')}</button>` : ''}${S.owner && p.status === 'ok' && !p.refunded_at ? `<button class="g s" data-a="pdec" data-id="${p.id}" data-v="refund">${t('pq_refund')}</button>` : ''}</div></div>`).join('') : `<p class="mut">${t('pq_none')}</p>`}</div>` : '';
  return `<div style="margin-top:14px" id="adm"><b>${t('ad_title')}</b><p class="mut">${t('ad_sum', A2.rows.length, A2.eligible)}</p>${gs}${pq}${exHtml}${A2.rows.length ? A2.rows.map((r) => {
    const by = new Map(r.entries.map((x) => [x.day, x]));
    const open = S.admOpen === r.user.id;
    const cells = days.map((d, i) => { const x = by.get(d); const cls = d > A2.today ? 'fut' : x && x.on_time && x.shared_on_time ? 'ok' : ex.has(d) ? 'exc' : !x ? 'miss' : 'part'; return `<i class="${cls}" title="${d}${x ? ': ' + x.pages : ''}">${i + 1}</i>`; }).join('');
    const ex = new Set(r.excused || []);
    return `<div class="tip"><button class="link row sp" style="width:100%;text-align:start" data-a="admopen" data-id="${r.user.id}"><b>${r.eligible && !r.stopped ? ['🥇', '🥈', '🥉'][A2.rows.indexOf(r)] || (A2.rows.indexOf(r) + 1) + '.' : ''} ${esc(r.user.name)}</b><span class="tag ${r.eligible ? 'o' : ''}">${r.stopped ? '⛔' : r.eligible ? '✓' : '✕'}</span></button>
    <div class="mut">${r.book ? '📖 ' + esc(r.book.title) + (r.book.total_pages ? ` · ${r.book.cur_page || 0}/${r.book.total_pages}` : '') : t('ad_nobook')} · ${t('pages_n', r.pages)}</div>
    <div class="mut">${t('ad_days', r.days_ok, r.missed.length)}${r.consent ? '' : ' · ' + t('no_consent')}</div>
    ${A2.gated ? `<div class="row sp"><span class="mut">${tl(T.ad_access[r.access] || T.ad_access[''])} · ${t('ac_prog', r.invites, A2.invite_goal || 10)} · ${t('ac_prog', r.refs, A2.ref_goal || 2)}</span>${!S.owner ? '' : String(r.access).startsWith('rv:') ? `<span class="row"><button class="s" data-a="grant" data-id="${r.user.id}">${t('ad_ok')}</button><button class="g s" data-a="grant" data-id="${r.user.id}" data-v="no">${t('ad_no')}</button></span>` : r.access ? '' : `<button class="g s" data-a="grant" data-id="${r.user.id}">${t('ad_grant')}</button>`}</div>` : ''}<div class="cal">${cells}</div>
    ${open ? r.entries.slice().reverse().map((x) => `<div class="tip"><b>${esc(fmtDay(x.day))} · ${t('ce_pages', x.from_page, x.to_page)}</b> <span class="mut">${x.pages} · ${x.on_time ? t('st_time') : t('st_late')} · ${x.shared ? t('st_sh') : t('st_nosh')}</span>${x.quotes ? `<blockquote>${esc(x.quotes)}</blockquote>` : ''}${x.summary ? `<p class="txt">${esc(x.summary)}</p>` : ''}</div>`).join('') : ''}</div>`;
  }).join('') : `<p class="mut">${t('ad_none')}</p>`}</div>`;
}
function queueHtml(c) {
  const Q = S.queue && S.queue.ch === c.id ? S.queue : null;
  if (!Q) return `<div style="margin-top:14px"><div class="row sp"><b>${t('eq_title')}</b><button class="g s" data-a="eqload" data-id="${c.id}">${t('eq_load')}</button></div></div>`;
  return `<div style="margin-top:14px" id="queue"><b>${t('eq_title')} (${Q.data.new_count})</b>${Q.data.entries.length ? Q.data.entries.map((e) => {
    const v = (S.eqVar && S.eqVar[e.id]) || 'diary', cap = e.captions.find((x) => x.id === v) || e.captions[0];
    return `<div class="tip"><div class="row sp"><b>${esc(e.user.name)} · ${e.n}/${e.days}-kun</b><span class="mut">${t('ce_pages', e.from_page, e.to_page)}</span></div>
    <div class="seg" style="margin:8px 0">${e.captions.map((x) => `<button aria-pressed="${x.id === cap.id}" data-a="eqvar" data-id="${e.id}" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <textarea id="eqt-${e.id}" data-orig="${esc(plain(cap.text))}" rows="7">${esc(plain(cap.text))}</textarea><p class="mut">${e.consent ? t('eq_edit') : t('eq_nocons')}</p>
    <div class="row">${e.consent && canP('entries_send') ? `<button class="s" data-a="eqsend" data-id="${e.id}" data-v="${cap.id}">${t('eq_send')}</button>` : ''}${canP('entries') ? `<button class="g s" data-a="eqskip" data-id="${e.id}">${t('eq_skip')}</button>` : ''}</div></div>`;
  }).join('') : `<p class="mut">${t('eq_none')}</p>`}</div>`;
}

// --- Profil ---
function badgesHtml(st) {
  return `<div class="badges">${(st.badges || []).map((b) => `<div class="badge ${b.on ? '' : 'off'}"><b>${BADGE_ICON[b.id] || '⭐'}</b>${t('b_' + b.id)}</div>`).join('')}</div>`;
}
const MON = { uz: ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
function statsHtml() {
  const D = S.statsData;
  if (!D) return `<div class="card mut" id="stats">${t('loading')}</div>`;
  const mx = Math.max(1, ...D.months.map((m) => m.pages));
  const tmx = Math.max(1, ...D.tags.map((x) => x.k));
  return `<div id="stats"><div class="sh"><h3>${t('stats')}</h3><span class="mut">${D.year}</span></div>
  <div class="kp"><div><b>${D.pages}</b><span>${t('r_pages')}</span></div><div><b>${D.books_done}</b><span>${t('r_books')}</span></div><div><b>${D.best}</b><span>${t('r_streak')}</span></div></div>
  <div class="card" style="margin-top:10px"><h3>${t('stats_months')}</h3><div class="mbars">${D.months.map((m) => `<div><small>${m.pages || ''}</small><i style="height:${Math.max(3, (m.pages / mx) * 100)}%"></i><small>${MON[LANG === 'en' ? 'en' : 'uz'][+m.m.slice(5) - 1]}</small></div>`).join('')}</div></div>
  ${D.tags.length ? `<div class="card"><h3>${t('r_topics')}</h3>${D.tags.map((x) => `<div class="row" style="margin-top:8px"><button class="chip" data-a="tag" data-v="${esc(x.tag)}">#${esc(x.tag)}</button><div class="bar grow" style="margin:0"><i style="width:${(x.k / tmx) * 100}%"></i></div><span class="mut">${x.k}</span></div>`).join('')}</div>` : ''}</div>`;
}
views.me = () => {
  if (S.prof) {
    const P = S.prof, u = P.user, st = P.stats;
    return `<button class="g s" data-a="profback" style="margin-bottom:10px">${t('back')}</button>
    <div class="card"><div class="who">${avatar(u, true)}<div class="grow"><b style="font-size:1.15em">${esc(u.name)}</b>${u.username ? `<div class="mut">@${esc(u.username)}</div>` : ''}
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
  return `<button class="g s" data-a="tab" data-v="home" style="margin-bottom:10px">${t('back')}</button><h2>${t('my_profile')}</h2><div class="card"><div class="who">${avatar(me, true)}<div class="grow"><b style="font-size:1.15em">${esc(me.name)}</b>${me.username ? `<div class="mut">@${esc(me.username)}</div>` : ''}
  <div class="mut">${t('prof_counts', st.public_notes || 0, st.followers || 0, st.following || 0)}</div></div><button class="ib" data-a="tab" data-v="set" aria-label="${t('settings')}">⚙️</button></div>
  <div class="row"><input id="bio" maxlength="300" class="grow" placeholder="${t('bio_ph')}" value="${esc(me.bio)}"><button class="g s" style="margin-top:8px" data-a="biosave">${t('save')}</button></div></div>
  ${statsHtml()}
  <div class="card"><h3>${t('badges')}</h3>${badgesHtml(st)}</div>
  <div class="card"><h3>🏅 ${t('report')}</h3><p class="mut" style="margin:4px 0 8px">${t('report_d')}</p>
  <div class="row">${reportYears().map((y) => `<button class="${y === reportYears()[0] ? '' : 'g '}s" data-a="report" data-v="${y}">${t('report_btn', y)}</button>`).join('')}</div></div>
  <div class="card"><h3>${t('members')}</h3><input id="uq" placeholder="${t('search')}" value="${esc(S.q)}">
  ${users ? users.length ? users.map((u) => `<div class="lead"><div class="who grow">${avatar(u)}<div class="grow"><button class="link" data-a="user" data-id="${u.id}">${esc(u.name)}</button><div class="mut">${u.bio ? esc(u.bio) : t('prof_counts', u.public_notes, u.followers, '').replace(/ · [^·]*$/, '')}</div></div></div>
  <button class="${u.following ? 'g ' : ''}s" data-a="follow" data-id="${u.id}">${u.following ? t('following') : t('follow')}</button></div>`).join('') : `<div class="mut" style="margin-top:8px">${t('no_members')}</div>` : `<div class="mut">${t('loading')}</div>`}</div>
  ${S.owner ? `<div class="card hi"><h3>${t('admin_panel')}</h3>
  ${ai ? `<div class="mut">${t('bot_status', esc(ai.bot), ai.users)}</div><div style="margin-top:6px">${ai.webhook_url === ai.expected_url ? t('wh_ok') : t('wh_bad', esc(ai.webhook_url || t('wh_none')))}</div>` : `<div class="mut">${t('loading')}</div>`}
  <p class="mut">${t('setup_warn')}</p><button data-a="setup">${t('setup_bot')}</button></div>
  <div class="card hi" id="admins"><h3>🛡 ${t('aa_title')}</h3><p class="mut" style="margin:4px 0 8px">${t('aa_d')}</p>${adminsHtml()}</div>` : S.admin ? `<div class="card hi"><h3>🛡 ${t('aa_you')}</h3><p class="mut">${(S.perms || []).map((k) => tl(T.aa_perm[k] || [k, k])).join(' · ') || t('aa_none')}</p></div>` : ''}
  ${S.admin ? `<div class="card hi"><h3>${t('weekly')}</h3><p class="mut" style="margin:4px 0 8px">${t('weekly_d')}</p>${weeklyHtml()}</div>
  <div class="card hi" id="posts"><h3>${t('po_title')}</h3><p class="mut" style="margin:4px 0 8px">${t('po_d')}</p>${postsHtml()}</div>` : ''}
  ${S.admin ? `<div class="card hi" id="tips"><h3>${t('tips')}</h3><p class="mut" style="margin:4px 0 8px">${t('tips_d')}</p>${tipsHtml()}</div>` : ''}`;
};
const optRow = (label, id, cur, opts, act) => `<div class="srow" id="${id}"><span>${label}</span><div class="opts">${opts.map(([k, l]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div></div>`;
views.set = () => {
  const me = S.me || {};
  return `<button class="g s" data-a="tab" data-v="me" style="margin-bottom:10px">${t('back')}</button><h2>${t('settings')}</h2>
  <div class="set" id="setbox">
  ${optRow(t('s_lang'), 'o-lang', LANG, [['uz', "O'zbekcha"], ['en', 'English']], 'lang')}
  ${optRow(t('s_theme'), 'o-theme', S.themePref, [['tg', 'Telegram'], ['light', t('s_light')], ['dark', t('s_dark')]], 'theme')}
  ${optRow(t('s_font'), 'o-font', S.fontPref, [['s', t('s_small')], ['m', t('s_mid')], ['l', t('s_big')]], 'font')}
  <div class="srow"><label for="sgoal">${t('s_goal')}</label><div class="row"><input id="sgoal" inputmode="numeric" value="${me.goal_pages || 20}" style="width:80px;margin:0"><span class="mut">${t('pg_short')}</span></div></div>
  </div>
  <h3 style="margin-top:16px">🔔 ${t('remind')}</h3><div class="set">
  <label class="srow ck"><span>${t('remind_on')}</span><input type="checkbox" id="ron" ${me.remind_on ? 'checked' : ''}></label>
  <div class="srow"><label for="rat">${t('remind_time')}</label><input type="time" id="rat" step="300" value="${esc(me.remind_at || '21:00')}" style="width:auto;margin:0"></div>
  <label class="srow ck"><span>${t('recall_on')}</span><input type="checkbox" id="rrc" ${me.recall_on ? 'checked' : ''}></label></div>
  <p class="mut">${t('remind_need_start')}</p>
  <button style="width:100%" data-a="setsave">${t('save')}</button>
  <h3 style="margin-top:16px">${t('s_privacy')}</h3><div class="set"><label class="srow ck"><span>${t('consent')}</span><input type="checkbox" id="cons" ${me.consent ? 'checked' : ''}></label></div>
  <div class="set" style="margin-top:12px"><button class="srow lnk" data-a="how"><span>${t('how')}</span><span>›</span></button></div>
  <p class="mut center" style="margin-top:14px">Telegram ID: ${esc(me.id)}</p>`;
};
function adminsHtml() {
  const D2 = S.admins;
  if (!D2) return `<button class="s" data-a="aaload">${t('aa_load')}</button>`;
  const perms = D2.perms;
  const list = D2.admins.length ? D2.admins.map((a) => `<div class="tip"><div class="row sp"><div class="who">${avatar(a)}<b>${esc(a.name)}</b>${a.username ? `<span class="mut">@${esc(a.username)}</span>` : ''}</div><button class="g s" data-a="aarm" data-id="${a.id}">${t('aa_rm')}</button></div>
    <div class="chips" style="margin-top:6px">${perms.map((k) => `<label class="ck"><input type="checkbox" data-aap="${a.id}" value="${k}" ${a.perms.includes(k) ? 'checked' : ''}> ${tl(T.aa_perm[k])}</label>`).join('')}</div>
    <button class="s" style="margin-top:6px" data-a="aasave" data-id="${a.id}">${t('save')}</button></div>`).join('') : `<p class="mut">${t('aa_empty')}</p>`;
  const found = S.aaFound;
  return `${list}<div class="tip"><b>${t('aa_add')}</b><div class="row"><input id="aaq" class="grow" placeholder="${t('aa_q')}" value="${esc(S.aaQ || '')}"><button class="g s" style="margin-top:8px" data-a="aafind">${t('search')}</button></div>
    ${found ? found.length ? found.filter((u) => !D2.admins.some((a) => a.id === u.id)).map((u) => `<div class="lead"><div class="who grow">${avatar(u)}<b>${esc(u.name)}</b>${u.username ? `<span class="mut">@${esc(u.username)}</span>` : ''}</div><button class="s" data-a="aaadd" data-id="${u.id}">${t('aa_make')}</button></div>`).join('') : `<p class="mut">${t('no_members')}</p>` : ''}
    <p class="mut" style="margin-top:6px">${t('aa_def', D2.defaults.map((k) => tl(T.aa_perm[k])).join(', '))}</p></div>`;
}
function postsHtml() {
  const P3 = S.posts;
  if (!P3) return `<button class="s" data-a="poload">${t('po_load')}</button>`;
  if (!P3.posts.length) return `<p class="mut">${t('po_none')}</p>`;
  return P3.posts.map((x) => `<div class="tip"><div class="row sp"><b>${esc(fmtDay(x.day))}</b><span class="tag ${x.status === 'posted' ? 'o' : ''}">${tl(T.po_st[x.status] || [x.status, x.status])}${x.status === 'approved' && x.post_at ? ' · ' + new Date(x.post_at * 1000).toLocaleString(LANG === 'en' ? 'en-GB' : 'uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }) : ''}</span></div>
    ${x.image ? `<img src="${esc(x.image)}" alt="" style="width:120px;border-radius:8px;margin-top:6px">` : ''}
    <textarea id="po-${x.day}" maxlength="1000" rows="6" ${x.status === 'posted' || !S.owner ? 'disabled' : ''}>${esc(x.text)}</textarea>
    ${x.status === 'posted' || !S.owner ? '' : `<div class="row" style="margin-top:6px"><button class="s" data-a="posave" data-v="${x.day}">${t('save')}</button><button class="g s" data-a="poprev" data-v="${x.day}">${t('po_prev')}</button></div>`}</div>`).join('');
}
function tipsHtml() {
  const T2 = S.tips;
  if (!T2) return `<button class="s" data-a="tipsload">${t('tips_load')}</button>`;
  const row = (x) => `<div class="tip"><div class="row sp"><b>${esc(fmtDay(x.day))}</b>${x.approved ? `<span class="tag o">✓ ${t('tips_ok')}</span>` : `<span class="tag" style="background:var(--mut)">${t('ch_draft')}</span>`}</div>
    <textarea id="tip-${x.day}" maxlength="1500">${esc(x.text)}</textarea><label class="ck"><input type="checkbox" id="tipa-${x.day}" ${x.approved ? 'checked' : ''}> ${t('tips_ok')}</label>
    ${canP('tips') ? `<button class="s" style="margin-top:6px" data-a="tipsave" data-v="${x.day}">${t('save')}</button>` : ''}</div>`;
  return (T2.tips.length ? T2.tips.map(row).join('') : `<p class="mut">${t('tips_none')}</p>`)
    + `<div class="row" style="margin-top:10px"><input type="date" id="tipnew" value="${localDay(1)}" class="grow" style="margin:0"><button class="g s" data-a="tipadd">${t('tips_add')}</button></div>`;
}
function weeklyHtml() {
  const W = S.weekly;
  if (!W) return `<button class="s" data-a="weeklyshow">${t('weekly_show')}</button>`;
  const plain = W.text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const has = W.top_pages.length || W.top_notes.length;
  return `<div class="pv">${esc(plain)}</div>${W.hidden ? `<p class="mut">${t('weekly_hidden', W.hidden)}</p>` : ''}
  ${has && S.owner ? `<button data-a="weeklysend">${t('weekly_send')}</button>` : `<p class="mut">${t('weekly_empty')}</p>`}`;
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
    const rmap = new Map(((S.reads && S.reads.reads) || []).map((r) => [r.day, r.pages]));
    const val = S.sheetDay === 'yesterday' ? rmap.get(localDay(-1)) || '' : st.today_pages || '';
    return tl(t('sh_pages')) + `<div class="seg sub" style="margin-top:10px"><button data-a="shday" data-v="today" aria-pressed="${S.sheetDay !== 'yesterday'}">${t('today')}</button><button data-a="shday" data-v="yesterday" aria-pressed="${S.sheetDay === 'yesterday'}">${t('yesterday')}</button></div>
    <input id="shp" inputmode="numeric" placeholder="${t('pages_q')}" value="${val}"><div class="mut" style="margin-top:6px">${t('goal_hint', (S.me && S.me.goal_pages) || 20)}</div><button class="big" data-a="shpages">${val ? t('update') : t('log')}</button>`;
  }
  if (k === 'book' || k === 'want') return tl(k === 'want' ? t('add_want') : t('add_book')) + `<input id="bt" maxlength="200" placeholder="${t('book_title')}"><input id="ba" maxlength="200" placeholder="${t('author')}">
    <input type="hidden" id="bst" value="${k === 'want' ? 'want' : 'reading'}">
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

const galleryHtml = (g, cls = '') => g && g.length ? `<div class="gal ${cls}">${g.map((x) => `<figure><img src="${esc(x.img)}" alt="${esc(x.title)}" loading="lazy"><figcaption><b>${esc(x.title)}</b>${x.author ? `<span>${esc(x.author)}</span>` : ''}</figcaption></figure>`).join('')}</div>` : '';
// --- Chellenj reklamasi: ilova ochilganda 5 soniya ---
let splashTimer = null;
function showSplash(c) {
  // Bir qurilmada 3 soatda ko'pi bilan bir marta chiqadi
  const last = +localStorage.getItem('iy_sp') || 0;
  if (!c || $('splash') || Date.now() - last < 3 * 3600e3) return;
  localStorage.setItem('iy_sp', String(Date.now()));
  const el = document.createElement('div'); el.id = 'splash';
  el.innerHTML = `<div class="splash" role="dialog" aria-modal="true" aria-label="${esc(c.title)}"><div class="sp-top"><span class="tag o">${t('sp_badge')}</span><button class="x" data-a="spclose" aria-label="${t('sp_skip')}">✕</button></div>
  ${c.gallery && c.gallery.length ? galleryHtml(c.gallery, 'sp-gal') : '<div class="sp-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><b>🏆</b></div>'}
  <h1>${esc(c.title)}</h1><p class="sp-lead">${t('sp_lead')}</p>
  <div class="sp-facts"><div><b>${c.days}</b><span>${t('sp_days')}</span></div><div><b>${c.pages}+</b><span>${t('sp_pages')}</span></div><div><b>${esc(fmtDay(c.start))}</b><span>${t('sp_start')}</span></div></div>
  ${c.prize ? `<div class="sp-prize">🎁 ${esc(c.prize)}</div>` : ''}
  <button class="big" data-a="spmore" data-id="${c.id}">${t('sp_more')}</button><button class="big g" data-a="spclose">${t('sp_skip')}</button>
  <div class="sp-bar"><i></i></div></div>`;
  document.body.append(el);
  splashTimer = setTimeout(closeSplash, 5000);
}
function closeSplash() { clearTimeout(splashTimer); const el = $('splash'); if (el) el.remove(); }
async function makeProof(c, M, x) {
  try { await document.fonts.load('800 60px Manrope'); } catch { /* davom etamiz */ }
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g2 = cv.getContext('2d');
  const gr = g2.createLinearGradient(0, 0, W * 0.5, H); gr.addColorStop(0, '#1d6b46'); gr.addColorStop(0.55, '#0f4a32'); gr.addColorStop(1, '#06261a');
  g2.fillStyle = gr; g2.fillRect(0, 0, W, H);
  if (logoImg && logoImg.complete && logoImg.naturalWidth) g2.drawImage(logoImg, 80, 70, 100, 100);
  g2.fillStyle = '#fff'; g2.font = '800 38px Manrope, system-ui, sans-serif'; g2.fillText("Ilm yo'lida", 200, 118);
  g2.fillStyle = '#d3e6da'; g2.font = '600 28px Manrope, system-ui, sans-serif'; g2.fillText(c.title, 200, 158);
  const n = dayNo(c, x.day);
  g2.fillStyle = '#d9a93b'; g2.font = '800 30px Manrope, system-ui, sans-serif'; g2.fillText(t('pc_title') + ' · ' + n + '/' + c.days, 80, 250);
  g2.fillStyle = '#fff'; g2.font = '800 64px Manrope, system-ui, sans-serif';
  wrapLines(g2, (S.me && S.me.name) || '', W - 160).slice(0, 1).forEach((l) => g2.fillText(l, 80, 330));
  g2.font = '600 36px Manrope, system-ui, sans-serif'; g2.fillStyle = '#f3ead0';
  let y = 390; wrapLines(g2, '📖 ' + M.book.title + (M.book.author ? ' — ' + M.book.author : ''), W - 160).slice(0, 2).forEach((l) => { g2.fillText(l, 80, y); y += 46; });
  y += 20; g2.fillStyle = 'rgba(255,255,255,.1)'; g2.fillRect(80, y, W - 160, 150);
  g2.fillStyle = '#d9a93b'; g2.font = '800 60px Manrope, system-ui, sans-serif'; g2.fillText(x.from_page + '–' + x.to_page, 110, y + 80);
  g2.fillStyle = '#d3e6da'; g2.font = '600 30px Manrope, system-ui, sans-serif'; g2.fillText(t('pages_n', x.to_page - x.from_page + 1) + ' · ' + fmtDay(x.day), 110, y + 125);
  y += 200;
  const block = (label, text, maxL) => {
    if (!text) return; g2.fillStyle = '#d9a93b'; g2.font = '800 28px Manrope, system-ui, sans-serif'; g2.fillText(label, 80, y); y += 46;
    g2.fillStyle = '#fff'; g2.font = '500 34px Manrope, system-ui, sans-serif';
    const L = wrapLines(g2, text, W - 160); L.slice(0, maxL).forEach((l, i) => { g2.fillText(i === maxL - 1 && L.length > maxL ? l.slice(0, -1) + '…' : l, 80, y); y += 46; }); y += 24;
  };
  block(t('ce_q').toUpperCase(), x.quotes ? '«' + x.quotes + '»' : '', 5);
  block(t('ce_s').toUpperCase(), x.summary, Math.max(3, Math.floor((H - 160 - y) / 46) - 1));
  g2.fillStyle = '#d9a93b'; g2.font = '700 32px Manrope, system-ui, sans-serif'; g2.textAlign = 'right'; g2.fillText('@ilmm_yolida', W - 80, H - 70);
  return cv.toDataURL('image/jpeg', 0.88);
}
async function makeChPoster(c) {
  try { await document.fonts.load('800 64px Manrope'); } catch { /* davom etamiz */ }
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, W * 0.5, H); g.addColorStop(0, '#1d6b46'); g.addColorStop(0.55, '#0f4a32'); g.addColorStop(1, '#06261a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cols = ['#d9a93b', '#c4622d', '#3f74b8', '#8a5aa8', '#5c8b6e'];
  cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(560 + i * 86, 150 + (i % 2) * 40, 70, 380 - (i % 2) * 40); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(560 + i * 86, 200, 70, 8); });
  x.fillStyle = '#d9a93b'; x.fillRect(540, 530, 470, 14);
  if (logoImg && logoImg.complete && logoImg.naturalWidth) x.drawImage(logoImg, 80, 80, 120, 120);
  x.fillStyle = '#d9a93b'; x.font = '800 34px Manrope, system-ui, sans-serif'; x.fillText(t('sp_badge').replace('🏁 ', '').toUpperCase(), 80, 270);
  x.fillStyle = '#fff'; let size = 92, lines;
  do { x.font = `800 ${size}px Manrope, system-ui, sans-serif`; lines = wrapLines(x, c.title, 440); size -= 6; } while (lines.length > 3 && size > 50);
  size += 6; lines.forEach((l, i) => x.fillText(l, 80, 370 + i * size * 1.08));
  x.font = '600 46px Manrope, system-ui, sans-serif'; x.fillStyle = '#fff';
  wrapLines(x, t('sp_lead'), W - 160).slice(0, 3).forEach((l, i) => x.fillText(l, 80, 700 + i * 62));
  const facts = [[String(c.days), t('sp_days')], [c.pages + '+', t('sp_pages')], [fmtDay(c.start), t('sp_start')]];
  facts.forEach(([b, s2], i) => { const fx = 80 + i * 320; x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(fx, 900, 290, 170); x.fillStyle = '#d9a93b'; x.font = '800 60px Manrope, system-ui, sans-serif'; x.fillText(b, fx + 24, 985); x.fillStyle = '#d3e6da'; x.font = '600 30px Manrope, system-ui, sans-serif'; x.fillText(s2, fx + 24, 1035); });
  if (c.prize) { x.fillStyle = '#fff'; x.font = '700 40px Manrope, system-ui, sans-serif'; wrapLines(x, '🎁 ' + c.prize, W - 160).slice(0, 2).forEach((l, i) => x.fillText(l, 80, 1150 + i * 52)); }
  x.fillStyle = '#d9a93b'; x.font = '700 34px Manrope, system-ui, sans-serif'; x.textAlign = 'right'; x.fillText('@ilmm_yolidabot', W - 80, H - 70);
  return cv.toDataURL('image/jpeg', 0.9);
}

// --- Birinchi kirish: 3 ta qisqa ekran ---
function drawIntro() {
  let el = $('intro');
  if (S.intro == null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'intro'; document.body.append(el); }
  const i = S.intro, ic = ['📚', '🔥', '🏁'][i];
  el.innerHTML = `<div class="intro"><img src="/logo.png" alt="" class="ilogo"><div class="iic">${ic}</div><h2>${t('i' + (i + 1) + '_t')}</h2><p>${t('i' + (i + 1) + '_d')}</p>
  <div class="dots">${[0, 1, 2].map((x) => `<i class="${x === i ? 'on' : ''}"></i>`).join('')}</div>
  <button class="big" data-a="inext">${i < 2 ? t('next') : t('start')}</button>${i < 2 ? `<button class="big g" data-a="iskip">${t('skip')}</button>` : ''}</div>`;
}
function endIntro() { S.intro = null; localStorage.setItem('iy_intro', '1'); drawIntro(); if (S.promo) { showSplash(S.promo); S.promo = null; } }

// ---------- Chizish ----------
const TABS = [['home', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  ['mine', 'M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 19.5h5M10.5 22h3'],
  ['books', 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z'],
  ['videos', 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 9l5 3-5 3z'],
  ['ch', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10z']];
const navOf = (tab) => (['set', 'me', 'feed', 'blog'].includes(tab) ? 'home' : tab);
function header() {
  $('hbtn').innerHTML = `<button class="ib" data-a="hsearch" aria-label="${t('search_ph')}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  <button class="ib av-btn" data-a="tab" data-v="me" aria-label="${t('my_profile')}">${S.me ? avatar(S.me) : '👤'}</button>`;
  const cur = navOf(S.tab);
  $('nav').innerHTML = TABS.map(([k, d]) => `<button data-a="tab" data-v="${k}" aria-current="${cur === k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${t('tab_' + k)}</button>`).join('');
}
// Tungi rejim va shrift (qurilmada saqlanadi)
function applyTheme() {
  const pref = S.themePref;
  const th = pref === 'tg' ? (TG && TG.colorScheme === 'dark' ? 'dark' : (TG ? 'light' : (matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))) : pref;
  document.documentElement.dataset.theme = th;
  document.documentElement.dataset.fs = S.fontPref;
  tgTry(() => TG.setHeaderColor(th === 'dark' ? '#0c1a12' : '#ffffff')); tgTry(() => TG.setBackgroundColor && TG.setBackgroundColor(th === 'dark' ? '#0c1a12' : '#ffffff'));
  tgTry(() => TG.setBottomBarColor && TG.setBottomBarColor(th === 'dark' ? '#0c1a12' : '#ffffff'));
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
const canP = (p) => !!(S.owner || (S.admin && (S.perms || []).includes(p)));
async function loadMe() { const j = await api('GET', '/me'); S.me = j.user; S.admin = j.admin; S.owner = !!j.owner; S.perms = j.perms || []; S.stats = j.stats; S.promo = j.promo; if (j.user.lang && !localStorage.getItem('iy_lang')) LANG = j.user.lang; }
async function loadFeed(append) {
  const f = S.feed;
  const before = append && f.items.length ? f.items[f.items.length - 1].id : '';
  const j = await api('GET', `/feed?scope=${f.scope}${before ? '&before=' + before : ''}${f.tag ? '&tag=' + encodeURIComponent(f.tag) : ''}`);
  f.items = append ? f.items.concat(j.notes) : j.notes;
  f.more = j.notes.length === 30; f.loaded = true;
}
async function loadLib() { const [l, r] = await Promise.all([api('GET', '/library'), api('GET', '/reads')]); S.lib = l; S.reads = r; }
async function loadBuddy() { S.buddy = await api('GET', '/buddy'); }
async function loadTags() { S.tags = await api('GET', '/tags'); }
async function loadCh() { S.chs = await api('GET', '/challenges'); }
async function loadUsers() { S.users = await api('GET', '/users?q=' + encodeURIComponent(S.q)); }
async function loadAdmin() { if (S.owner) S.adminInfo = await api('GET', '/admin/status'); }
async function refreshStats() { const j = await api('GET', '/me'); S.me = j.user; S.stats = j.stats; }
async function loadRank() { const p = (S.rank && S.rank.p) || 'w'; const j = await api('GET', '/rank?p=' + p); S.rank = { p, data: j }; }
async function loadHome() {
  const [, pop, hf] = await Promise.all([Promise.all([refreshStats(), loadLib(), loadBuddy(), loadCh()]), api('GET', '/popular'), api('GET', '/feed?scope=all')]);
  S.popular = pop; S.homeFeed = hf.notes.slice(0, 3);
}
async function loadChOpen() {
  if (!S.chOpen) return;
  const [j] = await Promise.all([api('GET', '/challenges/' + S.chOpen.id), S.lib ? null : loadLib()]);
  if (!S.chOpen) return;
  S.chOpen.data = j;
  S.chOpen.acc = (j.challenge.gated || j.challenge.prize_gated) && j.challenge.joined ? await api('GET', `/challenges/${S.chOpen.id}/access${S.payStep === 'card' ? '?step=pay' : ''}`) : null;
}
async function enterTab(tab) {
  S.tab = tab; S.open = null; S.prof = null; S.tagPage = null; S.bookPage = null; S.myBook = null; S.cards = false; S.chOpen = null; S.chEdit = false; S.chRes = null;
  draw(); scrollTo(0, 0);
  try {
    if (tab === 'home') await loadHome();
    else if (tab === 'feed') await Promise.all([loadFeed(), loadTags()]);
    else if (tab === 'mine' || tab === 'books' || tab === 'videos') await Promise.all([loadLib(), loadBuddy(), loadTags()]);
    else if (tab === 'blog') await Promise.all([loadLib(), refreshStats()]);
    else if (tab === 'ch') await Promise.all([loadCh(), loadRank()]);
    else if (tab === 'me') await Promise.all([loadUsers(), loadAdmin(), refreshStats(), loadBuddy(), api('GET', '/stats').then((j) => { S.statsData = j; })]);
    else if (tab === 'set') await refreshStats();
  } catch (e) { showErr(e); }
  if (S.tab === tab) draw();
}
// Yozuv bir nechta ro'yxatda bo'lishi mumkin: hammasida yangilaymiz
function eachNote(id, fn) {
  const lists = [S.feed.items, S.lib && S.lib.notes, S.prof && S.prof.notes, S.tagPage && S.tagPage.data && S.tagPage.data.mine, S.tagPage && S.tagPage.data && S.tagPage.data.others];
  lists.forEach((l) => l && l.forEach((n) => { if (n.id === id) fn(n); }));
}

// ---------- Rasm bilan ishlash ----------
function resizeReceipt(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s2 = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s2); c.height = Math.round(im.height * s2);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.8));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image')); };
    im.src = u;
  });
}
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
const POSTER_TPL = {
  sky: { bg: ['#e8f2fb', '#d3e6f6', '#b9d6ef'], fg: '#0f2a40', sub: 'rgba(15,42,64,.75)', ac: '#1f5f99' },
  rose: { bg: ['#fbecef', '#f6d8de', '#efc2cc'], fg: '#3a1420', sub: 'rgba(58,20,32,.75)', ac: '#a3354f' },
  '': { bg: ['#1d6b46', '#0f4a32', '#06261a'], fg: '#fff', sub: 'rgba(255,255,255,.88)', ac: '#d9a93b' },
  gold: { bg: ['#fbf3df', '#f4e6c2', '#ead39a'], fg: '#14231a', sub: 'rgba(20,35,26,.78)', ac: '#9a6b12' },
  light: { bg: ['#ffffff', '#f7f8f5', '#eef1ec'], fg: '#14231a', sub: 'rgba(20,35,26,.72)', ac: '#0f4a32' },
  dark: { bg: ['#1b1f1d', '#111412', '#070807'], fg: '#f3efe2', sub: 'rgba(243,239,226,.8)', ac: '#d9a93b' },
};
async function makePoster(n) {
  const fam = FONT_CSS[n.font || ''] || FONT_CSS[''], P = POSTER_TPL[n.tpl || ''] || POSTER_TPL[''];
  const wt = n.font === 'hand' ? 700 : 600;
  try { await Promise.all([document.fonts.load('600 48px Manrope'), document.fonts.load(`${wt} 48px ${fam}`)]); } catch { /* shrift yuklanmasa ham davom etamiz */ }
  const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W * 0.6, W);
  g.addColorStop(0, P.bg[0]); g.addColorStop(0.5, P.bg[1]); g.addColorStop(1, P.bg[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, W);
  x.strokeStyle = P.ac; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, W - 72);
  x.globalAlpha = 0.45; x.lineWidth = 2; x.strokeRect(52, 52, W - 104, W - 104); x.globalAlpha = 1;
  if (logoImg && logoImg.complete && logoImg.naturalWidth) x.drawImage(logoImg, 90, W - 210, 120, 120);
  x.font = '800 30px Manrope, system-ui, sans-serif'; x.fillStyle = P.ac; x.fillText(kindName(n.kind).toUpperCase(), 90, 120);
  const body = n.kind === 'q' ? '«' + n.text + '»' : n.text;
  const scale = n.font === 'hand' ? 1.25 : 1;
  let size = Math.round(56 * scale), lines;
  x.fillStyle = P.fg;
  do { x.font = `${wt} ${size}px ${fam}`; lines = body.split('\n').flatMap((ln) => (ln.trim() ? wrapLines(x, ln, W - 180) : [''])); size -= 4; } while (lines.length * size * 1.35 > 560 && size > 24);
  size += 4;
  const lh = size * 1.35, top = Math.max(150, (700 - lines.length * lh) / 2 + 40);
  lines.forEach((l, i) => x.fillText(l, 90, top + i * lh + size));
  let y = top + lines.length * lh + 50;
  if (n.author) { x.font = `italic 600 36px ${n.font === 'hand' ? FONT_CSS[''] : fam}`; x.fillStyle = P.ac; x.fillText('— ' + n.author, 90, y); y += 52; }
  x.font = '400 32px Manrope, system-ui, sans-serif'; x.fillStyle = P.sub;
  const src = n.book ? n.book.title + (n.book.author ? ' — ' + n.book.author : '') : n.video ? '🎧 ' + n.video.title + ' · ' + fmtTs(n.ts) : '';
  if (src) wrapLines(x, src, W - 180).slice(0, 2).forEach((l, i) => x.fillText(l, 90, Math.min(y + i * 42, W - 260 + i * 42)));
  x.textAlign = 'right';
  if (n.video) { x.font = '500 26px Manrope, system-ui, sans-serif'; x.fillStyle = P.sub; x.fillText(ytLink(n).replace('https://', ''), W - 90, W - 180); }
  x.font = '600 34px Manrope, system-ui, sans-serif'; x.fillStyle = P.ac; x.fillText('@ilmm_yolida', W - 90, W - 130);
  return c.toDataURL('image/jpeg', 0.9);
}
async function showPoster(n) {
  const img = await makePoster(n);
  imageModal(t('poster_title'), img, noteShareText(n));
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
  $('nav').innerHTML = '';
  $('m').innerHTML = `<div class="card center"><h3>${t('not_member_t')}</h3><p class="mut">${t('not_member_d')}</p>
  <div class="row" style="justify-content:center"><button data-a="gochan">${t('go_channel')}</button><button class="g" data-a="recheck">${t('check')}</button></div></div>`;
}

// Chellenj formasi qiymatlari
function chBody(id) {
  const g = (k) => ($('c' + k + id) ? $('c' + k + id).value.trim() : '');
  const title = g('T'), days = parseInt(g('D'), 10), pages = parseInt(g('P'), 10);
  if (!title || !(days > 0) || !(pages > 0)) { toast(t('ch_fields')); return null; }
  const ck = (k) => !!($('c' + k + id) && $('c' + k + id).checked);
  return { title, book: g('B'), days, pages, start: g('S') || localDay(), prize: g('Z'), winners: parseInt(g('W'), 10) || 3, descr: g('R'), promo: ck('O'), hidden: ck('H'), ...($('cG' + id) ? { group_url: g('G'), gated: ck('X'), pay_amount: parseInt(g('A'), 10) || 0 } : {}), ...(g('C') ? { pay_card: g('C') } : {}), ...(g('K') ? { pay_holder: g('K') } : {}) };
}

// ---------- Harakatlar ----------
const A = {
  tab: (d) => enterTab(d.v),
  lang: async (d) => { LANG = d.v; localStorage.setItem('iy_lang', LANG); document.documentElement.lang = LANG; sheetKey = null; draw(); drawIntro(); if ($('fab')) $('fab').setAttribute('aria-label', t('plus')); api('PATCH', '/me', { lang: LANG }).catch(() => {}); },
  scope: async (d) => { S.feed.scope = d.v; S.feed.loaded = false; draw(); await loadFeed(); draw(); },
  ftag: async (d) => { S.feed.tag = d.v; S.feed.loaded = false; draw(); await loadFeed(); draw(); },
  theme: (d) => { S.themePref = d.v; localStorage.setItem('iy_theme', d.v); applyTheme(); draw(); },
  font: (d) => { S.fontPref = d.v; localStorage.setItem('iy_font', d.v); applyTheme(); draw(); },
  hsearch: () => { S.tab = 'mine'; S.myBook = null; S.cards = false; S.tagPage = null; S.bookPage = null; S.prof = null; draw(); if (!S.lib) loadLib().then(() => { draw(); const q = $('nq'); if (q) q.focus(); }); const q = $('nq'); if (q) q.focus(); },
  shelf: (d) => { S.shelf = d.v; draw(); },
  shelfgo: (d) => { S.shelf = d.v; S.seg = 'books'; enterTab('books'); },
  mybook: async (d) => { S.tab = 'books'; S.seg = 'books'; S.nq = ''; S.myBook = +d.id; S.cards = false; S.bookPage = null; S.tagPage = null; S.prof = null; if (!S.lib) await loadLib(); draw(); scrollTo(0, 0); },
  mybookback: () => { S.myBook = null; S.open = null; draw(); },
  notefor: async (d) => { S.tab = 'books'; S.seg = 'books'; S.nq = ''; S.myBook = +d.key.slice(1); S.open = d.key; S.form = { ts: 0 }; if (!S.lib) await loadLib(); draw(); const f = $('fx'); if (f) { tgTry(() => f.scrollIntoView({ block: 'center' })); f.focus(); } },
  cards: () => { S.cards = true; S.cardQ = null; S.flipped = false; draw(); scrollTo(0, 0); },
  cardsback: () => { S.cards = false; S.cardQ = null; draw(); },
  cardsall: () => { S.cardQ = cardPool().map((n) => n.id); S.flipped = false; draw(); },
  flip: () => { S.flipped = !S.flipped; const f = $('flip'); if (f) f.classList.toggle('on', S.flipped); },
  cardnext: (d) => {
    const id = S.cardQ.shift(), st = cardStore(), cur = st[id] || { lv: 0, due: 0 };
    if (d.v === '1') { const lv = Math.min(5, cur.lv + 1); st[id] = { lv, due: Date.now() + [1, 3, 7, 14, 30, 60][lv] * 864e5 }; }
    else { st[id] = { lv: 0, due: 0 }; S.cardQ.push(id); }
    try { localStorage.setItem('iy_cards', JSON.stringify(st)); } catch { /* to'lgan */ }
    S.flipped = false; haptic(); draw();
  },
  rankp: async (d) => { S.rank = { p: d.v, data: null }; draw(); await loadRank(); draw(); },
  chopen: async (d) => { S.acPath = ''; S.tab = 'ch'; S.chOpen = { id: +d.id, data: null }; S.chEdit = false; S.chRes = null; S.prof = null; S.tagPage = null; S.bookPage = null; draw(); scrollTo(0, 0); await loadChOpen(); draw(); },
  chback: () => { S.acPath = ''; S.payStep = ''; S.rcpt = null; S.chOpen = null; S.chEdit = false; S.chRes = null; S.chJoin = false; S.queue = null; S.adm = null; draw(); loadCh().then(draw).catch(() => {}); },
  cform: () => { S.chForm = true; draw(); const f = $('cT'); if (f) f.focus(); },
  cformx: () => { S.chForm = false; draw(); },
  cedit: () => { S.chEdit = true; draw(); },
  ceditx: () => { S.chEdit = false; draw(); },
  csave: async (d, b) => {
    const id = d.id, body = chBody(id); if (!body) return;
    b.disabled = true; await api('PATCH', '/challenges/' + id, body); toast('✓'); S.chEdit = false; await loadChOpen(); draw();
  },
  cres: async (d, b) => { b.disabled = true; const j = await api('GET', `/challenges/${d.id}/results`); S.chRes = { id: +d.id, ...j }; draw(); },
  cressend: async (d) => {
    if (!(await confirmBox(t('confirm_results')))) return;
    try { await api('POST', `/challenges/${d.id}/results`); toast(t('announced')); S.chRes.announced = true; draw(); } catch (e) { showErr(e); }
  },
  spclose: () => closeSplash(),
  spmore: (d) => { closeSplash(); A.chopen(d); },
  cpub: async (d) => {
    if (!(await confirmBox(t('confirm_publish')))) return;
    await api('PATCH', '/challenges/' + d.id, { hidden: false }); toast('✓'); await loadChOpen(); draw();
  },
  cposter: async (_, b) => {
    const c = S.chOpen && S.chOpen.data && S.chOpen.data.challenge; if (!c) return;
    b.disabled = true;
    try { const img = await makeChPoster(c); imageModal(c.title, img, `🏁 ${c.title}\n${t('sp_lead')}\n${c.days} ${t('sp_days')} · ${c.pages}+ ${t('sp_pages')} · ${fmtDay(c.start)}${c.prize ? '\n🎁 ' + c.prize : ''}\n\nhttps://t.me/ilmm_yolidabot?start=app`); }
    finally { b.disabled = false; }
  },
  poload: async (_, b) => { b.disabled = true; S.posts = await api('GET', '/admin/posts'); draw(); },
  posave: async (d, b) => { b.disabled = true; await api('POST', '/admin/posts', { day: d.v, action: 'save', text: $('po-' + d.v).value.trim() }); toast('✓'); S.posts = await api('GET', '/admin/posts'); draw(); },
  poprev: async (d, b) => {
    b.disabled = true; const ta = $('po-' + d.v);
    await api('POST', '/admin/posts', { day: d.v, action: 'save', text: ta.value.trim() });
    await api('POST', '/admin/posts', { day: d.v, action: 'preview' }); toast(t('po_sent')); S.posts = await api('GET', '/admin/posts'); draw();
  },
  swbook: () => { S.chSwitch = !S.chSwitch; draw(); },
  tipsload: async (_, b) => { b.disabled = true; S.tips = await api('GET', '/admin/tips'); draw(); },
  tipadd: () => {
    const d = $('tipnew').value; if (!d || !S.tips) return;
    if (!S.tips.tips.some((x) => x.day === d)) S.tips.tips.push({ day: d, text: '', approved: false });
    S.tips.tips.sort((a, b) => (a.day < b.day ? -1 : 1)); draw(); const f = $('tip-' + d); if (f) f.focus();
  },
  tipsave: async (d, b) => {
    const text = $('tip-' + d.v).value.trim(), approved = $('tipa-' + d.v).checked;
    b.disabled = true; await api('POST', '/admin/tips', { day: d.v, text, approved }); toast('✓');
    S.tips = await api('GET', '/admin/tips'); draw();
  },
  setsave: async () => {
    const goal = parseInt($('sgoal').value, 10);
    const body = { remind_on: $('ron').checked, remind_at: $('rat').value || '21:00', recall_on: $('rrc').checked, tz_min: -new Date().getTimezoneOffset() };
    if (goal >= 1 && goal <= 500) body.goal_pages = goal;
    await api('PATCH', '/me', body); Object.assign(S.me, body); toast(t('settings_saved'));
  },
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
    const j = await api('POST', `/notes/${d.id}/heart`, { kind: d.v || 'heart' }); haptic();
    eachNote(+d.id, (n) => { n.hearts = j.hearts; n.my_heart = j.mine; n.reacts = j.reacts || n.reacts; n.my_react = j.my_react ?? ''; }); draw();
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
    const status = ($('bst') && $('bst').value) || 'reading';
    await api('POST', '/books', { title, author: $('ba').value.trim(), cover, total_pages: total, status });
    closeSheet(); S.tab = 'books'; S.seg = 'books'; S.shelf = status; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null; S.myBook = null; S.cards = false;
    await Promise.all([loadLib(), refreshStats()]); draw(); scrollTo(0, 0);
  },
  bstatus: async (d) => { await api('PATCH', `/books/${d.id}`, { status: d.v }); if (d.v === 'done') toast(t('prog_done')); await loadLib(); await refreshStats(); S.shelf = d.v; draw(); },
  bdel: async (d) => {
    if (!(await confirmBox(t('confirm_del_book')))) return;
    await api('DELETE', `/books/${d.id}`); await loadLib(); await refreshStats(); draw();
  },
  fopen: (d) => { S.open = d.key; S.form = { ts: 0 }; draw(); const f = $('fx'); if (f) f.focus(); },
  fclose: () => { S.open = null; draw(); },
  nsave: async (d, b) => {
    const text = $('fx').value.trim(); if (!text) return toast(t('need_text'));
    b.disabled = true;
    const key = d.key, body = { kind: $('fk').value, text, public: $('fpub').checked, tags: ($('ftg') && $('ftg').value) || '', author: ($('fau') && $('fau').value.trim()) || '', font: (S.form && S.form.font) || '', tpl: (S.form && S.form.tpl) || '' };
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
      if (j.existed) toast(t('v_have'));
      closeSheet(); S.temp = null; S.tab = 'videos'; S.seg = 'video'; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null;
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
  nfont: (d) => { S.form = S.form || {}; S.form.font = d.v; const fx = $('fx'); if (fx) fx.className = d.v ? 'f-' + d.v : ''; document.querySelectorAll('#ffont [data-a=nfont]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === d.v))); },
  ntpl: (d) => { S.form = S.form || {}; S.form.tpl = d.v; document.querySelectorAll('#ftpl [data-a=ntpl]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === d.v))); },
  nstart: (d) => {
    const k = ($('fk') || {}).value || 'q', tx = (T.starters[k] || [])[+d.v]; const fx = $('fx'); if (!tx || !fx) return;
    const v = tl(tx); fx.value = fx.value.trim() ? fx.value.replace(/\s*$/, '\n') + v : v; fx.focus(); const at = k === 'q' ? 1 : fx.value.indexOf(':') + 2; tgTry(() => fx.setSelectionRange(at, at));
  },
  nshare: (d) => { let n = null; eachNote(+d.id, (x) => { n = n || x; }); if (!n) return; const link = ytLink(n) || CHANNEL_URL; const text = noteShareText(n).replace('▶ ' + link + '\n', ''); openTg('https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text)); },
  lkind: (d) => { S.lkind = d.v; draw(); },
  lq: (d) => { S.nq = d.v; draw(); lsearchRun(); const el = $('nq'); if (el) el.focus(); },
  vpick: (d) => { S.temp = null; S.vid = +d.id; S.open = null; draw(); scrollTo(0, 0); },
  vnote: () => {
    const v = currentVideo(); if (!v || !v.id) return;
    tgTry(() => player.pauseVideo());
    S.open = 'v' + v.id; S.form = { ts: nowTs(), font: (S.form && S.form.font) || '', tpl: (S.form && S.form.tpl) || '' }; draw(); const f = $('fx'); if (f) f.focus();
  },
  play: async (d) => {
    const ts = +d.ts || 0;
    if (isVideo() && playerFor === d.yt) return seek(ts);
    if (!S.lib) await loadLib();
    const mineV = S.lib.videos.find((v) => v.yt_id === d.yt && (!d.vid || v.id === +d.vid));
    S.tab = 'videos'; S.seg = 'video'; S.nq = ''; S.open = null; S.prof = null; S.tagPage = null; S.bookPage = null;
    if (mineV) { S.temp = null; S.vid = mineV.id; } else S.temp = { id: null, yt: d.yt, title: d.title || 'YouTube', start: ts };
    draw(); scrollTo(0, 0);
    if (mineV) { const wait = () => (player && player.seekTo ? seek(ts) : setTimeout(wait, 400)); setTimeout(wait, 600); }
  },
  ext: (d) => openExt(d.url),
  cadd: async (_, b) => {
    const body = chBody(''); if (!body) return;
    b.disabled = true;
    const j = await api('POST', '/challenges', body);
    toast(t('ch_created')); S.chForm = false; await loadCh(); draw();
    if (j.id && (await confirmBox(t('confirm_announce')))) { try { await api('POST', `/challenges/${j.id}/announce`); toast(t('announced')); } catch (e) { showErr(e); } }
  },
  cjoin: async (d) => {
    if (!S.chOpen || S.chOpen.id !== +d.id) await A.chopen(d);
    S.chJoin = true; if (!S.lib) await loadLib(); draw(); const f = $('cjoin'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  cjmode: (d) => { S.chJoinMode = d.v; draw(); },
  acpath: (d) => { S.acPath = d.v || ''; S.payStep = ''; draw(); const f = $('jpath'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  cjgo: async (d, b) => {
    const body = {}, tp = parseInt(($('cjp') || {}).value, 10);
    if ($('cjb')) body.book_id = +$('cjb').value; else { body.title = ($('cjt').value || '').trim(); body.author = ($('cja').value || '').trim(); if (!body.title) return toast(t('cj_need')); }
    if (tp > 0) body.total_pages = tp;
    const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param; if (sp) body.ref = sp;
    b.disabled = true;
    try { await api('POST', `/challenges/${d.id}/join`, body); } catch (e) { b.disabled = false; if (e.code === 'ended') return toast(t('ch_over')); if (e.code === 'join_closed') return toast(t('jc_closed')); throw e; }
    S.chSwitch = false;
    if ($('cons2') && $('cons2').checked !== !!S.me.consent) { await api('PATCH', '/me', { consent: $('cons2').checked }); S.me.consent = $('cons2').checked; }
    S.chJoin = false; haptic(); await Promise.all([loadCh(), loadLib()]); if (S.chOpen) await loadChOpen(); draw();
    const P0 = S.chOpen, c0 = P0 && P0.data && P0.data.challenge;
    toast(c0 && c0.gated && !(P0.acc && P0.acc.granted) ? t('js1_ok') : t('ch_joined_ok'));
    const jp = $('jpath'); if (jp) jp.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  ceday: (d) => { S.ceDay = d.v; draw(); },
  opengroup: (d) => openTg(d.v),
  pcshare: async (d, b) => {
    const D = S.chOpen && S.chOpen.data, x = D && D.mine && D.mine.entries.find((e) => e.day === d.day);
    if (!x) return toast(t('pc_need'));
    b.disabled = true;
    try {
      const img = await makeProof(D.challenge, D.mine, x);
      const cap = `${dayNo(D.challenge, x.day)}/${D.challenge.days}-kun · ${x.from_page}–${x.to_page}-betlar`;
      if (TG && TG.shareMessage && TG.isVersionAtLeast && TG.isVersionAtLeast('8.0')) {
        let j = null;
        try { j = await api('POST', `/challenges/${d.id}/card`, { day: d.day, image: img, caption: cap }); } catch (e) { j = null; }
        if (j && j.prepared_id) {
          TG.shareMessage(j.prepared_id, async (sent) => { if (sent) { await api('POST', `/challenges/${d.id}/shared`, { day: d.day }); toast(t('pc_done')); await loadChOpen(); draw(); } });
          return;
        }
      }
      await api('POST', `/challenges/${d.id}/card`, { day: d.day, image: img, caption: cap, via: 'dm' });
      toast(t('pc_dm')); await loadChOpen(); draw();
    } catch (er) { if (er.code === 'start_bot') { toast(t('start_bot')); openTg(BOT_URL); } else if (er.code === 'stopped') toast(t('pc_stopped')); else showErr(er); } finally { if (b.isConnected) b.disabled = false; }
  },
  admload: async (d, b) => { b.disabled = true; S.adm = { ch: +d.id, data: await api('GET', `/challenges/${d.id}/admin`) }; draw(); },
  exopen: (d) => { S.exOpen = S.exOpen === +d.id ? null : +d.id; draw(); },
  exsend: async (d, b) => {
    const reason = $('exR').value.trim(); if (reason.length < 3) return toast(t('ex_ph'));
    b.disabled = true; await api('POST', `/challenges/${d.id}/excuse`, { day: $('exD').value, reason }); S.exOpen = null; toast(t('ex_sent')); await loadChOpen(); draw();
  },
  exdec: async (d, b) => { b.disabled = true; await api('POST', '/admin/excuses/' + d.id, { action: d.v }); S.adm.data = await api('GET', `/challenges/${S.adm.ch}/admin`); await loadChOpen(); draw(); },
  gstoggle: async (d, b) => {
    if (d.v === '1' && !(await confirmBox(t('gst_confirm')))) return;
    b.disabled = true; await api('PATCH', `/challenges/${d.id}/stats`, { on: d.v === '1' }); S.adm.data = await api('GET', `/challenges/${d.id}/admin`); draw();
  },
  invlink: async (d, b) => { b.disabled = true; try { await api('POST', `/challenges/${d.id}/invite-link`); } catch (e) { b.disabled = false; if (e.code === 'invite_link') return toast(t('ac_link_fail')); throw e; } await loadChOpen(); draw(); },
  acshare: (d) => openTg('https://t.me/share/url?url=' + encodeURIComponent(d.v) + '&text=' + encodeURIComponent(t('ac_share_t'))),
  copycard: () => navigator.clipboard.writeText(($('paycard') || {}).textContent || '').then(() => toast(t('copied')), () => toast(t('copy_fail'))),
  paystep: async (d) => { S.payStep = d.v || ''; await loadChOpen(); draw(); },
  paysend: async (d, b) => {
    const body = { method: d.v };
    if (d.v === 'card') { const f = $('payR') && $('payR').files[0]; if (!f) return toast(t('ac_receipt')); body.receipt = await resizeReceipt(f); }
    else if (!(await confirmBox(t('ac_cash') + '?'))) return;
    b.disabled = true; await api('POST', `/challenges/${d.id}/pay`, body); S.payStep = ''; toast(d.v === 'cash' ? t('ac_cash_ok') : '✓'); await loadChOpen(); draw();
  },
  rcpt: async (d, b) => { b.disabled = true; const j = await api('GET', '/admin/payments/' + d.id); S.rcpt = { id: +d.id, img: j.receipt }; draw(); },
  pdec: async (d, b) => { b.disabled = true; await api('POST', '/admin/payments/' + d.id, { action: d.v }); S.adm.data = await api('GET', `/challenges/${S.adm.ch}/admin`); draw(); },
  grant: async (d, b) => { const off = d.v === 'no'; if (!(await confirmBox((off ? t('ad_no') : t('ad_ok')) + '?'))) return; b.disabled = true; await api('POST', `/challenges/${S.adm.ch}/grant`, { user_id: +d.id, on: !off }); S.adm.data = await api('GET', `/challenges/${S.adm.ch}/admin`); draw(); },
  acdone: async (d, b) => { b.disabled = true; try { await api('POST', `/challenges/${d.id}/done`, { path: d.v }); toast(t('ac_sent')); } catch (e) { showErr(e); } await loadChOpen(); draw(); },
  admopen: (d) => { S.admOpen = S.admOpen === +d.id ? null : +d.id; draw(); },
  cesave: async (d, b) => {
    const from = parseInt($('ceF').value, 10), to = parseInt($('ceT').value, 10);
    if (!(from >= 0) || !(to >= from)) return toast(t('ce_bad'));
    b.disabled = true;
    if ($('cons2') && $('cons2').checked) { await api('PATCH', '/me', { consent: true }); S.me.consent = true; }
    const j = await api('POST', `/challenges/${d.id}/entry`, { day: d.day, from_page: from, to_page: to, quotes: $('ceQ').value.trim(), summary: $('ceS').value.trim() });
    S.stats = j.stats; toast(j.goal_ok ? t('ce_saved', j.pages) : t('ce_low', S.chOpen.data.challenge.pages)); haptic();
    await loadChOpen(); draw();
  },
  aaload: async (d, b) => { b.disabled = true; S.admins = await api('GET', '/admin/admins'); draw(); },
  aafind: async (d, b) => { S.aaQ = ($('aaq') || {}).value || ''; if (!S.aaQ.trim()) return; b.disabled = true; S.aaFound = (await api('GET', '/users?q=' + encodeURIComponent(S.aaQ.trim().replace(/^@/, '')))).users.slice(0, 10); draw(); },
  aaadd: async (d, b) => { b.disabled = true; await api('POST', '/admin/admins', { user_id: +d.id }); S.admins = await api('GET', '/admin/admins'); S.aaFound = null; S.aaQ = ''; draw(); toast(t('aa_saved')); },
  aasave: async (d, b) => { const perms = [...document.querySelectorAll(`[data-aap="${d.id}"]`)].filter((x) => x.checked).map((x) => x.value); b.disabled = true; await api('POST', '/admin/admins', { user_id: +d.id, perms }); S.admins = await api('GET', '/admin/admins'); draw(); toast(t('aa_saved')); },
  aarm: async (d, b) => { if (!(await confirmBox(t('aa_rm_q')))) return; b.disabled = true; await api('DELETE', '/admin/admins/' + d.id); S.admins = await api('GET', '/admin/admins'); draw(); },
  eqload: async (d, b) => { b.disabled = true; S.queue = { ch: +d.id, data: await api('GET', '/admin/entries?ch=' + d.id) }; draw(); },
  eqvar: (d) => { S.eqVar = S.eqVar || {}; S.eqVar[d.id] = d.v; draw(); },
  eqsend: async (d, b) => {
    const ta = $('eqt-' + d.id), body = { action: 'send', variant: d.v };
    if (ta && ta.value.trim() !== ta.dataset.orig.trim()) body.text = ta.value;
    if (!(await confirmBox(t('eq_send') + '?'))) return;
    b.disabled = true;
    try { await api('POST', '/admin/entries/' + d.id, body); } catch (e) { b.disabled = false; if (e.code === 'no_consent') return toast(t('eq_nocons')); throw e; }
    toast(t('eq_sent')); S.queue.data = await api('GET', '/admin/entries?ch=' + S.queue.ch); draw();
  },
  eqskip: async (d, b) => { b.disabled = true; await api('POST', '/admin/entries/' + d.id, { action: 'skip' }); S.queue.data = await api('GET', '/admin/entries?ch=' + S.queue.ch); draw(); },
  cleave: async (d) => { if (!(await confirmBox(t('confirm_leave')))) return; await api('POST', `/challenges/${d.id}/join`, { leave: true }); await loadCh(); if (S.chOpen) await loadChOpen(); draw(); },
  cdel: async (d) => { if (!(await confirmBox(t('confirm_del')))) return; await api('DELETE', `/challenges/${d.id}`); S.chOpen = null; await loadCh(); draw(); },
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
  shday: (d) => { S.sheetDay = d.v; sheetKey = null; drawSheet(); },
  sheet: (d) => {
    if (d.v === 'pages') S.sheetDay = 'today';
    S.sheet = d.v; sheetKey = null; drawSheet();
    if (d.v === 'pages' && !S.reads) api('GET', '/reads').then((r) => { S.reads = r; }).catch(() => {});
    if (d.v === 'note' && !S.lib) loadLib().then(() => { if (S.sheet === 'note') { sheetKey = null; drawSheet(); } }).catch(showErr);
  },
  shclose: () => closeSheet(),
  shpages: async (_, b) => {
    const p = parseInt($('shp').value, 10);
    if (!(p >= 0)) return toast(t('need_pages'));
    b.disabled = true;
    const day = S.sheetDay === 'yesterday' ? localDay(-1) : localDay();
    const j = await api('POST', '/reads', { day, pages: p });
    S.stats = j.stats; if (S.reads) S.reads = await api('GET', '/reads');
    closeSheet(); if (p > 0) toast(t('read_ok', j.stats.streak)); haptic();
    if (S.chs) await loadCh(); if (S.chOpen) await loadChOpen(); if (S.rank) await loadRank().catch(() => {});
    draw();
  },
  shpick: (d) => {
    const key = d.key; closeSheet();
    S.tab = 'mine'; S.nq = ''; S.prof = null; S.tagPage = null; S.bookPage = null;
    if (key[0] === 'b') { S.tab = 'books'; S.seg = 'books'; S.myBook = +key.slice(1); S.cards = false; S.open = key; S.form = { ts: 0 }; draw(); }
    else { S.tab = 'videos'; S.seg = 'video'; S.temp = null; S.vid = +key.slice(1); S.open = null; draw(); }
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
  bookmine: async (d) => { S.bookPage = null; S.tab = 'books'; S.seg = 'books'; S.nq = ''; S.prof = null; S.tagPage = null; S.myBook = +d.id; if (!S.lib) await loadLib(); draw(); scrollTo(0, 0); },
  metoo: async (d, b) => {
    const D = S.bookPage && S.bookPage.data; if (!D) return;
    b.disabled = true;
    const j = await api('POST', '/books', { title: D.book.title, author: D.book.author, cover: D.book.cover || '', status: d.v === 'want' ? 'want' : 'reading' });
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
    else if (el.id === 'cons2' && $('centry')) { await api('PATCH', '/me', { consent: el.checked }); S.me.consent = el.checked; }
    else if (el.id === 'fk') { S.form = S.form || {}; S.form.kind = el.value; const st = $('fst'); if (st) st.innerHTML = `<span class="mut">${t('nf_start')}:</span>` + T.starters[el.value].map((x, i) => `<button class="chip" data-a="nstart" data-v="${i}">${esc(tl(x).split('\n')[0].slice(0, 22))}…</button>`).join(''); }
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
      lsearchRun();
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
    tgTry(() => TG.onEvent('themeChanged', () => { if (S.themePref === 'tg') applyTheme(); }));
  }
  applyTheme();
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
  await enterTab(location.hash === '#posts' && S.admin ? 'me' : 'home');
  if (location.hash === '#posts' && S.admin) { S.posts = await api('GET', '/admin/posts'); draw(); const el = $('posts'); if (el) el.scrollIntoView(); }
  if (S.intro == null && S.promo) { showSplash(S.promo); S.promo = null; }
}
boot();
})();
