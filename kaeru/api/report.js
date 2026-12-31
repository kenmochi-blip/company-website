import { get, list, put } from '@vercel/blob';
import { createHash } from 'node:crypto';
import { headers, nameKey } from './_store.js';
// 名前の通報。別々の3か所から届いたら、全員の画面でその名前を *** にする
// 戻すときは、Blobの h/ にある該当のファイルを消す。通報は f/ に90日残る
const LIMIT = 3;
const no = (error, status = 400) => Response.json({ error }, { status, headers });
export async function POST(request) {
  const text = await request.text();
  if (text.length > 500) return no('size', 413);
  let b; try { b = JSON.parse(text); } catch { return no('json'); }
  if (!/^[0-9a-f]{16}$/.test(b?.tag || '') || typeof b.nick !== 'string') return no('query');
  const o = { access: 'private' };
  // いま実際に使われている名前だけを受け付ける
  const u = await get(`u/${b.tag}.json`, { ...o, useCache: false }).catch(() => null);
  if (!u?.stream || (await new Response(u.stream).json()).nick !== b.nick) return no('gone', 404);
  // 同じ人が何度押しても1件に数える。接続元はそのまま残さず、元に戻せない印にする
  const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '';
  const who = createHash('sha256').update(`${process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_PROJECT_ID || ''}|${ip}`).digest('hex').slice(0, 16);
  const key = nameKey(b.tag, b.nick);
  await put(`f/${key}/${who}`, b.nick, { ...o, allowOverwrite: true, contentType: 'text/plain', ttlDays: 90 });
  const { blobs } = await list({ prefix: `f/${key}/`, limit: LIMIT });
  if (blobs.length >= LIMIT) await put(`h/${key}`, b.nick, { ...o, allowOverwrite: true, contentType: 'text/plain' });
  return Response.json({ ok: true }, { headers });
}
