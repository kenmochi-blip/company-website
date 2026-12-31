// サイトのゲーム本体から、アプリに入れる画面（www/）を作る
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const src = '../kaeru/', { ADMOB_REWARDED: rewarded, ADMOB_INTERSTITIAL: interstitial } = process.env;
const live = !!(rewarded && interstitial && process.env.ADMOB_APP_ID);
const ADS = live ? { rewarded, interstitial, test: false }
  : { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712', test: true };
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
let h = readFileSync(src + 'index.html', 'utf8');
const cut = (from, to) => { const i = h.indexOf(from), j = h.indexOf(to, i); if (i < 0 || j < 0) throw Error('見つからない: ' + from); h = h.slice(0, i) + h.slice(j + to.length); };
cut('<!-- Google tag (gtag.js) -->', "gtag('config','G-VB7F17M5ZF');</script>"); // アプリでは計測しない
cut('<meta name="robots"', '>');
h = h.replace('width=device-width,initial-scale=1', 'width=device-width,initial-scale=1,viewport-fit=cover');
if (!h.includes('viewport-fit=cover')) throw Error('viewport');
h = h.replace('<script type="module">', '<script src="native.js"></script>\n<script type="module">');
if (!h.includes('native.js')) throw Error('native.js');
writeFileSync('www/index.html', h);
cpSync(src + 'core.js', 'www/core.js');
await build({ entryPoints: ['src/native.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'www/native.js', define: { __ADS__: JSON.stringify(ADS) } });
console.log('広告:', live ? '本番' : 'テスト用');
