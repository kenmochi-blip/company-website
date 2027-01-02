// ゲーム本体（kaeru/index.html）が使う接続口 window.KAERU_APP を、アプリの機能で用意する
import { AdMob, RewardAdPluginEvents as R, InterstitialAdPluginEvents as I, MaxAdContentRating } from '@capacitor-community/admob';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const ADS = __ADS__; // scripts/web.mjs が埋め込む。本番の番号が無ければGoogleのテスト用広告
let ready = false, loading = false, consent = null, started = false, config = { interstitial: false }, inter = false;

async function load() {
  if (!started || ready || loading) return;
  loading = true;
  try { await AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.test }); ready = true; }
  catch { setTimeout(load, 60000); }
  loading = false;
}
async function loadInter() {
  if (!started || !config.interstitial || !ADS.interstitial || inter) return;
  try { await AdMob.prepareInterstitial({ adId: ADS.interstitial, isTesting: ADS.test }); inter = true; } catch {}
}
async function begin() {
  if (started || !consent?.canRequestAds) return;
  await AdMob.initialize({ initializeForTesting: ADS.test, maxAdContentRating: MaxAdContentRating.ParentalGuidance });
  started = true;
  load(); loadInter();
}

window.KAERU_APP = {
  adReady: () => ready,
  // true＝最後まで見た、false＝途中で閉じた、null＝表示できなかった
  showAd: () => new Promise(async done => {
    let earned = false;
    const on = [];
    const end = v => { on.forEach(h => h.remove()); ready = false; load(); done(v); };
    on.push(
      await AdMob.addListener(R.Rewarded, () => { earned = true; }),
      await AdMob.addListener(R.Dismissed, () => setTimeout(() => end(earned), 150)),
      await AdMob.addListener(R.FailedToShow, () => end(null)),
    );
    AdMob.showRewardVideoAd().catch(() => end(null));
  }),
  // 5レベルごとの節目。サイトの app.json で interstitial を true にするまで何も出さない
  milestone: () => {
    if (!config.interstitial || !inter) return;
    inter = false;
    AdMob.showInterstitial().catch(() => {});
  },
  share: async (blob, text) => {
    const data = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(blob); });
    const { uri } = await Filesystem.writeFile({ path: 'frog.png', data, directory: Directory.Cache });
    await Share.share({ text, files: [uri] }).catch(() => {});
  },
  open: url => Browser.open({ url }),
  consentNeeded: () => consent?.privacyOptionsRequirementStatus === 'REQUIRED',
  consent: async () => { await AdMob.showPrivacyOptionsForm().catch(() => {}); consent = await AdMob.requestConsentInfo(); begin(); },
};

AdMob.addListener(I.Dismissed, loadInter);
App.addListener('backButton', () => {
  const d = document.querySelector('dialog[open]');
  if (d) d.close(); else App.minimizeApp();
});

(async () => {
  try { config = { ...config, ...await (await fetch('https://smartandsmooth.com/kaeru/app.json', { cache: 'no-store' })).json() }; } catch {}
  try {
    consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === 'REQUIRED') consent = await AdMob.showConsentForm();
    await begin();
  } catch {
    // 同意の確認ができないときは広告を出さない。ゲームはそのまま遊べる。テスト用広告だけは確認なしで試せる
    if (ADS.test) { consent = { canRequestAds: true }; await begin().catch(() => {}); }
  }
})();
