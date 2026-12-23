// Cloudflare Pages Functions: /api/* so'rovlari shu yerga keladi
import { handle } from '../../src/api.js';

export const onRequest = (context) => handle(context.request, context.env);
