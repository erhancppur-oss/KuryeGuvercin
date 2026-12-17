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
function buildFacade(L, windows) {
  PAL = paletteFor(L);
  const s = SKYCFG;
  const r = mulberry(L * 977 + 13);
  const { c, g } = makeLayer(W, H);
  const wall = PAL.wall, trim = PAL.trim;
  const { roofY, groundTop, streetY, cx, colGap } = LAY;

  // terracotta roof behind the cornice, chimneys, antennas, dish
  g.fillStyle = rgb([170, 84, 56]);
  g.beginPath(); g.moveTo(-10, roofY - 10); g.lineTo(26, roofY - 46); g.lineTo(W - 26, roofY - 46); g.lineTo(W + 10, roofY - 10); g.fill();
  g.strokeStyle = 'rgba(90,30,20,.45)'; g.lineWidth = 1.2;
  for (let y = roofY - 42; y < roofY - 10; y += 7) {
    g.beginPath();
    for (let x = 0; x < W; x += 10) g.arc(x + ((y / 7) % 2) * 5, y, 5, 0, Math.PI);
    g.stroke();
  }
  LAY.chim = [W * 0.18 + r() * 30, W * 0.7 + r() * 30];
  for (const chx of LAY.chim) {
    g.fillStyle = rgb(shade(wall, -0.25)); g.fillRect(chx, roofY - 74, 18, 40);
    g.fillStyle = rgb(shade(trim, -0.1)); g.fillRect(chx - 3, roofY - 78, 24, 6);
  }
  g.strokeStyle = '#3b3442'; g.lineWidth = 1.6;
  const ax = W * 0.42;
  g.beginPath(); g.moveTo(ax, roofY - 44); g.lineTo(ax, roofY - 92);
  for (let i = 0; i < 4; i++) { g.moveTo(ax - 14 + i * 2, roofY - 86 + i * 6); g.lineTo(ax + 14 - i * 2, roofY - 86 + i * 6); }
  g.stroke();
  g.fillStyle = '#e8e8ea'; g.beginPath(); g.ellipse(W * 0.86, roofY - 52, 11, 13, -0.5, 0, TAU); g.fill();
  g.strokeStyle = '#8a8a96'; g.stroke();

  // wall
  g.fillStyle = rgb(wall);
  g.fillRect(0, roofY, W, groundTop - roofY);
  if (PAL.brick) {
    for (let y = roofY + 8; y < groundTop; y += 9) {
      const off = ((y / 9) | 0) % 2 ? 10 : 0;
      for (let x = -off; x < W; x += 20) {
        const v = (r() - 0.5) * 0.18;
        g.fillStyle = rgb(shade(wall, v));
        g.fillRect(x + 1, y + 1, 18, 7);
      }
    }
  } else {
    // plaster texture: soft blotches + speckles
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = roofY + r() * (groundTop - roofY), rr = 10 + r() * 40;
      const gg = g.createRadialGradient(x, y, 1, x, y, rr);
      const col = shade(wall, (r() - 0.5) * 0.16);
      gg.addColorStop(0, rgb(col, 0.5)); gg.addColorStop(1, rgb(col, 0));
      g.fillStyle = gg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(60,30,20,.07)';
      g.fillRect(r() * W, roofY + r() * (groundTop - roofY), 1.5, 1.5);
    }
    // a hairline crack or two
    g.strokeStyle = 'rgba(70,40,30,.25)'; g.lineWidth = 0.8;
    for (let k = 0; k < 2; k++) {
      let x = r() * W, y = roofY + 30 + r() * 200;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 10; y += 5 + r() * 6; g.lineTo(x, y); }
      g.stroke();
    }
  }
  // cornice with dentils
  g.fillStyle = rgb(trim); g.fillRect(0, roofY - 14, W, 22);
  g.fillStyle = rgb(shade(trim, -0.12)); g.fillRect(0, roofY + 4, W, 4);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, roofY + 8, W, 6);
  g.fillStyle = rgb(shade(trim, -0.06));
  for (let x = 2; x < W; x += 9) g.fillRect(x, roofY + 8, 5, 5);

  // floor mouldings
  for (let i = 1; i < LAY.rows.length; i++) {
    const y = LAY.top + LAY.rowH * i;
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y + 5, W, 5);
    g.fillStyle = rgb(trim); g.fillRect(0, y - 3, W, 8);
  }
  // pilasters with quoins
  for (const px of [cx - colGap * 1.5, cx + colGap * 1.5]) {
    if (px < -14 || px > W + 14) continue;
    g.fillStyle = rgb(shade(wall, 0.08)); g.fillRect(px - 12, roofY + 8, 24, groundTop - roofY - 8);
    for (let y = roofY + 10, k = 0; y < groundTop - 8; y += 16, k++) {
      g.fillStyle = rgb(trim, 0.85); g.fillRect(px - (k % 2 ? 12 : 9), y, k % 2 ? 24 : 18, 12);
    }
  }

  // window surrounds, sills, flower boxes, AC units
  const ww = LAY.winW, wh = LAY.winH;
  for (const w of windows) {
    const x0 = w.x - ww / 2, y0 = w.y - wh / 2;
    const arched = PAL.brick || (L % 3 === 0);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x0 - 6, y0 - 6, ww + 14, wh + 14);
    g.fillStyle = rgb(trim);
    if (arched) {
      g.beginPath(); g.moveTo(x0 - 8, w.y + wh / 2); g.lineTo(x0 - 8, y0 + 4);
      g.quadraticCurveTo(w.x, y0 - 22, x0 + ww + 8, y0 + 4); g.lineTo(x0 + ww + 8, w.y + wh / 2); g.fill();
      g.fillStyle = rgb(shade(trim, -0.15)); g.fillRect(w.x - 5, y0 - 12, 10, 10); // keystone
    } else {
      g.fillRect(x0 - 8, y0 - 8, ww + 16, wh + 12);
      g.fillStyle = rgb(shade(trim, -0.1)); g.fillRect(x0 - 12, y0 - 14, ww + 24, 7); // lintel
    }
    // dark reveal around the opening
    g.fillStyle = rgb(shade(wall, -0.45)); g.fillRect(x0 - 2, y0 - 2, ww + 4, wh + 2);
    // sill
    g.fillStyle = rgb(trim); g.fillRect(x0 - 11, y0 + wh, ww + 22, 7);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x0 - 9, y0 + wh + 7, ww + 18, 4);
    // rain stain under the sill
    const st = g.createLinearGradient(0, y0 + wh + 8, 0, y0 + wh + 40);
    st.addColorStop(0, 'rgba(50,30,20,.12)'); st.addColorStop(1, 'rgba(50,30,20,0)');
    g.fillStyle = st; g.fillRect(x0 - 4, y0 + wh + 8, ww + 8, 32);
    w.flowers = r() < 0.4;
    if (r() < 0.32) {
      const side = r() < 0.5 ? -1 : 1, axx = w.x + side * (ww / 2 + 26), ay = w.y + 8;
      if (axx > 8 && axx < W - 8) {
        g.fillStyle = '#dfe2e4'; g.fillRect(axx - 17, ay - 12, 34, 24);
        g.strokeStyle = '#9aa0a6'; g.lineWidth = 1; g.strokeRect(axx - 17, ay - 12, 34, 24);
        g.beginPath(); g.arc(axx + 5, ay, 8, 0, TAU); g.stroke();
        for (let i = -12; i < -2; i += 3) { g.beginPath(); g.moveTo(axx + i, ay - 8); g.lineTo(axx + i, ay + 8); g.stroke(); }
        g.strokeStyle = 'rgba(90,90,100,.5)'; g.beginPath(); g.moveTo(axx - 12, ay + 12); g.lineTo(axx - 12, ay + 40); g.stroke();
      }
    }
  }

  // ground floor: stone base, shop with awning, wooden door
  g.fillStyle = rgb(shade(trim, -0.22)); g.fillRect(0, groundTop, W, streetY - groundTop);
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
  for (let y = groundTop + 14; y < streetY; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = rgb(trim); g.fillRect(0, groundTop - 6, W, 10);
  // shop (left)
  const shx = LAY.cols[0] - 52, shw = 104, shy = groundTop + 26;
  g.fillStyle = '#2f3c48'; g.fillRect(shx, shy, shw, streetY - shy);
  const glass = g.createLinearGradient(shx, shy, shx + shw, streetY);
  glass.addColorStop(0, '#8fb9c9'); glass.addColorStop(1, '#4d7486');
  g.fillStyle = glass; g.fillRect(shx + 5, shy + 5, shw - 10, streetY - shy - 24);
  // goods on shelves: simit, tea glasses, fruit
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ['#d8953e', '#c5462e', '#f2c14e', '#6fa34a'][i % 4];
    g.beginPath(); g.arc(shx + 16 + i * 15, streetY - 32, 5.5, 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(shx + 10, shy + 8); g.lineTo(shx + 30, shy + 8); g.lineTo(shx + 12, streetY - 30); g.fill();
  // striped awning
  const aw = ['#e8673c', '#fff6e6'];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = aw[i % 2];
    g.beginPath(); g.moveTo(shx - 6 + i * 14.5, groundTop + 10); g.lineTo(shx - 6 + (i + 1) * 14.5, groundTop + 10);
    g.lineTo(shx - 10 + (i + 1) * 15, groundTop + 32); g.lineTo(shx - 10 + i * 15, groundTop + 32); g.fill();
  }
  for (let i = 0; i < 8; i++) { g.fillStyle = aw[i % 2]; g.beginPath(); g.arc(shx - 2.5 + i * 15, groundTop + 32, 7.5, 0, Math.PI); g.fill(); }
  // door (right)
  const dx = LAY.cols[2] - 24, dy = groundTop + 18;
  g.fillStyle = rgb(trim); g.fillRect(dx - 7, dy - 7, 62, streetY - dy + 7);
  g.fillStyle = '#6b3f26';
  g.beginPath(); g.moveTo(dx, streetY); g.lineTo(dx, dy + 20); g.quadraticCurveTo(dx + 24, dy - 8, dx + 48, dy + 20); g.lineTo(dx + 48, streetY); g.fill();
  g.strokeStyle = '#4a2a18'; g.lineWidth = 2; g.beginPath(); g.moveTo(dx + 24, dy + 8); g.lineTo(dx + 24, streetY); g.stroke();
  g.strokeRect(dx + 5, dy + 30, 14, 26); g.strokeRect(dx + 29, dy + 30, 14, 26);
  g.fillStyle = '#e0b84a'; g.beginPath(); g.arc(dx + 19, dy + 64, 2.5, 0, TAU); g.arc(dx + 29, dy + 64, 2.5, 0, TAU); g.fill();
  // blue house number plate
  g.fillStyle = '#1f4e9c'; g.fillRect(dx + 54, dy + 4, 22, 15);
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(dx + 55.5, dy + 5.5, 19, 12);
  g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(10 + ((L * 7) % 89)), dx + 65, dy + 12);

  // sidewalk + cobblestones
  g.fillStyle = '#b8aea4'; g.fillRect(0, streetY, W, 10);
  g.fillStyle = '#8c8279'; g.fillRect(0, streetY + 10, W, 3);
  g.fillStyle = '#6d655f'; g.fillRect(0, streetY + 13, W, H - streetY);
  for (let y = streetY + 16, k = 0; y < H + 10; y += 11, k++) {
    for (let x = (k % 2) * 9 - 9; x < W + 10; x += 18) {
      g.fillStyle = rgb(shade([130, 122, 114], (r() - 0.5) * 0.25));
      g.beginPath(); g.ellipse(x, y, 8, 4.6, 0, 0, TAU); g.fill();
    }
  }

  // cast-iron street lamp the pigeon perches on
  const p = LAY.perch;
  g.fillStyle = '#26232b';
  g.fillRect(p.x - 3.5, p.y + 42, 7, streetY - p.y - 42);
  g.fillRect(p.x - 9, streetY - 16, 18, 16);
  g.fillRect(p.x - 6, streetY - 24, 12, 8);
  g.beginPath(); g.moveTo(p.x - 12, p.y + 36); g.lineTo(p.x + 12, p.y + 36); g.lineTo(p.x + 5, p.y + 46); g.lineTo(p.x - 5, p.y + 46); g.fill();
  const lampLit = s.night > 0.2;
  g.fillStyle = lampLit ? '#ffe7a6' : 'rgba(220,235,240,.85)';
  g.beginPath(); g.moveTo(p.x - 14, p.y + 4); g.lineTo(p.x + 14, p.y + 4); g.lineTo(p.x + 10, p.y + 36); g.lineTo(p.x - 10, p.y + 36); g.fill();
  g.strokeStyle = '#26232b'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y + 4); g.lineTo(p.x, p.y + 36); g.stroke();
  g.fillStyle = '#26232b';
  g.beginPath(); g.moveTo(p.x - 20, p.y + 5); g.lineTo(p.x + 20, p.y + 5); g.lineTo(p.x + 12, p.y - 1); g.lineTo(p.x - 12, p.y - 1); g.fill();
  g.fillRect(p.x - 16, p.y - 2, 32, 3);

  // tint the whole facade for golden hour / evening (sky stays untouched)
  if (s.tintA > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rgb(s.tint, s.tintA);
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
  FACADE = c;
}

