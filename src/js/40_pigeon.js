/* =====================================================================
 * 40_pigeon — the courier pigeon, cosmetics, mail items, particles
 * ===================================================================== */

const SKINS = {
  classic: { price: 0, body: [150, 160, 182], wing: [176, 186, 204], bar: [60, 62, 80], neck1: [80, 170, 120], neck2: [150, 90, 170], head: [126, 134, 160], tail: [96, 100, 124] },
  white: { price: 120, body: [244, 244, 246], wing: [255, 255, 255], bar: [210, 210, 220], neck1: [236, 236, 244], neck2: [220, 226, 240], head: [250, 250, 252], tail: [222, 222, 230] },
  brown: { price: 150, body: [170, 120, 86], wing: [206, 160, 120], bar: [100, 60, 40], neck1: [200, 140, 70], neck2: [150, 90, 60], head: [150, 104, 76], tail: [120, 80, 56] },
  pink: { price: 220, body: [248, 176, 204], wing: [255, 210, 226], bar: [220, 110, 160], neck1: [180, 140, 240], neck2: [250, 130, 180], head: [240, 160, 196], tail: [220, 130, 170] },
  night: { price: 300, body: [62, 74, 128], wing: [92, 108, 170], bar: [30, 30, 60], neck1: [80, 220, 230], neck2: [170, 90, 230], head: [56, 64, 112], tail: [40, 46, 90] },
  gold: { price: 700, body: [236, 186, 60], wing: [255, 214, 100], bar: [190, 130, 30], neck1: [255, 240, 160], neck2: [240, 170, 60], head: [246, 200, 80], tail: [210, 150, 40], shine: true },
};
const HATS = { none: 0, cap: 40, sun: 60, fez: 90, beret: 120, flower: 150, phones: 200, crown: 500 };

