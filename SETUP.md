# Ilm yo'lida mini ilovasini ishga tushirish

Hammasi bepul: Cloudflare Pages (sayt va server), Cloudflare D1 (baza), kunlik eslatmalar uchun kichik Cloudflare Worker va mavjud @ilmm_yolidabot boti.
Ovozli xulosalar Telegram'ning o'zida saqlanadi, shuning uchun alohida fayl ombori (va karta) kerak emas.
Taxminan 30–40 daqiqa vaqt oladi. Kompyuterda qulayroq, lekin telefonda ham bo'ladi.

Muhim: bot tokenini hech kimga yubormang, menga ham. U faqat Cloudflare'ning "Secret" maydoniga kiritiladi.

---

## 1-qadam. GitHub repozitoriy

Kod sizning `abdulbositsk-stack/ilm-yolida` repozitoriyingizga, alohida **`telegram-mini-app`** tarmog'iga (branch) joylangan.
U yerdagi `main` tarmog'idagi avvalgi loyihangizga tegilmagan. Bu qadamda sizdan hech narsa talab qilinmaydi.

## 2-qadam. Cloudflare akkaunt

1. dash.cloudflare.com ga kiring va bepul akkaunt oching (karta kerak emas).

## 3-qadam. Baza (D1) yaratish

1. Chap menyuda **Storage & Databases** → **D1 SQL Database** → **Create**.
2. Nomi: `ilm-yolida-db` → **Create**.
3. Bazani oching → **Console** bo'limi.
4. Repozitoriydagi `schema.sql` faylining butun matnini nusxalab, konsolga qo'ying va **Execute** ni bosing.
   Jadval nomlari (users, books, notes …) chiqsa, hammasi joyida.

## 4-qadam. Saytni Cloudflare Pages'ga ulash

1. Chap menyuda **Workers & Pages** → **Create**.
2. **Pages** yorlig'ini tanlang (ba'zan pastda "Looking to deploy Pages? Get started" havolasi bo'ladi) → **Connect to Git**.
3. GitHub akkauntingizni ulang va `ilm-yolida` repozitoriyini tanlang.
4. Sozlamalar:
   - **Production branch:** `telegram-mini-app` (muhim: `main` emas)
   - **Framework preset:** None
   - **Build command:** bo'sh qoldiring
   - **Build output directory:** `public`
5. **Save and Deploy**. Tugagach, sayt manzili chiqadi, masalan `https://ilm-yolida-app.pages.dev`. Loyiha nomini o'zgartirmoqchi bo'lsangiz, deploy oldidan **Project name** maydoniga yozing. Shu manzilni yozib qo'ying.

## 5-qadam. Bazani va sirlarni ulash

Pages loyihangizni oching → **Settings**.

1. **Bindings** → **Add** → **D1 database**:
   - Variable name: `DB`
   - D1 database: `ilm-yolida-db`
   - **Save**.
2. **Variables and Secrets** → **Add**:
   - `BOT_TOKEN` — turi **Secret**. Qiymati: @BotFather → `/mybots` → @ilmm_yolidabot → **API Token**. Tokenni to'g'ridan-to'g'ri shu maydonga qo'ying.
   - `ADMIN_ID` — turi **Text**. Qiymati: sizning Telegram ID raqamingiz (qanday topish 7-qadamda). Hozircha bilmasangiz, keyin qo'shasiz.
   - `CRON_SECRET` — turi **Secret**. Kamida 16 belgidan iborat, o'zingiz o'ylab topgan uzun tasodifiy so'z (masalan harf va raqamlar aralash 30 belgi). Uni 9-qadamda yana bir marta kiritasiz, shuning uchun bir joyga yozib qo'ying.
   - Ixtiyoriy: `CHANNEL` = `@ilmm_yolida`, `BOT_USERNAME` = `ilmm_yolidabot` (kiritmasangiz ham shu qiymatlar ishlaydi).
3. **Deployments** bo'limiga o'ting → oxirgi deploy yonidagi **⋯** → **Retry deployment**. Shundan keyin yangi sozlamalar kuchga kiradi.

## 6-qadam. Botga ilova tugmasini qo'yish

