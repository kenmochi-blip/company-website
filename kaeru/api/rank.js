import { list } from '@vercel/blob';
import { week } from '../core.js';
import { headers, parse } from './_store.js';
// 50位より下の人の順位。良い記録の順に読み進め、本人が見つかったところで止める。同じ記録は同じ順位
export async function GET(request) {
  const q = new URL(request.url).searchParams, tag = q.get('tag') || '';
  const board = { week: `week-${week()}`, all: 'all', level: 'level' }[q.get('board')];
  if (!board || !/^[0-9a-f]{16}$/.test(tag)) return Response.json({ error: 'query' }, { status: 400, headers });
  const h = { headers: { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=20' } };
  let cursor, seen = 0, rank = 0, last = null;
  for (let page = 0; page < 10; page++) {
    const r = await list({ prefix: `r/${board}/`, limit: 1000, cursor });
    for (const x of r.blobs) {
      const e = parse(x.pathname); seen++;
      if (e.n !== last) { last = e.n; rank = seen; }
      if (e.tag === tag) return Response.json({ rank, n: e.n }, h);
    }
    if (!r.hasMore) break;
    cursor = r.cursor;
  }
  return Response.json({ rank: 0 }, h);
}
