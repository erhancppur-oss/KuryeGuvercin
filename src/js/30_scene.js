/* =====================================================================
 * 30_scene — layout, pre-rendered sky + facade, window/resident/cat art
 * ===================================================================== */

const LAY = {};
function computeLayout() {
  LAY.cx = W / 2;
  LAY.colGap = Math.min(W * 0.31, 132);
  LAY.cols = [LAY.cx - LAY.colGap, LAY.cx, LAY.cx + LAY.colGap];
  LAY.roofY = Math.max(124, H * 0.155);
  LAY.streetY = H - 56;
  LAY.groundTop = LAY.streetY - 112;
  LAY.perch = { x: LAY.cx, y: LAY.streetY - 98 };
  const top = LAY.roofY + 24, bot = LAY.groundTop - 16;
  const R = clamp(Math.floor((bot - top) / 122), 3, 5);
  LAY.rowH = (bot - top) / R;
  LAY.rows = [];
  for (let r = 0; r < R; r++) LAY.rows.push(top + LAY.rowH * (r + 0.5));
  LAY.winW = Math.min(70, LAY.colGap * 0.54);
  LAY.winH = Math.min(88, LAY.rowH * 0.64);
  LAY.top = top; LAY.bot = bot;
}

/* ---------------- sky (gradient, sun/moon, stars, distant skyline) ---------------- */
let SKY = null, FACADE = null, SKYCFG = null, PAL = null;

function buildSky(L) {
  const s = skyFor(L);
  SKYCFG = s;
  const { c, g } = makeLayer(W, H);
  const gr = g.createLinearGradient(0, 0, 0, LAY.roofY + 60);
  gr.addColorStop(0, rgb(s.top)); gr.addColorStop(0.55, rgb(s.mid)); gr.addColorStop(1, rgb(s.bot));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // stars at night
  if (s.night > 0.5) {
    const r = mulberry(99);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(255,255,240,${(0.3 + r() * 0.6) * (s.night - 0.4)})`;
      g.fillRect(r() * W, r() * LAY.roofY * 0.9, 1.4, 1.4);
    }
  }
  // sun or moon with glow
  const sx = W * 0.78, sy = lerp(20, LAY.roofY + 20, s.sunY);
  const glow = g.createRadialGradient(sx, sy, 4, sx, sy, 120);
  glow.addColorStop(0, rgb(s.sun, 0.75)); glow.addColorStop(0.25, rgb(s.sun, 0.25)); glow.addColorStop(1, rgb(s.sun, 0));
  g.fillStyle = glow; g.fillRect(0, 0, W, LAY.roofY + 60);
  g.fillStyle = rgb(s.sun);
  g.beginPath(); g.arc(sx, sy, s.moon ? 15 : 22, 0, TAU); g.fill();
  if (s.moon) { g.fillStyle = rgb(s.top); g.beginPath(); g.arc(sx + 7, sy - 4, 13, 0, TAU); g.fill(); }
  // distant Istanbul-style skyline: domes, minarets, a round tower, far hills
  const base = LAY.roofY + 6;
  const far = mix(s.mid, s.top, 0.35), near = mix(far, [40, 40, 70], 0.25);
  g.fillStyle = rgb(far, 0.55);
  g.beginPath(); g.moveTo(0, base);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, base - 34 - Math.sin(x * 0.013 + L) * 10 - Math.sin(x * 0.041) * 5);
  g.lineTo(W, base); g.fill();
  g.fillStyle = rgb(near, 0.75);
  const r = mulberry(L * 31 + 7);
  const skyline = (x0) => {
    // mosque: big dome, half domes, two minarets
    const bw = 70 + r() * 30, by = base - 40;
    g.fillRect(x0 - bw / 2, by, bw, 40);
    g.beginPath(); g.arc(x0, by, bw * 0.32, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(x0 - bw * 0.34, by + 6, bw * 0.17, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(x0 + bw * 0.34, by + 6, bw * 0.17, Math.PI, 0); g.fill();
    g.fillRect(x0 - 1.5, by - bw * 0.32 - 10, 3, 10);
    for (const m of [-1, 1]) {
      const mx = x0 + m * (bw / 2 + 8);
      g.fillRect(mx - 3, by - 64, 6, 104);
      g.fillRect(mx - 5, by - 40, 10, 3);
      g.beginPath(); g.moveTo(mx - 3.5, by - 64); g.lineTo(mx, by - 84); g.lineTo(mx + 3.5, by - 64); g.fill();
    }
  };
  skyline(W * 0.24 + r() * 30);
  // round stone tower with a conical cap
  const tx = W * 0.62 + r() * 20;
  g.fillRect(tx - 11, base - 86, 22, 86);
  g.fillRect(tx - 14, base - 90, 28, 6);
  g.beginPath(); g.moveTo(tx - 13, base - 90); g.lineTo(tx, base - 118); g.lineTo(tx + 13, base - 90); g.fill();
  // row of small houses
  for (let x = -10; x < W + 20;) {
    const w = 26 + r() * 30, h = 14 + r() * 26;
    g.fillRect(x, base - h, w + 1, h);
    g.beginPath(); g.moveTo(x - 2, base - h); g.lineTo(x + w / 2, base - h - 9); g.lineTo(x + w + 2, base - h); g.fill();
    x += w;
  }
  if (s.night > 0.3) { // tiny far lights
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,214,140,${0.5 * s.night})`; g.fillRect(r() * W, base - 4 - r() * 26, 1.6, 1.6); }
  }
  SKY = c;
}

