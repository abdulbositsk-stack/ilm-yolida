# Ilm yo'lida — Telegram mini app

Mini app for the Telegram channel @ilmm_yolida: reading streaks, books with covers, quotes/summaries/notes with topic tags,
voice summaries (stored in Telegram by file_id), a YouTube video room with timestamped notes, follows, comments,
book-heart reactions, reading buddies, daily bot reminders with spaced recall, admin reading challenges, badges,
a yearly story-sized report, and admin "send to channel" for consenting members. UI in Uzbek (Latin) and English.

- `public/` — static front end (Cloudflare Pages output directory)
- `functions/api/[[path]].js` + `src/` — API and bot webhook (Cloudflare Pages Functions)
- `schema.sql` — D1 tables
- `cron-worker/worker.js` — tiny Worker with a `*/5 * * * *` cron that calls `/api/cron` (daily reminders + spaced recall)

Environment (Cloudflare Pages → Settings): D1 binding `DB`, secret `BOT_TOKEN`, text `ADMIN_ID`,
secret `CRON_SECRET`, optional `CHANNEL` (default `@ilmm_yolida`) and `BOT_USERNAME` (default `ilmm_yolidabot`).

Setup steps (Uzbek): see `SETUP.md`.
