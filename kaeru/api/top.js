import { list } from '@vercel/blob';
import { week } from '../core.js';
import { headers, nameKey, parse } from './_store.js';
import { bad } from './_names.js';
// 通報が集まった名前（h/）と、一覧に触れる名前は *** にして返す。記録そのものは残す
const hidden = async () => new Set((await list({ prefix: 'h/', limit: 1000 })).blobs.map(x => x.pathname.slice(2)));
async function rowsOf(board, hide) {
  const { blobs } = await list({ prefix: `r/${board}/`, limit: 60 });
  const seen = new Set(), rows = [];
  for (const x of blobs) {
    const r = parse(x.pathname);
    if (!seen.has(r.tag) && rows.length < 50) { seen.add(r.tag); if (hide.has(nameKey(r.tag, r.nick)) || bad(r.nick)) r.nick = '***'; rows.push(r); }
  }
  return rows;
}
// 3つの順位表をまとめて返す。?board= つきは、古い画面を開いたままの人のために残している
export async function GET(request) {
  const names = { week: `week-${week()}`, all: 'all', level: 'level' };
  const b = new URL(request.url).searchParams.get('board');
  if (b && !names[b]) return Response.json({ error: 'board' }, { status: 400, headers });
  const h = { headers: { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=5' } };
  const hide = await hidden();
  if (b) return Response.json({ rows: await rowsOf(names[b], hide) }, h);
  const [w, all, level] = await Promise.all([rowsOf(names.week, hide), rowsOf('all', hide), rowsOf('level', hide)]);
  return Response.json({ w: week(), week: w, all, level }, h);
}