1. Telegram'da @BotFather ni oching → `/mybots` → @ilmm_yolidabot.
2. **Bot Settings** → **Menu Button** → **Configure menu button**.
3. Sayt manzilini yuboring (masalan `https://ilm-yolida-app.pages.dev`), so'ng tugma nomi: `Ilova`.
4. Ixtiyoriy: bot rasmini logoga almashtirish uchun **Edit Bot** → **Edit Botpic** va repozitoriydagi `assets/bot-avatar-512.jpg` rasmini yuboring.

## 7-qadam. Admin ID ni qo'yish

1. @ilmm_yolidabot ni oching va pastdagi **Ilova** tugmasini bosing.
2. **Profil** bo'limida "Telegram ID: …" raqami chiqadi. Shuni nusxalang.
3. Cloudflare'da `ADMIN_ID` ga shu raqamni yozing va yana **Retry deployment** qiling (5-qadam, 3-band).
4. Ilovani yopib, qayta oching. Profil oxirida **Admin paneli** chiqadi.

## 8-qadam. Botni sozlash (webhook)

Oldin Zapier'ni tekshiring: agar Zapier'da shu bot orqali **xabarlarni o'qiydigan** trigger bo'lsa (masalan "New Message" / "New Update"), webhook o'rnatilgach u ishlamay qoladi. Bunday trigger qo'shmang. Zapier orqali kanalga **post yuborish** esa odatdagidek ishlayveradi.

1. Ilovada **Profil** → **Admin paneli** → **Botni sozlash**.
2. "Webhook to'g'ri sozlangan ✓" yozuvi chiqishi kerak.
3. Endi botga `/start` yozgan har kimga "Ilovani ochish" tugmasi keladi.

## 9-qadam. Kunlik eslatmalar uchun cron Worker

Bot har bir a'zoga o'zi tanlagan vaqtda (Profil → Kunlik eslatma) eslatma va o'z yozuvlaridan bittasini takrorlash uchun yuboradi. Buning uchun har 5 daqiqada ilovani "uyg'otib" turadigan kichik Worker kerak (bepul).

1. Cloudflare'da **Workers & Pages** → **Create** → **Workers** → **Import a repository** → `ilm-yolida` → nomi `ilm-yolida-cron`.
2. **Root directory:** `/cron-worker`, **Deploy command:** `npx wrangler deploy`, build command bo'sh. Keyin Worker → **Settings** → **Builds** da production branch'ni `telegram-mini-app` qiling.
   `cron-worker/wrangler.toml` ichida `APP_URL` allaqachon yozilgan. Bepul tarifda 5 ta cron chegarasi bor, shuning uchun Worker cron o'rniga Durable Object "alarm" bilan har 5 daqiqada o'zini uyg'otadi.
3. Worker → **Settings** → **Variables and Secrets** → **Add**: `CRON_SECRET` — turi **Secret**, 5-qadamda Pages'ga yozgan so'zning aynan o'zi.
4. Worker manzilini (`https://ilm-yolida-cron.<sizning-nomingiz>.workers.dev`) brauzerda bir marta oching. `next_run` chiqsa, zanjir ishga tushdi; keyin `last` ichida `"status":"200"` ko'rinadi.
5. Tekshirish: eslatma vaqtini 10 daqiqa keyinga qo'ying va kuting. Eslatma faqat botga bir marta /start yozgan a'zolarga boradi.

Bazani yangilash: yangi versiyada qo'shilgan ustunlar `migrations/` papkasida. Mavjud bazaga D1 → Console orqali bir marta ishga tushiriladi (002 allaqachon 2026-12-24 da qo'llangan).

## 10-qadam. Tekshirish

- Kanal a'zosi bo'lmagan odam ilovani ochsa, "Avval kanalga a'zo bo'ling" degan oyna chiqadi.
- Botning kanalda admin ekanini va **Post messages** huquqi borligini tekshiring (kanalga uzatish uchun kerak).
- Kanalga e'lon qilish uchun havola: `https://t.me/ilmm_yolidabot?start=app`

---

## Ilovada nimalar bor