/* ---------------- dynamic window art ---------------- */
const RES_SHIRTS = [[226, 92, 92], [86, 150, 210], [250, 200, 80], [120, 190, 120], [190, 120, 200], [240, 150, 90]];
const SKIN = [[247, 208, 172], [232, 182, 140], [196, 140, 100], [252, 220, 190]];

function drawShutterPanel(g, hx, y0, h, w2, phi, dir, col, night, lit) {
  const ex = hx - dir * w2 * Math.cos(phi);
  const bulge = Math.sin(phi) * h * 0.08;
  const lightF = 0.75 + 0.25 * Math.abs(Math.cos(phi));
  const c = shade(col, (lightF - 1) * 1.2);
  g.fillStyle = rgb(c);
  g.beginPath(); g.moveTo(hx, y0); g.lineTo(ex, y0 - bulge); g.lineTo(ex, y0 + h + bulge); g.lineTo(hx, y0 + h); g.closePath(); g.fill();
  // louvres (warm light leaks through them at night)
  const n = Math.max(5, (h / 6) | 0);
  g.lineWidth = 1.6;
  g.strokeStyle = lit && night > 0.3 && phi > 2.6 ? `rgba(255,200,110,${0.55 * night})` : rgb(shade(c, -0.35), 0.8);
  g.beginPath();
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const ya = y0 + h * t, yb = y0 - bulge + (h + 2 * bulge) * t;
    const inA = hx + (ex - hx) * 0.12, inB = hx + (ex - hx) * 0.88;
    g.moveTo(inA, lerp(ya, yb, 0.12)); g.lineTo(inB, lerp(ya, yb, 0.88));
  }
  g.stroke();
  g.strokeStyle = rgb(shade(c, -0.45)); g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(hx, y0); g.lineTo(ex, y0 - bulge); g.lineTo(ex, y0 + h + bulge); g.lineTo(hx, y0 + h); g.closePath(); g.stroke();
}

