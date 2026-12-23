// Ilm yo'lida: kunlik eslatmalar uchun kichik Cloudflare Worker.
// Har 5 daqiqada ilovaning /api/cron manzilini chaqiradi; qolgan ishni ilova o'zi qiladi.
// Kerakli sozlamalar (Worker → Settings → Variables and Secrets):
//   APP_URL     — ilova manzili, masalan https://ilm-yolida-app.pages.dev
//   CRON_SECRET — ilovadagi CRON_SECRET bilan bir xil uzun tasodifiy so'z (Secret turida)
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(fetch(String(env.APP_URL).replace(/\/$/, '') + '/api/cron', {
      method: 'POST',
      headers: { 'x-cron-key': env.CRON_SECRET },
    }));
  },
  async fetch() {
    return new Response("Ilm yo'lida cron ishlayapti");
  },
};
