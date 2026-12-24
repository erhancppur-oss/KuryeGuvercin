/* =====================================================================
 * 45_art — everything you see is a path-traced 3D sprite (src/img, made
 * with _kit/assets/pigeon.js). 1 model unit = 10 game px.
 * ===================================================================== */
const ART = ['wall_brick', 'wall_plaster', 'frame_rect', 'frame_arch', 'shutter', 'roller', 'curtain', 'room', 'room_lit', 'roof', 'cornice', 'chimney', 'flowers', 'acunit', 'lamp_off', 'lamp_on', 'shop', 'door', 'street',
  'cl_shirt', 'cl_sheet', 'cl_pants', 'cl_sock', 'mail_env', 'mail_gold', 'mail_parcel']
  .concat(Object.keys(HATS).filter((h) => h !== 'none').map((h) => 'hat_' + h))
  .concat(...Object.keys(SKINS).map((k) => ['pig_body_' + k, 'pig_wing_' + k, `pig_head_${k}_n`, `pig_head_${k}_c`, `pig_head_${k}_w`]))
  .concat(...[0, 1, 2, 3, 4].map((k) => ['wait', 'happy', 'angry'].map((m) => `res${k}_${m}`)))
  .concat(...[0, 1, 2, 3].map((k) => [`cat${k}_n`, `cat${k}_r`, `cat${k}_s`, 'paw' + k]));
/** Model-space blit: sprite centre (cx, cy up) and size in model units, origin = current transform. */
const put = (g, n, cx, cy, w, h) => Img.at(g, n, cx * 10, -cy * 10, w * 10, h * 10);
const drop = (g, a, blur, dx, dy) => { const k = SC * DPR; g.shadowColor = `rgba(26,12,30,${a})`; g.shadowBlur = blur * k; g.shadowOffsetX = dx * k; g.shadowOffsetY = dy * k; };
const nodrop = (g) => { g.shadowColor = 'transparent'; };

