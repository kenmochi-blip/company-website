// 出題と検算。画面（index.html）とランキングのサーバー（api/）の両方で使う。
// 出題の計算を変えると、過去の記録の検算が合わなくなるので注意。
export const calc = (v, [k, n]) => {
  const r = k === '+' ? v + n : k === '−' ? v - n : k === '×' ? v * n : v / n;
  return Number.isInteger(r) && r >= 0 && r <= 999 ? r : null;
};
export function reach(s, ops) {
  const m = new Map([[s, { d: 0, from: null }]]);
  for (const [v, e] of m) for (const o of ops) {
    const r = calc(v, o);
    if (r !== null && !m.has(r)) m.set(r, { d: e.d + 1, from: v, op: o });
  }
  return m;
}
export function way(m, g) {
  const p = [];
  for (let v = g; v !== null; v = m.get(v).from) p.unshift({ n: v, op: m.get(v).op });
  return p;
}
// 目標に近づくボタンを順に押すだけで最短になる、やさしすぎる問題を見分ける
function naive(s, g, ops, d) {
  let v = s;
  for (let i = 0; i < d; i++) {
    v = ops.map(o => calc(v, o)).filter(r => r !== null).sort((a, b) => Math.abs(a - g) - Math.abs(b - g))[0];
    if (v === g) return true;
  }
  return false;
}
// 遊ぶ人ごとに違う問題にするための種。答えの使い回しや、消してやり直す抜け道を防ぐ
export function seedOf(pid) {
  let h = 2166136261;
  for (const c of pid) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
// 最短の手数。5レベルごと（全画面のお祝いの節目）に1手増える
// レベル35からは計算ボタンが4つ。選択肢が増えるぶん手数はいったん減らし、また5レベルごとに伸ばす
const steps = lv => lv < 35 ? [2 + Math.floor(lv / 5), false] : [Math.min(8, 6 + Math.floor((lv - 35) / 5)), true];
// 2026-12-31 より前の決まり。それまでに解いた記録を認めるためだけに残している
const stepsV1 = lv => lv < 26 ? [Math.min(8, 2 + Math.floor((lv - 1) / 4)), false] : [Math.min(8, 6 + Math.floor((lv - 26) / 8)), true];
export function make(lv, skip, seed, rule = steps) {
  let a = (seed + lv * 7919 + skip * 104729) | 0;
  const rnd = () => {
    a = a + 0x6D2B79F5 | 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
  const int = (l, h) => l + Math.floor(rnd() * (h - l + 1));
  // 50からは足す・引く数も大きくなる
  const [want, four] = rule(lv), big = lv >= 50 ? 15 : 9, cap = Math.min(300, 40 + lv * 8);
  for (let k = 0; ; k++) {
    const d = Math.max(2, want - Math.floor(k / 400));
    const ops = [['+', int(2, big)], ['−', int(2, big)], [lv > 4 && rnd() < .35 ? '÷' : '×', int(2, 3)]];
    if (four) ops.push([ops[2][0] === '×' ? '÷' : '×', int(2, 3)]);
    const s = int(2, 12), m = reach(s, ops);
    const c = [...m].filter(([g, e]) => e.d === d && g >= 12 && g <= cap && g !== s
      && (d < 4 || !naive(s, g, ops, d))
      && (d < 3 || new Set(way(m, g).slice(1).map(x => x.op[0])).size > (four ? 2 : 1)));
    if (c.length) {
      const g = c[int(0, c.length - 1)][0];
      return { s, g, ops, best: d, way: way(m, g) };
    }
  }
}
// moves は押したボタンの番号（例 "2201"）。最短で目標に着いていれば true
export function solved(lv, skip, seed, moves) {
  if (typeof moves !== 'string' || !/^[0-3]{2,8}$/.test(moves)) return false;
  return [steps, stepsV1].some(rule => {
    const q = make(lv, skip, seed, rule);
    if (moves.length !== q.best) return false;
    let v = q.s;
    for (const c of moves) { v = q.ops[+c] ? calc(v, q.ops[+c]) : null; if (v === null) return false; }
    return v === q.g;
  });
}
// 今週の月曜日（UTC）
export const week = (now = Date.now()) => new Date(now - (new Date(now).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10);