function drawResident(g, x, sillY, kind, mood, t, hue) {
  const skin = SKIN[kind % SKIN.length];
  const shirt = RES_SHIRTS[hue % RES_SHIRTS.length];
  const bob = Math.sin(t * 3 + hue) * 1.2;
  const hy = sillY - 34 + bob;
  // body
  g.fillStyle = rgb(shirt);
  g.beginPath(); g.ellipse(x, sillY - 4, 20, 18, 0, Math.PI, 0); g.fill();
  // arms
  g.strokeStyle = rgb(skin); g.lineWidth = 5; g.lineCap = 'round';
  if (mood === 'happy') {
    const w = Math.sin(t * 14) * 4;
    g.beginPath(); g.moveTo(x - 14, sillY - 12); g.lineTo(x - 22, sillY - 36 + w); g.moveTo(x + 14, sillY - 12); g.lineTo(x + 22, sillY - 36 - w); g.stroke();
  } else if (mood === 'angry') {
    g.beginPath(); g.moveTo(x - 15, sillY - 6); g.lineTo(x + 8, sillY - 10); g.moveTo(x + 15, sillY - 6); g.lineTo(x - 8, sillY - 12); g.stroke();
  } else {
    const wv = Math.sin(t * 9 + hue) * 0.5;
    g.beginPath(); g.moveTo(x + 14, sillY - 12); g.lineTo(x + 24 + wv * 6, sillY - 36); g.stroke();
    g.fillStyle = rgb(skin); g.beginPath(); g.arc(x + 24 + wv * 6, sillY - 39, 4.5, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(x - 14, sillY - 8); g.lineTo(x - 18, sillY + 1); g.stroke();
  }
  // head
  g.fillStyle = rgb(skin); g.beginPath(); g.arc(x, hy, 12, 0, TAU); g.fill();
  // hair / headwear per resident type
  if (kind === 0) { // teyze: floral headscarf
    g.fillStyle = rgb(shade(shirt, 0.3));
    g.beginPath(); g.arc(x, hy - 1, 14, Math.PI * 0.92, Math.PI * 2.08); g.lineTo(x + 10, hy + 13); g.lineTo(x - 10, hy + 13); g.closePath(); g.fill();
    g.fillStyle = rgb(skin); g.beginPath(); g.ellipse(x, hy + 2, 9, 10, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 9 + i * 6, hy - 8 + (i % 2) * 3, 1.4, 0, TAU); g.fill(); }
  } else if (kind === 1) { // amca: bald, grey moustache
    g.fillStyle = '#9a9a9a'; g.fillRect(x - 12, hy - 3, 3, 6); g.fillRect(x + 9, hy - 3, 3, 6);
    g.fillStyle = '#6c6c6c'; g.beginPath(); g.ellipse(x, hy + 4.5, 6, 2.4, 0, 0, TAU); g.fill();
  } else if (kind === 2) { // kid: messy hair
    g.fillStyle = '#3a2618';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x - 10 + i * 4, hy - 9 - (i % 2) * 2, 4.5, 0, TAU); g.fill(); }
  } else if (kind === 3) { // student: ponytail
    g.fillStyle = '#2b1b14';
    g.beginPath(); g.arc(x, hy - 2, 12.5, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(x + 14, hy - 2, 4, 9, 0.5, 0, TAU); g.fill();
  } else { // dede: grey hair + glasses
    g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(x - 10, hy - 4, 4, 0, TAU); g.arc(x + 10, hy - 4, 4, 0, TAU); g.fill();
  }
  // face
  g.fillStyle = '#2a2238'; g.strokeStyle = '#2a2238'; g.lineWidth = 1.6;
  if (mood === 'happy') {
    g.beginPath(); g.arc(x - 4.5, hy - 1, 2.4, Math.PI, 0); g.arc(x + 4.5, hy - 1, 2.4, Math.PI, 0); g.stroke();
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x, hy + 4, 4.5, 0, Math.PI); g.fill();
    g.fillStyle = 'rgba(240,110,110,.5)'; g.beginPath(); g.arc(x - 8, hy + 3, 2.6, 0, TAU); g.arc(x + 8, hy + 3, 2.6, 0, TAU); g.fill();
  } else if (mood === 'angry') {
    g.beginPath(); g.moveTo(x - 7, hy - 6); g.lineTo(x - 2, hy - 3); g.moveTo(x + 7, hy - 6); g.lineTo(x + 2, hy - 3); g.stroke();
    g.beginPath(); g.arc(x - 4.5, hy - 0.5, 1.6, 0, TAU); g.arc(x + 4.5, hy - 0.5, 1.6, 0, TAU); g.fill();
    g.beginPath(); g.arc(x, hy + 8, 4, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.fillStyle = 'rgba(230,60,60,.35)'; g.beginPath(); g.arc(x, hy, 12, 0, TAU); g.fill();
  } else {
    g.beginPath(); g.arc(x - 4.5, hy - 1, 1.8, 0, TAU); g.arc(x + 4.5, hy - 1, 1.8, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(x, hy + 5, 2.2, 2.8 + Math.sin(t * 6) * 0.8, 0, 0, TAU); g.fill();
  }
  if (kind === 4) { g.lineWidth = 1.2; g.beginPath(); g.arc(x - 4.5, hy - 1, 3.6, 0, TAU); g.arc(x + 4.5, hy - 1, 3.6, 0, TAU); g.stroke(); }
}

/** One window: interior, resident, shutters / curtains / iron roller, night light. */
function drawWindowDyn(g, w, t, night) {
  const ww = LAY.winW, wh = LAY.winH;
  const x0 = w.x - ww / 2, y0 = w.y - wh / 2;
  let c = w.closure;
  let shake = 0;
  if (w.state === 'warn') { shake = Math.sin(t * 55) * 1.6; c = Math.max(c, 0.1 + 0.08 * Math.sin(t * 22)); }
  const litNow = (w.lit && night > 0.25) || w.state !== 'closed';
  // interior
  if (c < 0.999 || w.kind === 'curtain' || litNow) {
    const ig = g.createLinearGradient(0, y0, 0, y0 + wh);
    if (litNow && night > 0.25) { ig.addColorStop(0, '#ffd890'); ig.addColorStop(1, '#e8963e'); }
    else if (w.state !== 'closed') { ig.addColorStop(0, '#8a6a58'); ig.addColorStop(1, '#4a3530'); }
    else { ig.addColorStop(0, '#3e3440'); ig.addColorStop(1, '#2a2230'); }
    g.fillStyle = ig; g.fillRect(x0, y0, ww, wh);
    if (w.state !== 'closed') {
      // a framed picture and a hanging lamp inside the room
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0 + ww * 0.62, y0 + 10, 14, 11);
      g.fillStyle = w.vip ? '#ffd76a' : '#f6efe0'; g.fillRect(x0 + ww * 0.62 + 2, y0 + 12, 10, 7);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + ww * 0.25, y0); g.lineTo(x0 + ww * 0.25, y0 + 12); g.stroke();
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x0 + ww * 0.25, y0 + 15, 4, 0, TAU); g.fill();
      if (w.res && c < 0.95) {
        g.save(); g.beginPath(); g.rect(x0, y0, ww, wh); g.clip();
        drawResident(g, w.x + (w.resOff || 0), y0 + wh + 2, w.res.kind, w.mood, t, w.res.hue);
        g.restore();
      }
    }
  }
  // shutters / curtains / roller
  if (w.kind === 'shutter') {
    const phi = Math.PI * c;
    drawShutterPanel(g, x0 + shake, y0, wh, ww / 2, phi, 1, PAL.shutter, night, w.lit);
    drawShutterPanel(g, x0 + ww + shake, y0, wh, ww / 2, phi, -1, PAL.shutter, night, w.lit);
  } else if (w.kind === 'curtain') {
    const cc = Math.max(c, 0.2);
    const fab = w.fabric;
    for (const side of [-1, 1]) {
      const cw = ww / 2 * cc;
      const outer = side < 0 ? x0 : x0 + ww, inner = outer - side * cw;
      g.fillStyle = rgb(fab);
      g.beginPath(); g.moveTo(outer, y0); g.lineTo(inner, y0);
      if (c < 0.5) g.quadraticCurveTo(outer - side * cw * 0.1, y0 + wh * 0.55, inner, y0 + wh);
      else g.lineTo(inner + shake, y0 + wh);
      g.lineTo(outer, y0 + wh); g.closePath(); g.fill();
      g.strokeStyle = rgb(shade(fab, -0.2), 0.7); g.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) { const fx = lerp(outer, inner, k / 4); g.beginPath(); g.moveTo(fx, y0); g.lineTo(lerp(outer, inner, k / 4 * (c < 0.5 ? 0.7 : 1)) + shake, y0 + wh); g.stroke(); }
      if (c < 0.5) { g.fillStyle = '#c49a6c'; g.fillRect(outer - side * cw * 0.15 - 2, y0 + wh * 0.55 - 2, 4, 5); }
    }
    // glass + frame cross fades in as the casement closes
    if (c > 0.05) {
      g.strokeStyle = rgb(PAL.trim, c); g.lineWidth = 3;
      g.strokeRect(x0 + 1.5, y0 + 1.5, ww - 3, wh - 3);
      g.beginPath(); g.moveTo(w.x, y0); g.lineTo(w.x, y0 + wh); g.moveTo(x0, y0 + wh * 0.4); g.lineTo(x0 + ww, y0 + wh * 0.4); g.stroke();
      g.fillStyle = `rgba(255,255,255,${0.18 * c})`;
      g.beginPath(); g.moveTo(x0 + 6, y0 + wh - 6); g.lineTo(x0 + 18, y0 + wh - 6); g.lineTo(x0 + ww - 6, y0 + 10); g.lineTo(x0 + ww - 6, y0 + 4); g.fill();
    }
    g.fillStyle = '#7a5a3a'; g.fillRect(x0 - 3, y0 - 3, ww + 6, 3);
  } else { // iron roller shutter
    g.fillStyle = '#5c6068'; g.fillRect(x0 - 3, y0 - 2, ww + 6, 9);
    const rh = (wh - 7) * c;
    if (rh > 0.5) {
      g.fillStyle = '#8b9099'; g.fillRect(x0, y0 + 7, ww, rh);
      g.strokeStyle = '#5e636c'; g.lineWidth = 1.2;
      for (let y = y0 + 11; y < y0 + 7 + rh; y += 5) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + ww, y); g.stroke(); }
      g.fillStyle = '#4a4e55'; g.fillRect(x0, y0 + 5 + rh, ww, 3);
    }
  }
  // flower box in front of the sill
  if (w.flowers) {
    const fy = y0 + wh;
    g.fillStyle = '#a8553a'; g.fillRect(x0 + 4, fy - 6, ww - 8, 10);
    g.fillStyle = '#4f8a3c';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x0 + 9 + i * (ww - 18) / 5, fy - 9, 4, 6, (i % 2 - 0.5) * 0.6, 0, TAU); g.fill(); }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#e2403a', '#ff7aa8', '#ffffff', '#ffcf3d'][(i + w.c) % 4];
      g.beginPath(); g.arc(x0 + 12 + i * (ww - 24) / 4, fy - 13 + (i % 2) * 3, 3.6, 0, TAU); g.fill();
    }
  }
}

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
function drawCatOne(g, x, sillY, rise, pose, t, col, dir, pawT) {
  const hy = sillY - 4 - rise * 20;
  const c = rgb(col), dk = rgb(shade(col, -0.3));
  // body behind the sill line
  g.save(); g.beginPath(); g.rect(x - 40, sillY - 80, 80, 80); g.clip();
  g.fillStyle = c; g.beginPath(); g.ellipse(x, hy + 20, 15, 16, 0, 0, TAU); g.fill();
  g.restore();
  // ears
  const wig = pose === 'ready' ? Math.sin(t * 18) * 0.12 : 0;
  g.fillStyle = c;
  for (const s of [-1, 1]) {
    g.save(); g.translate(x + s * 8, hy - 8); g.rotate(s * (0.3 + wig));
    g.beginPath(); g.moveTo(-5, 2); g.lineTo(0, -12); g.lineTo(5, 2); g.fill();
    g.fillStyle = '#f4a0a8'; g.beginPath(); g.moveTo(-2.5, 0); g.lineTo(0, -7); g.lineTo(2.5, 0); g.fill();
    g.restore(); g.fillStyle = c;
  }
  g.beginPath(); g.ellipse(x, hy, 15, 13, 0, 0, TAU); g.fill();
  if (col[0] > 200 && col[1] < 170) { // tabby stripes
    g.strokeStyle = dk; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - 4, hy - 12); g.lineTo(x - 3, hy - 6); g.moveTo(x + 4, hy - 12); g.lineTo(x + 3, hy - 6); g.moveTo(x, hy - 13); g.lineTo(x, hy - 7); g.stroke();
  }
  // muzzle + eyes
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x, hy + 5, 7, 4.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#f07a8a'; g.beginPath(); g.moveTo(x - 2, hy + 2); g.lineTo(x + 2, hy + 2); g.lineTo(x, hy + 4); g.fill();
  if (pose === 'smug') {
    g.strokeStyle = '#2a2238'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(x - 5.5, hy - 2, 3, Math.PI * 1.1, Math.PI * 1.9); g.arc(x + 5.5, hy - 2, 3, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  } else {
    const narrow = pose === 'ready' || pose === 'swipe';
    g.fillStyle = '#d7f05a';
    g.beginPath(); g.ellipse(x - 5.5, hy - 2, 3.6, narrow ? 2.2 : 3.6, narrow ? -0.25 : 0, 0, TAU); g.ellipse(x + 5.5, hy - 2, 3.6, narrow ? 2.2 : 3.6, narrow ? 0.25 : 0, 0, TAU); g.fill();
    g.fillStyle = '#111';
    g.beginPath(); g.ellipse(x - 5.5 + dir * 1, hy - 2, 1, narrow ? 2 : 3, 0, 0, TAU); g.ellipse(x + 5.5 + dir * 1, hy - 2, 1, narrow ? 2 : 3, 0, 0, TAU); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(x - 6, hy + 5); g.lineTo(x - 17, hy + 3); g.moveTo(x - 6, hy + 6); g.lineTo(x - 17, hy + 8); g.moveTo(x + 6, hy + 5); g.lineTo(x + 17, hy + 3); g.moveTo(x + 6, hy + 6); g.lineTo(x + 17, hy + 8); g.stroke();
  // paw: raised and wiggling when ready, a full swipe arc when swatting
  if (pose === 'ready' || pose === 'swipe') {
    let px, py;
    if (pose === 'swipe') { const a = lerp(-1.2, 0.6, pawT); px = x + dir * (14 + Math.cos(a) * 26); py = hy + Math.sin(a) * 26; }
    else { px = x + dir * 18 + Math.sin(t * 16) * 2; py = hy - 10 + Math.cos(t * 16) * 2; }
    g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + dir * 9, hy + 12); g.lineTo(px, py); g.stroke();
    g.fillStyle = c; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill();
    g.fillStyle = '#f4a0a8'; g.beginPath(); g.arc(px, py + 1, 2, 0, TAU); g.fill();
    if (pose === 'swipe') {
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
      g.beginPath(); g.arc(x + dir * 14, hy, 30, dir > 0 ? -1.3 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 1.3); g.stroke();
    }
  }
}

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
function drawLine(g, ln, t) {
  g.strokeStyle = 'rgba(250,250,245,.9)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(ln.x0, ln.y);
  g.quadraticCurveTo((ln.x0 + ln.x1) / 2, ln.y + ln.sag * 2 + ln.sway, ln.x1, ln.y); g.stroke();
  for (const it of ln.items) {
    const a = lineAt(ln, it.u);
    g.save(); g.translate(a.x, a.y); g.rotate(it.ang);
    g.fillStyle = rgb(it.col); g.strokeStyle = rgb(shade(it.col, -0.3)); g.lineWidth = 1.2;
    const w = it.w, h = it.h;
    g.beginPath();
    if (it.type === 'shirt') {
      g.moveTo(-w / 2, 0); g.lineTo(-w / 2 - 9, 9); g.lineTo(-w / 2 - 4, 15); g.lineTo(-w / 2 + 2, 11); g.lineTo(-w / 2 + 2, h);
      g.lineTo(w / 2 - 2, h); g.lineTo(w / 2 - 2, 11); g.lineTo(w / 2 + 4, 15); g.lineTo(w / 2 + 9, 9); g.lineTo(w / 2, 0);
      g.lineTo(5, 0); g.quadraticCurveTo(0, 6, -5, 0);
    } else if (it.type === 'pants') {
      g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2 + 2, h); g.lineTo(3, h); g.lineTo(0, h * 0.35); g.lineTo(-3, h); g.lineTo(-w / 2 - 2, h);
    } else if (it.type === 'sock') {
      g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2, h - 6); g.lineTo(w / 2 + 7, h - 2); g.lineTo(w / 2 + 6, h + 3); g.lineTo(-w / 2, h + 2);
    } else { // sheet with a wavy hem
      g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0);
      for (let k = 0; k <= 6; k++) g.lineTo(w / 2 - k * w / 6, h + Math.sin(t * 5 + k + it.u * 9) * 2.5);
    }
    g.closePath(); g.fill(); g.stroke();
    if (it.type === 'sheet') {
      g.strokeStyle = rgb(shade(it.col, 0.35), 0.6); g.lineWidth = 3;
      for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(-w / 2 + 3, h * k / 3); g.lineTo(w / 2 - 3, h * k / 3); g.stroke(); }
    }
    if (it.type === 'shirt' && it.stripe) {
      g.strokeStyle = rgb(shade(it.col, 0.45), 0.8); g.lineWidth = 2.5;
      for (let y = 8; y < h; y += 7) { g.beginPath(); g.moveTo(-w / 2 + 3, y); g.lineTo(w / 2 - 3, y); g.stroke(); }
    }
    // pegs
    g.fillStyle = '#c49a6c';
    g.fillRect(-w / 2 + 1, -4, 3, 8); g.fillRect(w / 2 - 4, -4, 3, 8);
    g.restore();
  }
}
function lineAt(ln, u) {
  return { x: lerp(ln.x0, ln.x1, u), y: ln.y + (ln.sag + ln.sway / 2) * 4 * u * (1 - u) };
}