/* ---------------- facade ---------------- */
function buildFacade(L, windows) {
  PAL = paletteFor(L);
  const s = SKYCFG, r = mulberry(L * 977 + 13);
  const { c, g } = makeLayer(W, H);
  g.imageSmoothingQuality = 'high';
  const wall = PAL.wall, trim = PAL.trim, lit = (col) => shade(col, 0.22);
  const { roofY, groundTop, streetY, cx, colGap } = LAY, u = W / 390;
  // roof, chimneys, antenna
  LAY.chim = [W * 0.18 + r() * 30, W * 0.7 + r() * 30];
  for (const chx of LAY.chim) Img.at(g, 'chimney', chx + 9, roofY - 58, 30, 54);
  g.strokeStyle = '#2c2832'; g.lineWidth = 1.5;
  const ax = W * 0.42;
  g.beginPath(); g.moveTo(ax, roofY - 40); g.lineTo(ax, roofY - 92);
  for (let i = 0; i < 4; i++) { g.moveTo(ax - 14 + i * 2, roofY - 86 + i * 6); g.lineTo(ax + 14 - i * 2, roofY - 86 + i * 6); }
  g.stroke();
  Img.at(g, 'roof', cx, roofY - 26 * u, W * 1.02, 50 * u);
  // wall
  const wi = Img.tint(PAL.brick ? 'wall_brick' : 'wall_plaster', lit(wall));
  if (wi) { const h = groundTop - roofY, k = Math.max(W / wi.width, h / wi.height), sw = W / k, sh = h / k; g.drawImage(wi, (wi.width - sw) * r(), (wi.height - sh) * r(), sw, sh, 0, roofY, W, h); }
  else { g.fillStyle = rgb(wall); g.fillRect(0, roofY, W, groundTop - roofY); }
  // corner pilasters
  for (const px of [cx - colGap * 1.5, cx + colGap * 1.5]) {
    if (px < -14 || px > W + 14) continue;
    const wp = Img.tint('wall_plaster', lit(trim)); drop(g, .4, 6, 4, 2);
    for (let y = roofY + 10, k = 0; y < groundTop - 8; y += 17, k++) { const w2 = k % 2 ? 25 : 18; if (wp) g.drawImage(wp, (k * 37) % 300, (k * 83) % 700, 90, 60, px - w2 / 2, y, w2, 15); g.fillStyle = 'rgba(255,255,255,.22)'; nodrop(g); g.fillRect(px - w2 / 2, y, w2, 1.2); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(px - w2 / 2, y + 13.6, w2, 1.4); drop(g, .4, 6, 4, 2); }
    nodrop(g);
  }
  // cornice, floor mouldings
  const co = Img.tint('cornice', lit(trim));
  drop(g, .5, 9, 3, 8); Img.at(g, co, cx, roofY, W * 1.01, 36 * u);
  drop(g, .4, 5, 2, 5); for (let i = 1; i < LAY.rows.length; i++) Img.at(g, co, cx, LAY.top + LAY.rowH * i + 2, W * 1.01, 15);
  nodrop(g);
  // window surrounds, stains, AC units
  const ww = LAY.winW, wh = LAY.winH, fr = Img.tint(PAL.brick || (L % 3 === 0) ? 'frame_arch' : 'frame_rect', lit(trim));
  for (const w of windows) {
    const y1 = w.y + wh / 2 + 8, st = g.createLinearGradient(0, y1, 0, y1 + 34);
    st.addColorStop(0, 'rgba(50,30,20,.22)'); st.addColorStop(1, 'rgba(50,30,20,0)'); g.fillStyle = st; g.fillRect(w.x - ww / 2 - 4, y1, ww + 8, 34);
    drop(g, .5, 9, 5, 7); if (fr) g.drawImage(fr, w.x - ww * 6 / 7, w.y - 7.4 * wh / 8.8, ww * 12 / 7, 14 * wh / 8.8); nodrop(g);
    w.flowers = r() < 0.4;
    if (r() < 0.32) {
      const side = r() < 0.5 ? -1 : 1, axx = w.x + side * (ww / 2 + 28), ay = w.y + 8;
      if (axx > 8 && axx < W - 8) { drop(g, .5, 6, 4, 6); Img.at(g, 'acunit', axx, ay, 38, 28); nodrop(g); g.strokeStyle = 'rgba(225,225,220,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(axx - 12, ay + 12); g.quadraticCurveTo(axx - 13, ay + 26, axx - 12, ay + 44); g.stroke(); }
    }
  }
  // ground floor: rusticated stone, shop, door
  const base = Img.tint('wall_plaster', shade(trim, -0.05));
  if (base) for (let y = groundTop, k = 0; y < streetY; y += 19, k++) for (let x = -(k % 2) * 28; x < W; x += 56) { g.drawImage(base, (x * 3 + k * 91 + 200) % 380, (k * 143) % 800, 150, 56, x, y, 55, 18); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, 55, 1.2); g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(x, y + 17.6, 56, 1.8); g.fillRect(x + 54.4, y, 1.6, 18); }
  drop(g, .5, 7, 2, 6); Img.at(g, co, cx, groundTop, W * 1.01, 24); drop(g, .5, 9, 5, 6);
  Img.at(g, 'shop', LAY.cols[0], streetY - 47, 130, 96);
  Img.at(g, 'door', LAY.cols[2], streetY - 53, 84, 108); nodrop(g);
  const dx = LAY.cols[2] + 40, dy = groundTop + 30;
  g.fillStyle = '#1c448c'; drop(g, .5, 3, 1, 2); g.beginPath(); g.roundRect ? g.roundRect(dx, dy, 23, 15, 3) : g.rect(dx, dy, 23, 15); g.fill(); nodrop(g);
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(dx + 1.8, dy + 1.8, 19.4, 11.4);
  g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(10 + ((L * 7) % 89)), dx + 11.5, dy + 8);
  // light falling over the building, contact shadow at the street
  let lg = g.createLinearGradient(0, roofY, W * .5, streetY); lg.addColorStop(0, 'rgba(255,240,205,.16)'); lg.addColorStop(.5, 'rgba(255,240,205,0)'); lg.addColorStop(1, 'rgba(30,15,45,.26)'); g.fillStyle = lg; g.fillRect(0, roofY + 10, W, streetY - roofY - 10);
  lg = g.createLinearGradient(0, streetY - 16, 0, streetY); lg.addColorStop(0, 'rgba(20,10,20,0)'); lg.addColorStop(1, 'rgba(20,10,20,.5)'); g.fillStyle = lg; g.fillRect(0, streetY - 16, W, 16);
  g.fillStyle = '#5d5650'; g.fillRect(0, streetY - 1, W, H - streetY + 2);
  Img.at(g, 'street', cx, streetY + 29 * u - 2, W * 1.02, 60 * u);
  // cast-iron lamp the pigeon perches on
  const p = LAY.perch, on = s.night > 0.2;
  g.fillStyle = 'rgba(10,5,15,.42)'; g.beginPath(); g.ellipse(p.x + 7, streetY + 9, 21, 5, 0, 0, TAU); g.fill();
  Img.at(g, on ? 'lamp_on' : 'lamp_off', p.x, p.y + 54, 50, 116);
  if (s.tintA > 0) {
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgb(s.tint, s.tintA * .85); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    if (on) Img.at(g, 'lamp_on', p.x, p.y + 54, 50, 116);
  }
  FACADE = c;
}

