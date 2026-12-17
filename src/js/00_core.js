'use strict';
/* =====================================================================
 * Kurye Güvercin / Courier Pigeon
 * 00_core — math helpers, save data, localisation, high-DPI canvas
 * ===================================================================== */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/** Deterministic RNG so a level's facade looks the same on every retry. */
function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function rgb(c, a = 1) { return a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function shade(c, f) { return f >= 0 ? mix(c, [255, 255, 255], f) : mix(c, [0, 0, 0], -f); }

/* ---------------- save data (localStorage) ---------------- */
const SAVE_KEY = 'kuryeGuvercin.v1';
const save = Object.assign({
  lang: 'tr', mute: false, vib: true, best: 0, coins: 0,
  owned: ['hat_none', 'skin_classic'], hat: 'none', skin: 'classic',
  tut: false, maxLevel: 1, lastLevel: 1, stars: {},
}, (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })());
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

/* ---------------- localisation ---------------- */
const STR = {
  tr: {
    title1: 'KURYE', title2: 'GÜVERCİN', tagline: 'Pencereler kapanmadan mektupları ulaştır!',
    play: 'OYNA', shop: 'MAĞAZA', settings: 'AYARLAR', level: 'BÖLÜM', levelN: 'BÖLÜM {0}', best: 'Rekor', score: 'PUAN',
    resume: 'DEVAM', restart: 'BAŞTAN', menu: 'MENÜ', paused: 'MOLA', back: 'GERİ',
    sound: 'Ses', vibration: 'Titreşim', language: 'Dil', on: 'Açık', off: 'Kapalı', privacy: 'Gizlilik seçenekleri',
    perfect: 'MÜKEMMEL!', great: 'SÜPER!', good: 'TESLİM!', combo: 'KOMBO x{0}!', express: 'EKSPRES x2!', golden: 'ALTIN MEKTUP!',
    parcel: 'KOLİ TESLİM!', hiss: 'PİSST!', miss: 'KAÇTI!', shut: 'PENCERE KAPANDI!', bank: 'SEKTİRDİN!', caught: 'ÇAMAŞIRA TAKILDI!',
    bonk: 'TAK!', lifeLost: '-1 CAN',
    clear: 'BÖLÜM TAMAM!', over: 'MESAİ BİTTİ!', next: 'SONRAKİ BÖLÜM', retry: 'TEKRAR DENE', earned: 'Kazanılan pul',
    doubleAd: 'Pulları 2 katla', continueAd: 'Devam et (+2 can)', watchAd: 'Kısa bir reklam izle', accuracy: 'İsabet', newBest: 'YENİ REKOR!',
    overReason: 'Üç pencere sana kapandı. Mahalle mektubunu bekliyor!', adFail: 'Reklam şu an hazır değil',
    tut1: 'Geri çek ve bırak!', tut2: 'Açık pencereye lobla!', tutDone: 'Harika! Pencereler kapanmadan yetiş!',
    new_wind: 'Rüzgâr çıktı! Yaprakları izle.', new_line: 'Yeni: Çamaşır ipleri!', new_cat: 'Dikkat: Pencere kedileri!',
    new_vip: 'Altın çerçeveli EKSPRES pencereler!', new_parcel: 'Ağır koliler ve demir kepenkler!', new_dbl: 'Çift çamaşır ipi, kedi çetesi!',
    deliver: 'Teslim et: {0}', hats: 'Şapkalar', skins: 'Tüyler', equip: 'KULLAN', equipped: 'TAKILI', notEnough: 'Yetersiz pul!', bought: 'Satın alındı!',
    hat_none: 'Şapkasız', hat_cap: 'Postacı Kasketi', hat_sun: 'Güneş Gözlüğü', hat_fez: 'Fes', hat_beret: 'Ressam Beresi',
    hat_flower: 'Papatya Taç', hat_phones: 'Kulaklık', hat_crown: 'Altın Taç',
    skin_classic: 'Klasik Gri', skin_white: 'Beyaz Güvercin', skin_brown: 'Kahve Tüy', skin_pink: 'Pembe Rüya', skin_night: 'Gece Mavisi', skin_gold: 'Altın Güvercin',
    t_morning: 'Sabah', t_noon: 'Öğle', t_golden: 'İkindi', t_sunset: 'Gün batımı', t_evening: 'Akşam', t_night: 'Gece',
    wind: 'Rüzgâr', ready: 'HAZIR?', go: 'DAĞIT!',
  },
  en: {
    title1: 'COURIER', title2: 'PIGEON', tagline: 'Deliver the mail before the windows shut!',
    play: 'PLAY', shop: 'SHOP', settings: 'SETTINGS', level: 'LEVEL', levelN: 'LEVEL {0}', best: 'Best', score: 'SCORE',
    resume: 'RESUME', restart: 'RESTART', menu: 'MENU', paused: 'PAUSED', back: 'BACK',
    sound: 'Sound', vibration: 'Vibration', language: 'Language', on: 'On', off: 'Off', privacy: 'Privacy options',
    perfect: 'PERFECT!', great: 'GREAT!', good: 'DELIVERED!', combo: 'COMBO x{0}!', express: 'EXPRESS x2!', golden: 'GOLDEN MAIL!',
    parcel: 'PARCEL IN!', hiss: 'HISS!', miss: 'MISSED!', shut: 'WINDOW SHUT!', bank: 'BANK SHOT!', caught: 'CAUGHT IN LAUNDRY!',
    bonk: 'BONK!', lifeLost: '-1 LIFE',
    clear: 'LEVEL CLEAR!', over: 'SHIFT OVER!', next: 'NEXT LEVEL', retry: 'TRY AGAIN', earned: 'Stamps earned',
    doubleAd: 'Double the stamps', continueAd: 'Continue (+2 lives)', watchAd: 'Watch a short ad', accuracy: 'Accuracy', newBest: 'NEW BEST!',
    overReason: 'Three windows slammed shut on you. The street still waits for its mail!', adFail: 'No ad available right now',
    tut1: 'Pull back & release!', tut2: 'Lob it into the open window!', tutDone: 'Great! Beat the shutters!',
    new_wind: 'Wind is up! Watch the leaves.', new_line: 'New: Clotheslines!', new_cat: 'Careful: Window cats!',
    new_vip: 'Gold-framed EXPRESS windows!', new_parcel: 'Heavy parcels & iron shutters!', new_dbl: 'Double laundry, cat gang!',
    deliver: 'Deliver: {0}', hats: 'Hats', skins: 'Feathers', equip: 'WEAR', equipped: 'WORN', notEnough: 'Not enough stamps!', bought: 'Purchased!',
    hat_none: 'No hat', hat_cap: 'Postman Cap', hat_sun: 'Sunglasses', hat_fez: 'Fez', hat_beret: 'Painter Beret',
    hat_flower: 'Daisy Crown', hat_phones: 'Headphones', hat_crown: 'Golden Crown',
    skin_classic: 'Classic Grey', skin_white: 'White Dove', skin_brown: 'Cocoa', skin_pink: 'Pink Dream', skin_night: 'Night Blue', skin_gold: 'Golden Pigeon',
    t_morning: 'Morning', t_noon: 'Noon', t_golden: 'Afternoon', t_sunset: 'Sunset', t_evening: 'Evening', t_night: 'Night',
    wind: 'Wind', ready: 'READY?', go: 'DELIVER!',
  },
};
function T(key, ...args) {
  let s = (STR[save.lang] && STR[save.lang][key]) || STR.tr[key] || key;
  args.forEach((a, i) => { s = s.replace('{' + i + '}', a); });
  return s;
}

