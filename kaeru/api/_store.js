// 記録は「ファイル名そのもの」に順位の情報を入れて保存する。
// 一覧は名前順に返るので、良い記録ほど小さい数字にしておけば、先頭から読むだけで順位表になる。
import { createHash } from 'node:crypto';
export const headers = {
  // 公開の順位表で、Cookieも使わないため、サイトとアプリの両方から読めるようにしている
  'Access-Control-Allow-Origin': '*',
  'X-Content-Type-Options': 'nosniff',
};
export const tagOf = pid => createHash('sha256').update(pid).digest('hex').slice(0, 16);
// 名前ごとの短い印。通報と非表示を「この人の、この名前」に結びつける
export const nameKey = (tag, nick) => `${tag}_${createHash('sha256').update(nick).digest('hex').slice(0, 12)}`;
const pad = n => String(9999 - n).padStart(4, '0');
export const pathOf = (board, n, at, tag, nick) => `r/${board}/${pad(n)}_${at}_${tag}_${Buffer.from(nick).toString('base64url')}`;
export function parse(pathname) {
  const [n, , tag, ...nick] = pathname.split('/').pop().split('_');
  return { n: 9999 - Number(n), tag, nick: Buffer.from(nick.join('_'), 'base64url').toString() };
}