/* ---------------- windows ---------------- */
/** A leaf turning on its hinge: the sprite is squeezed and sheared strip by strip. */
function drawLeaf(g, im, hx, y0, h, w2, phi, dir, night) {
  if (!im) return;
  const c = Math.cos(phi), ex = hx - dir * w2 * c, bulge = Math.sin(phi) * h * 0.08, N = 6, sw = im.width / N;
  const flip = dir > 0 ? 1 : -1;
  for (let i = 0; i < N; i++) {
    const a = lerp(hx, ex, i / N), b = lerp(hx, ex, (i + 1) / N), bl = bulge * (i + .5) / N;
    const si = flip > 0 ? im.width - (i + 1) * sw : i * sw, x = Math.min(a, b), wd = Math.abs(b - a) + .6;
    g.save(); if ((c > 0) === (dir > 0) ? false : false) g.scale(1, 1); g.drawImage(im, si, 0, sw, im.height, x, y0 - bl, wd, h + bl * 2); g.restore();
  }
  const k = 1 - Math.abs(c); if (k > .02) { g.fillStyle = `rgba(20,10,25,${k * .5})`; g.beginPath(); g.moveTo(hx, y0); g.lineTo(ex, y0 - bulge); g.lineTo(ex, y0 + h + bulge); g.lineTo(hx, y0 + h); g.fill(); }
}
function drawResident(g, x, sillY, kind, mood, t, hue) {
  const n = `res${kind % 5}_${mood === 'happy' || mood === 'angry' ? mood : 'wait'}`;
  const hop = mood === 'happy' ? -Math.abs(Math.sin(t * 9)) * 5 : Math.sin(t * 3 + hue) * 1.2, lean = mood === 'angry' ? Math.sin(t * 26) * .025 : Math.sin(t * (mood === 'happy' ? 9 : 4) + hue) * .045;
  g.save(); g.translate(x, sillY + 2 + hop); g.rotate(lean); put(g, n, 0, 2.75, 6.4, 6); g.restore();
}
/** One window: room, resident, shutters / curtains / iron roller, night light. */
function drawWindowDyn(g, w, t, night) {
  const ww = LAY.winW, wh = LAY.winH, x0 = w.x - ww / 2, y0 = w.y - wh / 2;
  let c = w.closure, shake = 0;
  if (w.state === 'warn') { shake = Math.sin(t * 55) * 1.6; c = Math.max(c, 0.1 + 0.08 * Math.sin(t * 22)); }
  const litNow = (w.lit && night > 0.25) || w.state !== 'closed';
  if (c < 0.999 || w.kind === 'curtain' || litNow) {
    const room = Img.get(litNow && night > .25 ? 'room_lit' : 'room');
    if (room) g.drawImage(room, x0, y0, ww, wh);
    if (w.state === 'closed' && !(litNow && night > .25)) { g.fillStyle = 'rgba(14,10,24,.55)'; g.fillRect(x0, y0, ww, wh); }
    if (w.state !== 'closed' && w.res && c < 0.95) { g.save(); g.beginPath(); g.rect(x0, y0 - 6, ww, wh + 6); g.clip(); drawResident(g, w.x + (w.resOff || 0), y0 + wh + 2, w.res.kind, w.mood, t, w.res.hue); g.restore(); }
    // depth: the wall thickness shades the room
    let sh = g.createLinearGradient(0, y0, 0, y0 + 16); sh.addColorStop(0, 'rgba(10,5,18,.62)'); sh.addColorStop(1, 'rgba(10,5,18,0)'); g.fillStyle = sh; g.fillRect(x0, y0, ww, 16);
    sh = g.createLinearGradient(x0, 0, x0 + 10, 0); sh.addColorStop(0, 'rgba(10,5,18,.5)'); sh.addColorStop(1, 'rgba(10,5,18,0)'); g.fillStyle = sh; g.fillRect(x0, y0, 10, wh);
  }
  if (w.kind === 'shutter') {
    const phi = Math.PI * c, im = Img.tint('shutter', shade(PAL.shutter, .25));
    drawLeaf(g, im, x0 + shake, y0, wh, ww / 2, phi, 1, night);
    drawLeaf(g, im, x0 + ww + shake, y0, wh, ww / 2, phi, -1, night);
    if (w.lit && night > .3 && c > .85) { g.strokeStyle = `rgba(255,196,100,${.6 * night})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w.x + shake, y0 + 3); g.lineTo(w.x + shake, y0 + wh - 3); g.stroke(); }
  } else if (w.kind === 'curtain') {
    const im = Img.tint('curtain', shade(w.fabric, .12)), cw = ww / 2 * Math.max(c, 0.22);
    if (im) for (const side of [-1, 1]) {
      const N = 8, sh = im.height / N; // gathered by a tie when open
      for (let i = 0; i < N; i++) { const v = (i + .5) / N, tie = c < .5 ? 1 - .5 * Math.exp(-Math.pow((v - .56) / .16, 2)) : 1, q = cw * tie, sx = shake * v; g.drawImage(im, 0, i * sh, im.width, sh, side < 0 ? x0 + sx : x0 + ww - q + sx, y0 + i * wh / N, q, wh / N + .6); }
    }
    if (c > 0.05) { // casement glass swings in
      g.strokeStyle = rgb(shade(PAL.trim, -.05), c); g.lineWidth = 3.4; g.strokeRect(x0 + 1.5, y0 + 1.5, ww - 3, wh - 3);
      g.beginPath(); g.moveTo(w.x, y0); g.lineTo(w.x, y0 + wh); g.moveTo(x0, y0 + wh * 0.4); g.lineTo(x0 + ww, y0 + wh * 0.4); g.stroke();
      g.strokeStyle = `rgba(0,0,0,${.35 * c})`; g.lineWidth = 1; g.strokeRect(x0 + 3.6, y0 + 3.6, ww - 7.2, wh - 7.2);
      const gl = g.createLinearGradient(x0, y0 + wh, x0 + ww, y0); gl.addColorStop(.1, 'rgba(190,220,245,0)'); gl.addColorStop(.42, `rgba(210,232,250,${.34 * c})`); gl.addColorStop(.5, `rgba(210,232,250,${.08 * c})`); gl.addColorStop(.62, `rgba(225,240,252,${.3 * c})`); gl.addColorStop(.75, 'rgba(190,220,245,0)'); g.fillStyle = gl; g.fillRect(x0 + 3, y0 + 3, ww - 6, wh - 6);
    }
    g.fillStyle = '#6a4526'; g.fillRect(x0 - 3, y0 - 3, ww + 6, 3.2); g.fillStyle = 'rgba(255,220,170,.4)'; g.fillRect(x0 - 3, y0 - 3, ww + 6, 1);
  } else {
    const im = Img.get('roller'), rh = wh * c;
    if (im && rh > 1) { const sy = im.height * (1 - c); g.drawImage(im, 0, sy, im.width, im.height - sy, x0 + shake * .4, y0, ww, rh); g.fillStyle = 'rgba(10,5,18,.35)'; if (c < .98) g.fillRect(x0, y0 + rh, ww, 3); }
    const bx = g.createLinearGradient(0, y0 - 3, 0, y0 + 8); bx.addColorStop(0, '#9aa0a8'); bx.addColorStop(.5, '#6a6f77'); bx.addColorStop(1, '#33363c'); g.fillStyle = bx; g.fillRect(x0 - 2, y0 - 3, ww + 4, 10);
  }
  if (w.flowers) Img.at(g, 'flowers', w.x, y0 + wh - 3, ww + 4, 30);
}

/* ---------------- cats ---------------- */
function drawCatOne(g, x, sillY, rise, pose, t, col, dir, pawT) {
  const k = Math.max(0, CAT_COLS.indexOf(col)), hid = (1 - rise) * 40, ready = pose === 'ready' || pose === 'swipe';
  const hy = sillY - 24 + hid;
  g.save(); g.beginPath(); g.rect(x - 60, sillY - 100, 120, 103); g.clip();
  g.translate(x, sillY + hid); g.rotate(ready ? Math.sin(t * 18) * .02 : Math.sin(t * 1.7) * .03);
  put(g, `cat${k}_${ready ? 'r' : pose === 'smug' ? 's' : 'n'}`, 0, 2, 4.6, 4.4); g.restore();
  if (ready) {
    let px, py;
    if (pose === 'swipe') { const a = lerp(-1.2, 0.6, pawT); px = x + dir * (14 + Math.cos(a) * 26); py = hy + Math.sin(a) * 26; } else { px = x + dir * 18 + Math.sin(t * 16) * 2; py = hy - 10 + Math.cos(t * 16) * 2; }
    const bx = x + dir * 9, by = hy + 14, L = Math.hypot(px - bx, py - by) + 4;
    if (pose === 'swipe') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(x + dir * 14, hy, 31, dir > 0 ? -1.3 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 1.3); g.stroke(); }
    g.save(); g.translate(bx, by); g.rotate(Math.atan2(py - by, px - bx)); g.scale(L / 32, 1); put(g, 'paw' + k, 1.5, 0, 4, 1.5); g.restore();
  }
}

/* ---------------- clothesline ---------------- */
const CLOTH = { shirt: [4.4, 3.6, 1.4], sheet: [5.2, 4.8, 2], pants: [4, 4.2, 1.7], sock: [3.1, 2.4, .8] };
function drawLine(g, ln, t) {
  const rope = (dy, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(ln.x0, ln.y + dy); g.quadraticCurveTo((ln.x0 + ln.x1) / 2, ln.y + ln.sag * 2 + ln.sway + dy, ln.x1, ln.y + dy); g.stroke(); };
  rope(9, 'rgba(20,10,25,.18)', 2.4); rope(0, '#e9e2d2', 1.7); rope(.6, 'rgba(90,70,50,.6)', .6);
  for (const it of ln.items) {
    const a = lineAt(ln, it.u), d = CLOTH[it.type], k = it.w / { shirt: 22, sheet: 30, pants: 18, sock: 9 }[it.type];
    const st = it.type === 'sheet' || (it.type === 'shirt' && it.stripe);
    const im = Img.tint('cl_' + it.type, it.col, st ? 's' : '', st ? (c, w, h) => { c.fillStyle = rgb(shade(it.col, it.type === 'sheet' ? .5 : .6)); const n = it.type === 'sheet' ? 3 : 7; for (let i = 0; i < n; i++) c.fillRect(0, h * (i + .5) / n, w, h * .32 / n); } : null);
    if (!im) continue;
    g.save(); g.translate(a.x, a.y); g.rotate(it.ang);
    const N = 6, sh = im.height / N, H2 = d[1] * 10 * k, W2 = d[0] * 10 * k, top = -4 * k;
    for (const pass of [0, 1]) {
      if (!pass) { g.globalAlpha = .22; g.filter = 'none'; }
      for (let i = 0; i < N; i++) { const v = i / N, sx = Math.sin(t * 4 + it.u * 9 - v * 3) * v * 2.2; if (pass) g.drawImage(im, 0, i * sh, im.width, sh, -W2 / 2 + sx, top + H2 * v, W2, H2 / N + .5); }
      g.globalAlpha = 1;
    }
    g.fillStyle = '#b98d5a'; g.fillRect(-it.w / 2 + 1, -5, 3, 9); g.fillRect(it.w / 2 - 4, -5, 3, 9); g.fillStyle = 'rgba(70,40,15,.6)'; g.fillRect(-it.w / 2 + 1, 0, 3, 1); g.fillRect(it.w / 2 - 4, 0, 3, 1);
    g.restore();
  }
}

/* ---------------- pigeon ---------------- */
/** Draws the pigeon facing right with its feet at (0,0). o = {skin, hat, wing (0..1 flap), expr, blink, bob, letter, gold, look} */
function drawPigeonLocal(g, o, t) {
  const k = SKINS[o.skin] ? o.skin : 'classic', bob = o.bob || 0, hx = 10 + (o.look || 0) * 1.5, hy = -36 + bob, breathe = 1 + Math.sin(t * 2.6) * .012;
  g.save(); g.scale(1, breathe); put(g, 'pig_body_' + k, -.3, 2.1, 7, 4.8); g.restore();
  const e = o.expr === 'startled' ? 'w' : o.expr === 'happy' || o.blink ? 'c' : 'n', tilt = Math.sin(t * 1.3) * .05 + (o.expr === 'happy' ? Math.sin(t * 9) * .1 : 0);
  if (o.letter) { g.save(); g.translate(hx + 17, hy + 4); g.rotate(0.25); drawMailShape(g, o.letter, 0.8); g.restore(); }
  g.save(); g.translate(hx, hy + 6); g.rotate(tilt); g.translate(-10, 30); put(g, `pig_head_${k}_${e}`, 1.35, 3.75, 3.4, 2.8);
  if (o.hat && o.hat !== 'none') { g.translate(10, -36); put(g, 'hat_' + o.hat, .15, .6, 4, 3.4); }
  g.restore();
  g.save(); g.translate(-3, -20.5); g.rotate(-0.04 - (o.wing || 0) * 1.5); if (o.wing) g.scale(1, 1 + o.wing * .25); put(g, 'pig_wing_' + k, -.65, -.05, 4, 2.4); g.restore();
}
/** Envelope / golden envelope / parcel centred on (0,0). */
function drawMailShape(g, type, s = 1) {
  if (type === 'parcel') Img.at(g, 'mail_parcel', 0, 0, 27 * s, 27 * s); else Img.at(g, type === 'gold' ? 'mail_gold' : 'mail_env', 0, 0, 25 * s, 18.7 * s);
}

/* ---------------- sky life ---------------- */
let CLOUD = null;
/** Sun-lit cumulus: many soft puffs, lit from the upper left. */
function cloudSprite() {
  const { c, g } = makeLayer(120, 60), r = mulberry(77);
  const puff = (x, y, q, col, a) => { const h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(${col},${a})`); h.addColorStop(.55, `rgba(${col},${a * .6})`); h.addColorStop(1, `rgba(${col},0)`); g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); };
  const P = []; for (let i = 0; i < 90; i++) { const x = 16 + r() * 88, top = 40 - 26 * Math.exp(-Math.pow((x - 56) / 24, 2)) - 9 * Math.exp(-Math.pow((x - 86) / 9, 2)); P.push([x, lerp(46, top, Math.pow(r(), .7)), 5 + r() * 8]); }
  P.forEach(([x, y, q]) => puff(x + 1.5, y + 3, q, '150,160,190', .20)); P.forEach(([x, y, q]) => puff(x, y, q, '232,236,246', .34)); P.forEach(([x, y, q]) => puff(x - 1.5, y - 2.5, q * .6, '255,255,255', .42));
  return c;
}
/** Tutorial hand: a soft white glove whose fingertip is at (x, y). */
function drawHand(g, x, y, pressed) {
  g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(pressed ? 0.95 : 1, pressed ? 0.95 : 1);
  const gr = g.createLinearGradient(-14, 0, 24, 40); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c6cad6');
  g.shadowColor = 'rgba(10,5,20,.55)'; g.shadowBlur = 14; g.shadowOffsetX = 5; g.shadowOffsetY = 8; g.fillStyle = gr;
  g.beginPath(); g.moveTo(-5.5, 2); g.lineTo(-5.5, 26); g.quadraticCurveTo(-6, 34, -12, 33); g.quadraticCurveTo(-20, 32, -18, 40); g.quadraticCurveTo(-12, 56, 2, 62); g.lineTo(19, 62); g.quadraticCurveTo(25, 50, 23, 38); g.lineTo(22, 31);
  g.quadraticCurveTo(17, 25, 13.5, 30); g.quadraticCurveTo(9, 24, 5.5, 28); g.lineTo(5.5, 2); g.quadraticCurveTo(0, -6, -5.5, 2); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(70,75,100,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(5.5, 30); g.lineTo(6, 40); g.moveTo(13.5, 31); g.lineTo(14, 40); g.stroke(); g.restore();
}