/** Draws the pigeon facing right with its feet at (0,0). o = {skin, hat, wing (0..1 flap), expr, blink, bob, letter, gold, look} */
function drawPigeonLocal(g, o, t) {
  const S = SKINS[o.skin] || SKINS.classic;
  const bob = o.bob || 0;
  // feet
  g.strokeStyle = '#e07a7a'; g.lineWidth = 2.4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-5, -4); g.lineTo(-6, 0); g.lineTo(-10, 1); g.moveTo(-6, 0); g.lineTo(-3, 1);
  g.moveTo(5, -4); g.lineTo(5, 0); g.lineTo(1, 1); g.moveTo(5, 0); g.lineTo(9, 1); g.stroke();
  // tail
  g.fillStyle = rgb(S.tail);
  g.beginPath(); g.moveTo(-14, -15); g.lineTo(-33, -9); g.lineTo(-31, -2); g.lineTo(-13, -7); g.closePath(); g.fill();
  g.fillStyle = rgb(S.bar); g.beginPath(); g.moveTo(-29, -8.4); g.lineTo(-33, -9); g.lineTo(-31, -2); g.lineTo(-27.5, -3); g.closePath(); g.fill();
  // body
  const bg = g.createRadialGradient(-2, -22, 3, -2, -16, 22);
  bg.addColorStop(0, rgb(shade(S.body, 0.2))); bg.addColorStop(1, rgb(S.body));
  g.fillStyle = bg;
  g.beginPath(); g.ellipse(-2, -15, 18, 13, -0.12, 0, TAU); g.fill();
  // mail bag strap + bag
  g.strokeStyle = '#7b4a26'; g.lineWidth = 2.6;
  g.beginPath(); g.moveTo(9, -27 + bob); g.quadraticCurveTo(0, -16, -9, -8); g.stroke();
  g.fillStyle = '#a0612f'; g.strokeStyle = '#5e3518'; g.lineWidth = 1.2;
  g.beginPath(); g.roundRect ? g.roundRect(-14, -12, 15, 12, 3) : g.rect(-14, -12, 15, 12); g.fill(); g.stroke();
  g.fillStyle = '#b8743c'; g.beginPath(); g.moveTo(-14, -12); g.lineTo(1, -12); g.lineTo(-1, -6); g.lineTo(-12, -6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = o.gold ? '#ffd23c' : '#fff'; g.fillRect(-10, -15, 8, 4);
  g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(-6.5, -7, 1.4, 0, TAU); g.fill();
  // wing (flap rotates it up)
  const wa = -0.25 - (o.wing || 0) * 1.5;
  g.save(); g.translate(-4, -21); g.rotate(wa);
  g.fillStyle = rgb(S.wing);
  g.beginPath(); g.ellipse(-4, 2, 14, 8, 0.05, 0, TAU); g.fill();
  g.fillStyle = rgb(S.bar);
  g.beginPath(); g.ellipse(-6, 2.5, 2, 7, 0.1, 0, TAU); g.ellipse(-1, 2.5, 2, 7.5, 0.1, 0, TAU); g.fill();
  g.fillStyle = rgb(shade(S.wing, -0.15));
  g.beginPath(); g.moveTo(-17, 2); g.lineTo(-22, 0); g.lineTo(-17, 6); g.fill();
  g.restore();
  // iridescent neck
  const ng = g.createLinearGradient(2, -34, 12, -18);
  ng.addColorStop(0, rgb(S.neck1)); ng.addColorStop(1, rgb(S.neck2));
  g.fillStyle = ng;
  g.beginPath(); g.ellipse(6, -25 + bob * 0.5, 9, 10, 0.25, 0, TAU); g.fill();
  // head
  const hx = 10 + (o.look || 0) * 1.5, hy = -36 + bob;
  g.fillStyle = rgb(S.head);
  g.beginPath(); g.arc(hx, hy, 9, 0, TAU); g.fill();
  if (S.shine) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(hx - 3, hy - 4, 3, 0, TAU); g.fill(); }
  // beak + cere
  g.fillStyle = '#4a4550';
  g.beginPath(); g.moveTo(hx + 7, hy - 1); g.lineTo(hx + 15, hy + 1.5); g.lineTo(hx + 7, hy + 3); g.fill();
  g.fillStyle = '#f2f0f0'; g.beginPath(); g.ellipse(hx + 7.5, hy - 1, 2.4, 1.6, 0.3, 0, TAU); g.fill();
  // letter in beak when ready
  if (o.letter) {
    g.save(); g.translate(hx + 17, hy + 3); g.rotate(0.25);
    drawMailShape(g, o.letter, 0.8);
    g.restore();
  }
  // eye / expression
  const ex = hx + 3, ey = hy - 2;
  if (o.expr === 'happy') {
    g.strokeStyle = '#2a2238'; g.lineWidth = 1.8;
    g.beginPath(); g.arc(ex, ey + 1, 2.8, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.fillStyle = 'rgba(255,120,150,.55)'; g.beginPath(); g.arc(ex - 2, ey + 5, 2.2, 0, TAU); g.fill();
  } else if (o.expr === 'startled') {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 4.4, 0, TAU); g.fill();
    g.strokeStyle = '#2a2238'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.arc(ex, ey, 1.3, 0, TAU); g.fill();
    // ruffled head feathers
    g.strokeStyle = rgb(S.head); g.lineWidth = 2;
    g.beginPath(); g.moveTo(hx - 3, hy - 8); g.lineTo(hx - 6, hy - 14); g.moveTo(hx + 1, hy - 9); g.lineTo(hx + 1, hy - 15); g.moveTo(hx + 4, hy - 8); g.lineTo(hx + 7, hy - 13); g.stroke();
  } else if (o.blink) {
    g.strokeStyle = '#2a2238'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ex - 2.6, ey); g.lineTo(ex + 2.6, ey); g.stroke();
  } else {
    g.fillStyle = '#f08a2a'; g.beginPath(); g.arc(ex, ey, 3.1, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(ex + 0.6, ey, 1.6, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 1.1, ey - 0.9, 0.7, 0, TAU); g.fill();
  }
  drawHat(g, o.hat, hx, hy, t);
}

