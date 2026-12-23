// Telegram bilan ishlash: initData tekshiruvi va Bot API chaqiruvlari
const enc = new TextEncoder();

async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, typeof data === 'string' ? enc.encode(data) : data));
}
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function sha256hex(s) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
}

// Telegram WebApp initData ni bot tokeni bilan tekshiradi. To'g'ri bo'lsa user obyektini qaytaradi.
export async function verifyInitData(initData, botToken, maxAgeSec = 86400) {
  if (!initData || !botToken) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = await hmac('WebAppData', botToken);
  const calc = hex(await hmac(secret, dcs));
  if (calc.length !== hash.length) return null;
  let diff = 0;
  for (let i = 0; i < calc.length; i++) diff |= calc.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff !== 0) return null;
  const authDate = parseInt(p.get('auth_date') || '0', 10);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    const u = JSON.parse(p.get('user') || 'null');
    return u && u.id ? u : null;
  } catch {
    return null;
  }
}

export async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  let j;
  try { j = await r.json(); } catch { j = { ok: false, description: 'bad response' }; }
  return j;
}

export async function tgPhoto(env, chatId, blob, caption) {
  const fd = new FormData();
  fd.append('chat_id', String(chatId));
  fd.append('photo', blob, 'iqtibos.png');
  if (caption) fd.append('caption', caption);
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendPhoto`, { method: 'POST', body: fd });
  try { return await r.json(); } catch { return { ok: false }; }
}

// Fayl yuborish (sendVoice / sendDocument / sendPhoto) multipart orqali
export async function tgFile(env, method, field, chatId, blob, filename, extra = {}) {
  const fd = new FormData();
  fd.append('chat_id', String(chatId));
  fd.append(field, blob, filename);
  for (const [k, v] of Object.entries(extra)) fd.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: 'POST', body: fd });
  try { return await r.json(); } catch { return { ok: false }; }
}

// Telegram'da saqlangan faylni yuklab olish (token faqat serverda qoladi)
export async function tgDownload(env, fileId) {
  const j = await tg(env, 'getFile', { file_id: fileId });
  if (!j.ok || !j.result.file_path) return null;
  const r = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${j.result.file_path}`);
  if (!r.ok) return null;
  return { body: r.body, path: j.result.file_path };
}

export async function isChannelMember(env, userId) {
  const j = await tg(env, 'getChatMember', { chat_id: channelId(env), user_id: userId });
  if (!j.ok) return false;
  const s = j.result.status;
  return s === 'creator' || s === 'administrator' || s === 'member' || (s === 'restricted' && j.result.is_member);
}

export const channelId = (env) => env.CHANNEL || '@ilmm_yolida';
export const botUsername = (env) => (env.BOT_USERNAME || 'ilmm_yolidabot').replace(/^@/, '');
export const webhookSecret = async (env) => (await sha256hex('webhook:' + env.BOT_TOKEN)).slice(0, 48);

export const escHtml = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