/* ---------------- canvas with high-DPI scaling ---------------- */
// Game logic runs in "logical" units: the view is always at least 420 wide and 640 tall.
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let DPR = 1, SC = 1, W = 420, H = 760;
const resizeHooks = [];
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  const cw = window.innerWidth, ch = window.innerHeight;
  cv.width = Math.round(cw * DPR);
  cv.height = Math.round(ch * DPR);
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  SC = Math.min(cw / 420, ch / 640);
  W = cw / SC;
  H = ch / SC;
  resizeHooks.forEach((f) => f());
}
window.addEventListener('resize', () => { clearTimeout(resize._t); resize._t = setTimeout(resize, 80); });

/** Makes an offscreen canvas sized for the current pixel ratio; draw on it in logical units. */
function makeLayer(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * SC * DPR));
  c.height = Math.max(1, Math.ceil(h * SC * DPR));
  const g = c.getContext('2d');
  g.setTransform(SC * DPR, 0, 0, SC * DPR, 0, 0);
  return { c, g };
}

/* ---------------- native bridge (Android WebView) ---------------- */
const AND = window.Android || null;
function vibrate(ms) {
  if (!save.vib) return;
  try { if (AND) AND.vibrate(ms | 0); else if (navigator.vibrate) navigator.vibrate(ms | 0); } catch (e) { /* ignore */ }
}
function setBanner(on) { try { if (AND) AND.setBanner(!!on); } catch (e) { /* ignore */ } }