function drawHat(g, hat, hx, hy, t) {
  if (!hat || hat === 'none') return;
  g.save(); g.translate(hx, hy);
  if (hat === 'cap') { // postman cap
    g.fillStyle = '#2c4a8a'; g.beginPath(); g.ellipse(-1, -8, 10, 5.5, -0.1, Math.PI, 0); g.fill();
    g.fillRect(-11, -9, 20, 3.5);
    g.fillStyle = '#1b2f5c'; g.beginPath(); g.ellipse(9, -6.5, 7, 2.2, 0.15, 0, TAU); g.fill();
    g.fillStyle = '#ffcf3d'; g.beginPath(); g.arc(1, -11, 2.4, 0, TAU); g.fill();
  } else if (hat === 'sun') { // sunglasses
    g.fillStyle = '#1b1b22';
    g.beginPath(); g.ellipse(3.5, -2, 4.4, 3.4, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(-4.5, -2, 3.4, 3, 0, 0, TAU); g.fill();
    g.strokeStyle = '#1b1b22'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-1.5, -3); g.lineTo(0, -3); g.moveTo(-8, -3); g.lineTo(-10, -4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(2, -4, 2, 1.4);
  } else if (hat === 'fez') {
    g.fillStyle = '#c62f2f';
    g.beginPath(); g.moveTo(-7, -6); g.lineTo(-5, -19); g.lineTo(5, -19); g.lineTo(7, -6); g.closePath(); g.fill();
    g.fillStyle = '#9e2020'; g.fillRect(-5, -20, 10, 2);
    g.strokeStyle = '#1b1b22'; g.lineWidth = 1.4;
    const sw = Math.sin(t * 4) * 2;
    g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(-7, -20, -8 + sw, -10); g.stroke();
    g.fillStyle = '#1b1b22'; g.beginPath(); g.arc(-8 + sw, -9, 1.8, 0, TAU); g.fill();
  } else if (hat === 'beret') {
    g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(-1, -9, 11, 4.6, -0.2, 0, TAU); g.fill();
    g.fillStyle = '#962d22'; g.fillRect(-1, -15, 2, 3);
  } else if (hat === 'flower') {
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + 0.25 + i * 0.66, px = Math.cos(a) * 8, py = Math.sin(a) * 8 - 2;
      g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; g.beginPath(); g.arc(px + Math.cos(b) * 2.4, py + Math.sin(b) * 2.4, 1.9, 0, TAU); g.fill(); }
      g.fillStyle = '#ffcf3d'; g.beginPath(); g.arc(px, py, 1.7, 0, TAU); g.fill();
    }
  } else if (hat === 'phones') {
    g.strokeStyle = '#2a2a33'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -1, 10, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.fillStyle = '#ff5a5a'; g.beginPath(); g.ellipse(-9, 0, 3, 5, 0, 0, TAU); g.ellipse(9, -1, 3, 5, 0, 0, TAU); g.fill();
  } else if (hat === 'crown') {
    g.fillStyle = '#ffcf3d'; g.strokeStyle = '#b8860b'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-8, -7); g.lineTo(-9, -17); g.lineTo(-4, -12); g.lineTo(0, -19); g.lineTo(4, -12); g.lineTo(9, -17); g.lineTo(8, -7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e2403a'; g.beginPath(); g.arc(0, -10, 1.8, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(t * 5)) + ')'; g.beginPath(); g.arc(-5, -14, 1, 0, TAU); g.fill();
  }
  g.restore();
}

/** Envelope / golden envelope / parcel centred on (0,0). */
function drawMailShape(g, type, s = 1) {
  g.save(); g.scale(s, s);
  if (type === 'parcel') {
    g.fillStyle = '#c8955a'; g.strokeStyle = '#7a5530'; g.lineWidth = 1.4;
    g.fillRect(-9, -8, 18, 16); g.strokeRect(-9, -8, 18, 16);
    g.fillStyle = '#e9d6a8'; g.fillRect(-2, -8, 4, 16); g.fillRect(-9, -1.5, 18, 3);
  } else {
    const gold = type === 'gold';
    g.fillStyle = gold ? '#ffd23c' : '#fffdf6'; g.strokeStyle = gold ? '#b8860b' : '#6a6070'; g.lineWidth = 1.2;
    g.fillRect(-9, -6, 18, 12); g.strokeRect(-9, -6, 18, 12);
    g.beginPath(); g.moveTo(-9, -6); g.lineTo(0, 1); g.lineTo(9, -6); g.stroke();
    g.fillStyle = gold ? '#e2403a' : '#e8673c'; g.fillRect(4, -4.5, 3.5, 4);
  }
  g.restore();
}

