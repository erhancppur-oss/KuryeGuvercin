/* =====================================================================
 * 20_levels — difficulty curve, districts and time of day
 * ===================================================================== */

/** All tuning for one level. Level 10+ keeps growing slowly and then caps. */
function levelParams(L) {
  const d = Math.min(L, 18);
  return {
    quota: Math.min(5 + L, 16),
    maxTargets: L <= 2 ? 1 : L <= 12 ? 2 : 3,
    openTime: Math.max(5.4, 8.8 - (d - 1) * 0.24) + (L > 12 ? 2.2 : 0),
    gap: Math.max(0.4, 1.6 - d * 0.08),
    windAmp: L <= 2 ? 0 : L <= 5 ? 30 + (L - 3) * 16 : L <= 9 ? 85 + (L - 6) * 14 : 125 + Math.min(L - 10, 8) * 9,
    windShift: L <= 5 ? 5.5 : L <= 9 ? 4 : 3,
    lines: L <= 3 ? 0 : L <= 10 ? 1 : 2,
    cats: L <= 5 ? 0 : L <= 7 ? 1 : L <= 12 ? 2 : 3,
    multiCat: L >= 11,
    vip: L >= 6 ? 0.22 : 0,
    margin: Math.max(0, 16 - (L - 1) * 2),
    parcels: L >= 10,
    gold: L >= 2 ? 0.07 : 0,
    rollers: L >= 10 ? 0.4 : 0,
    curtains: L >= 3 ? 0.3 : 0.2,
  };
}

/** Message shown on the intro banner when a level brings something new. */
function levelNews(L) {
  return { 3: 'new_wind', 4: 'new_line', 6: 'new_cat', 7: 'new_vip', 10: 'new_parcel', 11: 'new_dbl' }[L] || null;
}

const DISTRICTS = ['Balat', 'Kuzguncuk', 'Moda', 'Cihangir', 'Galata', 'Karaköy', 'Beyoğlu', 'Fener'];
function districtOf(L) {
  if (L <= 2) return DISTRICTS[0];
  if (L <= 5) return DISTRICTS[1 + ((L - 3) >> 1)];
  if (L <= 9) return DISTRICTS[3 + ((L - 6) >> 1)];
  return DISTRICTS[5 + ((L - 10) % 3)];
}
function timeKeyOf(L) {
  return L <= 2 ? 't_morning' : L <= 5 ? 't_noon' : L <= 7 ? 't_golden' : L <= 9 ? 't_sunset' : L <= 11 ? 't_evening' : 't_night';
}
function levelLabel(L) { return districtOf(L) + ' · ' + T(timeKeyOf(L)); }

/* Sky keyframes: level → colours. night = how dark it is (window lights, street lamp). */
const SKY_KEYS = [
  { L: 1, top: [116, 190, 240], mid: [170, 214, 240], bot: [255, 232, 200], sun: [255, 246, 214], sunY: 0.55, tint: [255, 255, 255], tintA: 0, night: 0 },
  { L: 4, top: [74, 160, 232], mid: [140, 200, 240], bot: [214, 236, 248], sun: [255, 255, 236], sunY: 0.2, tint: [255, 255, 255], tintA: 0, night: 0 },
  { L: 6, top: [96, 150, 214], mid: [200, 190, 180], bot: [255, 204, 128], sun: [255, 222, 150], sunY: 0.5, tint: [255, 176, 90], tintA: 0.14, night: 0 },
  { L: 8, top: [84, 84, 160], mid: [236, 118, 100], bot: [255, 186, 104], sun: [255, 150, 80], sunY: 0.85, tint: [240, 110, 80], tintA: 0.22, night: 0.25 },
  { L: 10, top: [38, 40, 98], mid: [128, 68, 122], bot: [244, 132, 92], sun: [255, 120, 80], sunY: 1.05, tint: [70, 60, 140], tintA: 0.34, night: 0.7 },
  { L: 12, top: [16, 20, 54], mid: [44, 44, 96], bot: [104, 70, 116], sun: [240, 240, 255], sunY: 0.3, tint: [30, 34, 100], tintA: 0.46, night: 1 },
];
function skyFor(L) {
  const k = SKY_KEYS;
  if (L >= k[k.length - 1].L) return Object.assign({ moon: true }, k[k.length - 1]);
  for (let i = 0; i < k.length - 1; i++) {
    if (L >= k[i].L && L < k[i + 1].L) {
      const a = k[i], b = k[i + 1], t = (L - a.L) / (b.L - a.L);
      return {
        top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t), bot: mix(a.bot, b.bot, t), sun: mix(a.sun, b.sun, t),
        sunY: lerp(a.sunY, b.sunY, t), tint: mix(a.tint, b.tint, t), tintA: lerp(a.tintA, b.tintA, t), night: lerp(a.night, b.night, t), moon: false,
      };
    }
  }
  return k[0];
}

/* Facade palettes (pastel plaster, Balat brick, Galata stone...). */
const PALETTES = [
  { wall: [236, 132, 116], trim: [255, 236, 214], shutter: [62, 140, 110], brick: false },   // coral + green shutters
  { wall: [250, 206, 96], trim: [255, 246, 226], shutter: [52, 112, 170], brick: false },    // mustard + blue
  { wall: [126, 186, 172], trim: [248, 242, 226], shutter: [176, 84, 60], brick: false },    // mint + rust
  { wall: [176, 92, 70], trim: [232, 210, 180], shutter: [60, 110, 90], brick: true },       // Balat red brick
  { wall: [196, 168, 214], trim: [255, 246, 236], shutter: [92, 74, 140], brick: false },    // lilac
  { wall: [232, 214, 186], trim: [255, 252, 242], shutter: [120, 80, 50], brick: false },    // Galata stone
  { wall: [120, 160, 206], trim: [246, 244, 236], shutter: [210, 120, 60], brick: false },   // sky blue
  { wall: [206, 120, 84], trim: [246, 226, 196], shutter: [44, 84, 74], brick: true },       // terracotta brick
];
function paletteFor(L) { return PALETTES[(L * 5 + 3) % PALETTES.length]; }
