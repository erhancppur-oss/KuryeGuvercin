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
