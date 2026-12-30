import { list } from '@vercel/blob';
import { week } from '../core.js';
import { headers, parse } from './_store.js';
export async function GET(request) {
  const b = new URL(request.url).searchParams.get('board');
  const board = { week: `week-${week()}`, all: 'all', level: 'level' }[b];
  if (!board) return Response.json({ error: 'board' }, { status: 400, headers });
  const { blobs } = await list({ prefix: `r/${board}/`, limit: 60 });
  const seen = new Set(), rows = [];
  for (const x of blobs) {
    const r = parse(x.pathname);
    if (!seen.has(r.tag) && rows.length < 50) { seen.add(r.tag); rows.push(r); }
  }
  return Response.json({ rows }, { headers: { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=20, stale-while-revalidate=60' } });
}