- **Birinchi kirish va ➕ tugmasi:** yangi a'zoga 3 ta qisqa tanishtiruv ekrani chiqadi (Profil → «Ilova qanday ishlaydi» orqali qayta ko'rish mumkin). Pastdagi ➕ tugmasi bilan istalgan joydan bugungi betlar, kitob, yozuv yoki video qo'shiladi. Lentada «Boshlash uchun 3 qadam» kartasi bor.
- **Kitob progressi va «Shu kitobni kim o'qiyapti»:** kitobga jami betlar va hozirgi betni yozasiz, foiz chizig'i chiqadi; oxirgi betga yetsa kitob o'zi «tugatdim» bo'ladi. Kitob nomini bossangiz, shu kitobni o'qiyotgan a'zolar va ularning ochiq yozuvlari ko'rinadi.
- **Qidiruv:** O'rganganlarim tepasida o'z yozuvlaringiz bo'yicha qidiruv.
- **Haftalik eng faollar (admin):** Profil → Admin paneli. Oxirgi 7 kun natijasi tayyor post bo'lib chiqadi, kanalga faqat siz bosganingizda ketadi; faqat roziligi bor a'zolar nomi yoziladi.
- **Lenta:** obuna bo'lganlaringizning ochiq yozuvlari yoki "Hammasi". Yurakcha (qizil kitob) va izohlar.
- **O'rganganlarim:** kunlik o'qilgan betlar va ketma-ketlik (bugun yoki kecha uchun), kitob qo'shish (nomi, muallifi, muqova rasmi), iqtibos / xulosa / eslatma, har biri shaxsiy yoki ochiq. Iqtibosdan poster yasash: story'ga ulashish yoki bot orqali rasm olish.
- **Mavzu teglari:** yozuvga `sabr, shukr` kabi teglar qo'shiladi (matndagi #teglar ham olinadi). Tegni bossangiz, shu mavzudagi barcha kitob va video yozuvlaringiz, hamda a'zolarning ochiq yozuvlari bitta sahifada chiqadi.
- **Ovozli xulosa:** kitob yoki video ostida 🎙 tugmasi, 1 daqiqagacha (eng ko'pi 90 soniya). Telefon ilova ichida yozishga ruxsat bermasa, ovozni botga yuborib, keyin "Ovozni biriktirish" mumkin. Ovoz Telegram'da saqlanadi, nusxasi botdagi chatingizda ham turadi.
- **O'qish hamrohi:** bitta a'zoni hamroh qilib olasiz, bir-biringizning oxirgi 7 kunlik o'qishingiz va ketma-ketligingizni ko'rasiz, kuniga bir marta "turtib qo'yish" mumkin.
- **Kunlik eslatma va takrorlash:** har kim vaqtini o'zi tanlaydi; bot eslatma va o'z yozuvlaridan birini yuboradi (avval eng uzoq takrorlanmaganlari).
- **Yillik "Ilm yo'lim" hisoboti:** yil bo'yi betlar, kunlar, kitoblar, yozuvlar, mavzular va sevimli iqtibos bitta story rasmida.
- **Video** (O'rganganlarim → «Video va podkastlar»): YouTube havolasini qo'shing, video ilova ichida o'ynaydi. "Shu joyda yozish" videoni to'xtatadi va yozuvga vaqt belgisi qo'yadi. Vaqt belgisini bossangiz, video o'sha joydan davom etadi.
- **Chellenj:** admin o'qish chellenji yaratadi (nomi, kitob, necha kun, kuniga necha bet, boshlanish sanasi, sovg'a), reyting, kanalda e'lon qilish. Shaxsiy maqsadlar ham bor.
- **Profil:** nishonlar, a'zolar ro'yxati va obuna, kanalga uzatishga rozilik belgisi, til (O'zbek / English).
- **Admin:** rozilik bergan a'zoning ochiq yozuvini muallif nomi bilan kanalga uzatish, nojo'ya yozuv yoki izohni o'chirish.

## Bepul limitlar

Cloudflare bepul tarifida kuniga 100 000 so'rov va 5 GB baza bor. Cron Worker kuniga 288 marta ishlaydi. 120 kishilik kanal uchun bu bemalol yetadi. Ovozli fayllar Telegram'da saqlanadi va bazada joy egallamaydi.