/* ---------------- facade (static parts) ---------------- */

/* ---------------- dynamic window art ---------------- */




/** Timer badge above a waiting window. */
function drawBadge(g, w, t) {
  const bx = w.x, by = w.y - LAY.winH / 2 - 22 + Math.sin(t * 4 + w.c) * 2;
  const frac = clamp(w.timer / w.total, 0, 1);
  const s = w.state === 'opening' ? easeOutBack(clamp(w.t / 0.3, 0, 1)) : 1;
  g.save(); g.translate(bx, by); g.scale(s, s);
  if (w.vip) {
    g.fillStyle = 'rgba(255,215,90,.35)';
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t; g.lineTo(Math.cos(a) * (i % 2 ? 14 : 24), Math.sin(a) * (i % 2 ? 14 : 24)); } g.fill();
  }
  g.fillStyle = w.vip ? '#ffcf3d' : '#fff6e6';
  g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-5, 11); g.lineTo(0, 20); g.lineTo(5, 11); g.fill();
  const col = frac > 0.5 ? '#3fbf6f' : frac > 0.25 ? '#ffb02e' : '#ff4a3a';
  g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
  // envelope icon (or box icon for parcel-only windows)
  g.fillStyle = '#fff'; g.strokeStyle = '#2a2238'; g.lineWidth = 1.4;
  g.fillRect(-7, -5, 14, 10); g.strokeRect(-7, -5, 14, 10);
  g.beginPath(); g.moveTo(-7, -5); g.lineTo(0, 1); g.lineTo(7, -5); g.stroke();
  if (w.vip) { g.fillStyle = '#2a2238'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText('x2', 0, -7.5); }
  g.restore();
}

/* ---------------- cats ---------------- */
const CAT_COLS = [[240, 150, 70], [90, 90, 100], [40, 38, 44], [230, 226, 220]];

function drawCat(g, cat, t) {
  if (cat.rise <= 0.01) return;
  const w = cat.win;
  const sillY = w.y + LAY.winH / 2;
  const n = cat.n;
  for (let i = 0; i < n; i++) {
    const off = n === 1 ? 0 : (i ? 14 : -14);
    drawCatOne(g, w.x + off, sillY, cat.rise, cat.state, t + i * 0.7, cat.cols[i], cat.dir * (n === 2 ? (i ? 1 : -1) : 1), cat.pawT);
  }
  if (cat.state === 'ready') {
    g.fillStyle = '#ff4a3a'; g.font = 'bold 16px Arial'; g.textAlign = 'center';
    g.fillText('!', w.x, sillY - 46 - Math.abs(Math.sin(t * 8)) * 4);
  }
}

/* ---------------- clothesline ---------------- */
function lineAt(ln, u) {
  return { x: lerp(ln.x0, ln.x1, u), y: ln.y + (ln.sag + ln.sway / 2) * 4 * u * (1 - u) };
}
