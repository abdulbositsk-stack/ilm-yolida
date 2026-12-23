// Ilm yo'lida: kunlik eslatmalar uchun kichik Cloudflare Worker.
// Har 5 daqiqada ilovaning /api/cron manzilini chaqiradi; qolgan ishni ilova o'zi qiladi.
//
// Bepul tarifda akkauntga ko'pi bilan 5 ta cron trigger beriladi va ular boshqa loyihalarda band.
// Shuning uchun cron o'rniga Durable Object "alarm" ishlatiladi: u o'zini har 5 daqiqada qayta uyg'otadi.
// Birinchi marta ishga tushirish uchun Worker manzilini (…workers.dev) bir marta ochish kifoya.
//
// Kerakli sozlamalar:
//   APP_URL     — ilova manzili (wrangler.toml ichida)
//   CRON_SECRET — ilovadagi CRON_SECRET bilan bir xil so'z (Worker → Settings → Variables and Secrets, Secret turida)
import { DurableObject } from 'cloudflare:workers';

const EVERY_MS = 5 * 60 * 1000;

async function callApp(env) {
  if (!env.APP_URL || !env.CRON_SECRET) return 'not_configured';
  const r = await fetch(String(env.APP_URL).replace(/\/$/, '') + '/api/cron', {
    method: 'POST',
    headers: { 'x-cron-key': env.CRON_SECRET },
  });
  return String(r.status);
}

export class Ticker extends DurableObject {
  async fetch() {
    let next = await this.ctx.storage.getAlarm();
    if (!next) {
      next = Date.now() + 5000;
      await this.ctx.storage.setAlarm(next);
    }
    const last = (await this.ctx.storage.get('last')) || null;
    return Response.json({ ok: true, next_run: new Date(next).toISOString(), last });
  }

  async alarm() {
    // Keyingi uyg'onishni avval belgilab qo'yamiz, ilova javob bermasa ham zanjir uzilmasin.
    await this.ctx.storage.setAlarm(Date.now() + EVERY_MS);
    let status;
    try { status = await callApp(this.env); } catch (e) { status = 'error'; }
    await this.ctx.storage.put('last', { at: new Date().toISOString(), status });
  }
}

export default {
  async fetch(request, env) {
    const stub = env.TICKER.get(env.TICKER.idFromName('main'));
    return stub.fetch('https://ticker/');
  },
  // Agar keyinchalik bo'sh cron trigger bo'lsa, u ham ishlayveradi va alarm zanjirini tiklab qo'yadi.
  async scheduled(event, env, ctx) {
    const stub = env.TICKER.get(env.TICKER.idFromName('main'));
    ctx.waitUntil(stub.fetch('https://ticker/'));
  },
};
