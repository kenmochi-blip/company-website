// cap add android で作られたひな形に、このアプリの設定を書き込む
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const app = 'android/app/', res = app + 'src/main/res/';
const edit = (f, fn) => { const a = readFileSync(f, 'utf8'), b = fn(a); if (a === b) throw Error('書き換えられない: ' + f); writeFileSync(f, b); };
const id = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
edit(app + 'src/main/AndroidManifest.xml', s => s
  .replace('</application>', '    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />\n    </application>')
  .replace('<activity', '<activity\n            android:screenOrientation="portrait"')
  .replace('android:allowBackup="true"', 'android:allowBackup="false"'));
edit(res + 'values/strings.xml', s => s.replace('</resources>', `    <string name="admob_app_id" translatable="false">${id}</string>\n</resources>`));
const names = { ja: 'かえるの最短ジャンプ', es: 'Rana: menos saltos', pt: 'Sapo: menos saltos', fr: 'Saut de grenouille', de: 'Froschsprung', ko: '개구리 최단 점프', 'zh-rCN': '青蛙最少几跳', 'zh-rTW': '青蛙最少幾跳', 'zh-rHK': '青蛙最少幾跳' };
for (const [l, n] of Object.entries(names)) {
  mkdirSync(`${res}values-${l}`, { recursive: true });
  writeFileSync(`${res}values-${l}/strings.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${n}</string>\n    <string name="title_activity_main">${n}</string>\n</resources>\n`);
}
const code = process.env.VERSION_CODE || '1';
edit(app + 'build.gradle', s => s.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, 'versionName "1.0.' + code + '"')
  // 署名の鍵はGitHubの秘密の設定からだけ渡す。鍵が無いときは署名なしで組み立てる
  .replace('buildTypes {', `signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {`)
  .replace(/release \{\n(\s+)minifyEnabled/, (m, sp) => `release {\n${sp}if (System.getenv("KEYSTORE_FILE")) signingConfig signingConfigs.release\n${sp}minifyEnabled`));