/* ---------------- particles & popups ---------------- */
const parts = [];
const popups = [];
function spawn(type, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = o.angle != null ? o.angle + rand(-o.spread || -1, o.spread || 1) : rand(0, TAU);
    const sp = rand(o.min || 30, o.max || 160);
    parts.push({
      type, x, y, vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp + (o.vy || 0),
      life: 0, max: rand(o.life || 0.6, (o.life || 0.6) * 1.6), size: rand(o.size || 3, (o.size || 3) * 1.8),
      rot: rand(0, TAU), vr: rand(-8, 8), col: o.cols ? pick(o.cols) : o.col || '#fff', g: o.g != null ? o.g : 300, drag: o.drag != null ? o.drag : 1.5,
    });
  }
}
function updateParts(dt, wind) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life += dt;
    if (p.life >= p.max) { parts.splice(i, 1); continue; }
    const windF = p.type === 'feather' || p.type === 'leaf' || p.type === 'paper' ? 0.55 : p.type === 'streak' ? 1.2 : 0.1;
    p.vx += wind * windF * dt;
    p.vy += p.g * dt;
    const d = Math.exp(-p.drag * dt);
    p.vx *= d; p.vy *= d;
    if (p.type === 'feather' || p.type === 'leaf' || p.type === 'paper') p.vx += Math.sin(p.life * 6 + p.rot) * 40 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i]; p.t += dt; p.y -= 26 * dt;
    if (p.t > p.max) popups.splice(i, 1);
  }
}
function drawParts(g) {
  for (const p of parts) {
    const k = 1 - p.life / p.max;
    g.globalAlpha = Math.min(1, k * 1.6);
    if (p.type === 'spark') {
      g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      const s = p.size * (0.4 + k);
      g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.35 : s; g.lineTo(Math.cos(i / 8 * TAU) * r, Math.sin(i / 8 * TAU) * r); } g.fill();
      g.restore();
    } else if (p.type === 'confetti') {
      g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.life * 12)); g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore();
    } else if (p.type === 'feather') {
      g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.beginPath(); g.ellipse(0, 0, p.size * 1.6, p.size * 0.55, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(120,120,140,.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-p.size * 1.8, 0); g.lineTo(p.size * 1.6, 0); g.stroke();
      g.restore();
    } else if (p.type === 'dust') {
      g.fillStyle = p.col; g.globalAlpha = k * 0.55;
      g.beginPath(); g.arc(p.x, p.y, p.size * (1.8 - k), 0, TAU); g.fill();
    } else if (p.type === 'leaf') {
      g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.beginPath(); g.ellipse(0, 0, p.size * 1.4, p.size * 0.7, 0, 0, TAU); g.fill(); g.restore();
    } else if (p.type === 'paper') {
      g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); g.restore();
    } else if (p.type === 'streak') {
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.globalAlpha = Math.sin(k * Math.PI) * 0.45; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.12, p.y - p.vy * 0.12); g.stroke();
    } else if (p.type === 'heart') {
      g.fillStyle = p.col; g.font = `${p.size * 4}px Arial`; g.textAlign = 'center'; g.fillText('♥', p.x, p.y);
    } else if (p.type === 'smoke') {
      g.fillStyle = p.col; g.globalAlpha = k * 0.35; g.beginPath(); g.arc(p.x, p.y, p.size * (2.4 - k * 1.4), 0, TAU); g.fill();
    } else {
      g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * k, 0, TAU); g.fill();
    }
  }
  g.globalAlpha = 1;
}
function popup(text, x, y, col = '#fff', size = 26, max = 1.1) {
  popups.push({ text, x: clamp(x, 70, W - 70), y, col, size, t: 0, max });
}
function drawPopups(g) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const p of popups) {
    const s = p.t < 0.25 ? easeOutBack(p.t / 0.25) : 1;
    const a = p.t > p.max - 0.3 ? (p.max - p.t) / 0.3 : 1;
    g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(p.x, p.y); g.scale(s, s);
    g.font = `900 ${p.size}px 'Trebuchet MS', Arial, sans-serif`;
    g.lineWidth = 6; g.strokeStyle = '#2a2238'; g.lineJoin = 'round';
    g.strokeText(p.text, 0, 0); g.fillStyle = p.col; g.fillText(p.text, 0, 0);
    g.restore();
  }
}
