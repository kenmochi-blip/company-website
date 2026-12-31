// ニックネームの確認。画面の判定は書き換えられるため、必ずサーバーで行う
// 言葉の一覧は、そのまま読めると不快なので base64 にしてある（改行区切り）。中身を見るとき：
//   node -e "import('./_names.js').then(m => console.log(m.words()))"
const read = s => Buffer.from(s, 'base64').toString().split('\n');
// どこに含まれていても断る
const ANY = read(
  'YXJyb21iYWRvCmFyc2NobG9jaAphc3Nob2xlCmJhdGFyZApiaXRjaApibG93am9iCmJ1Y2V0YQpjYWJyb24KY2FyYWxobwpjb25uYXJkCmRpbG' +
  'RvCmVuY3VsZQpmYWdnb3QKZmlja2VuCmZvbGxhcgpmb3R6ZQpmdWNrCmdpbGlwb2xsYXMKaGFuZGpvYgpoZW50YWkKaGl0bGVyCmh1cmVuc29o' +
  'bgptYXJpY29uCm1pZXJkYQptb3RoZXJmCm5pZ2dhCm5pZ2dlcgpuaXFxYQpwZW5kZWpvCnBodWNrCnB1c3N5CnB1dGFpbgpzYWxvcGUKc2NoZW' +
  'lzc2UKc2NoZWnDn2UKc2NobGFtcGUKc2Nod3VjaHRlbAp3YW5rZXIKd2hvcmUKd2ljaHNlcgrjgYrjgaPjgbHjgYQK44GK44G+44KT44GTCuOB' +
  'jeOBoeOBjOOBhArjgZPjgo3jgZnjgZ4K44Gb44GP44GZCuOBm+OBo+OBj+OBmQrjgaHjgpPjgZMK44Gh44KT44Gh44KTCuOBoeOCk+OBvQrjgb' +
  '7jgpPjgZMK44KM44GE44G3CuOFguOFhQrjhYXjhYIK5LuW5aaI55qECuS7luWqveeahArlgrvlsYQK5YK76YC8CuWFkOerpeOBveOCi+OBrgrl' +
  'jrvmrbsK5aOy5pilCuWmiOmAvArlqYrlrZAK5aq96YC8CuWxjOS9oArlubnkvaAK5bm55aazCuW8t+WnpgrlvLrlpbgK5o+05Yqp5Lqk6ZqbCu' +
  'aTjeS9oArmnLrmjrAK5qmf5o6wCuatu+OBrQrmrrrjgZcK5q6644GZCuawj+OBrQrnhZ7nrJQK6IKPCuiNieazpemmrArojYnms6XpqawK6LOk' +
  '5Lq6Cui0seS6ugrpm57lt7QK6Z2g5YyXCum4oeW3tArqsJXqsIQK6rCc7IOI64G8CuuvuOy5nOuFhArrs5Hsi6AK7IS57IqkCuyLnOuwnArslK' +
  'jrsJwK7KKGCuywveuFgA==');
// ほかの語の一部になりやすいので、1語として書かれたときだけ断る
const WORD = new Set(read(
  'YWRtaW4KYWRtaW5pc3RyYXRvcgphbmFsCmFudXMKYXNzCmJpdGUKYm9zdGEKYnVsbHNoaXQKY2hpbmsKY29jawpjb24KY29ubwpjb29uCmNvw7' +
  'FvCmN1CmN1bApjdWxvCmN1bQpjdW50CmRpY2sKZHlrZQpmYWcKZmFncwpmZHAKZm9kZXIKZnVrCmdheQpnb29nbGUKZ29vawpoZHAKaG9tbwpp' +
  'c2lzCmphcApraWtlCmtrawptZXJkZQptb2QKbW9kZXJhdG9yCm5hemkKbmF6aXMKbmVnZXIKbmlxdWUKbmlxdWVyCm9mZmljaWFsCnBha2kKcG' +
  'F1CnBkCnBlZG8KcGVkb2ZpbGUKcG9sbGEKcG9ybgpwb3Jubwpwb3Jucwpwb3JyYQpwcmljawpwdXRhCnB1dGFzCnB1dGUKcHV0bwpwdXRvcwpy' +
  'YXBlCnJhcGlzdApyZXRhcmQKc2V4CnNleHkKc2hpdApzaGl0cwpzaGl0dHkKc2x1dApzbHV0cwpzbWFydGFuZHNtb290aApzcGljCnN0YWZmCn' +
  'N1cHBvcnQKc3lzdGVtCnRpdAp0aXRzCnR3YXQKdmVyZ2EKdmlhZG8K44GL44KT44KK44GX44KDCuOBjOOBhOOBmArjgZPjgo3jgZkK44GX44Gt' +
  'CuOBl+OBreOCiArjgZjjgZjjgYQK44Gw44Gw44GCCuOBteOBh+OCiQrlhazlvI8K5YWz55CG5ZGYCuWumOaWuQrmrbsK5q66CueuoeeQhuWRmA' +
  'rnrqHnkIblk6EK566h55CG6ICFCumBi+WWtgrrs7Tsp4AK7Jq07JiB7J6QCuyekOyngA=='));
export const words = () => [ANY, [...WORD]];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const kana = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
export function bad(nick) {
  const s = kana(nick.normalize('NFKC').toLowerCase());
  // 連絡先や宣伝：URL、メールアドレス、電話番号など
  if (/https?|www\.|[a-z0-9]\.(com|net|org|jp|io|gg|xyz|shop|cn)\b|\S@\S+\.|line\s*id/.test(s) || s.replace(/\D/g, '').length >= 8) return true;
  const plain = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'), leet = plain.replace(/[013457@$!]/g, c => LEET[c]);
  return [s, plain, leet].some(x => {
    const joined = x.replace(/[^\p{L}\p{N}]/gu, ''), once = joined.replace(/(.)\1{2,}/gu, '$1');
    return ANY.some(w => joined.includes(w) || once.includes(w)) || WORD.has(joined) || x.split(/[^\p{L}]+/u).some(w => WORD.has(w));
  });
}
