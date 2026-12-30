import { list } from '@vercel/blob';
import { week } from '../core.js';
import { headers, parse } from './_store.js';
async function rowsOf(board) {
  const { blobs } = await list({ prefix: `r/${board}/`, limit: 60 });
  const seen = new Set(), rows = [];
  for (const x of blobs) {
    const r = parse(x.pathname);
    if (!seen.has(r.tag) && rows.length < 50) { seen.add(r.tag); rows.push(r); }
  }
  return rows;
}
// 3つの順位表をまとめて返す。?board= つきは、古い画面を開いたままの人のために残している
export async function GET(request) {
  const names = { week: `week-${week()}`, all: 'all', level: 'level' };
  const b = new URL(request.url).searchParams.get('board');
  if (b && !names[b]) return Response.json({ error: 'board' }, { status: 400, headers });
  const h = { headers: { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=5' } };
  if (b) return Response.json({ rows: await rowsOf(names[b]) }, h);
  const [w, all, level] = await Promise.all([rowsOf(names.week), rowsOf('all'), rowsOf('level')]);
  return Response.json({ w: week(), week: w, all, level }, h);
}
