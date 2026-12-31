import { put, del, get } from '@vercel/blob';
import { seedOf, solved, week } from '../core.js';
import { headers, tagOf, pathOf } from './_store.js';
import { bad } from './_names.js';
const no = (error, status = 400) => Response.json({ error }, { status, headers });
const int = (n, l, h) => Number.isInteger(n) && n >= l && n <= h;
export async function POST(request) {
  const text = await request.text();
  if (text.length > 8000) return no('size', 413);
  let b; try { b = JSON.parse(text); } catch { return no('json'); }
  if (!/^[0-9a-f]{32}$/.test(b?.pid || '')) return no('pid');
  const tag = tagOf(b.pid), mine = `u/${tag}.json`, o = { access: 'private' };
  const old = await get(mine, { ...o, useCache: false }).catch(() => null);
  const u = old?.stream ? await new Response(old.stream).json() : {};
  const paths = () => ['week', 'all', 'level'].map(k => u[k]?.path).filter(Boolean);
  if (b.del === true) { await del([mine, ...paths()]); return Response.json({ ok: true, tag }, { headers }); }

  const nick = typeof b.nick === 'string' ? [...b.nick.normalize('NFKC').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 12).join('') : '';
  if (!nick) return no('nick');
  if (bad(nick)) return no('name');
  // 送られた手順を同じ出題で解き直し、最短で解けている分だけを記録として認める
  const seed = seedOf(b.pid), r = b.run, p = b.peak;
  if (!p || !int(p.lv, 1, 999) || !int(p.skip, 0, 99999) || !solved(p.lv, p.skip, seed, p.m)) return no('peak');
  let streak = 0;
  if (r?.m?.length) {
    if (!int(r.lv, 1, 999) || !int(r.skip, 0, 99999) || !Array.isArray(r.m) || r.m.length > 500) return no('run');
    if (!r.m.every((m, i) => solved(r.lv + i, r.skip, seed, m))) return no('run');
    streak = r.m.length;
  }
  const wk = week(), at = Date.now(), drop = [], add = [];
  const keep = (k, board, n) => {
    const e = u[k]?.board === board ? u[k] : null;
    if (n <= (e?.n || 0) && u.nick === nick) return;
    const best = n > (e?.n || 0) ? { n, at } : e;
    if (!best?.n) return;
    if (u[k]?.path) drop.push(u[k].path);
    u[k] = { n: best.n, at: best.at, board, path: pathOf(board, best.n, best.at, tag, nick) };
    add.push(put(u[k].path, '1', { ...o, allowOverwrite: true, contentType: 'text/plain', ...(k === 'week' ? { ttlDays: 21 } : {}) }));
  };
  keep('week', `week-${wk}`, streak); keep('all', 'all', streak); keep('level', 'level', p.lv + 1);
  if (add.length) {
    u.nick = nick;
    await Promise.all(add);
    await put(mine, JSON.stringify(u), { ...o, allowOverwrite: true, contentType: 'application/json' });
    const gone = drop.filter(x => !paths().includes(x));
    if (gone.length) await del(gone);
  }
  return Response.json({ ok: true, tag, week: u.week?.board === `week-${wk}` ? u.week.n : 0, all: u.all?.n || 0, level: u.level?.n || 0 }, { headers });
}
