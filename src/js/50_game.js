/* =====================================================================
 * 50_game — game state, physics, input, rules, rendering
 * ===================================================================== */

const GRAV = 900, PARCEL_GRAV = 1030, VMIN = 260, VMAX = 1180, PULL_MAX = 150, PIG_SCALE = 1.45;
const ENTER_VY = -300; // a mail item drops into a window once it is near its apex or falling

const G = {
  mode: 'menu', level: 1, P: levelParams(1), score: 0, levelStartScore: 0, hearts: 3, heartsLost: 0,
  combo: 0, mult: 1, delivered: 0, throws: 0, hits: 0, coinsLevel: 0, throwN: 0, nextType: 'env',
  windows: [], cats: [], lines: [], letters: [], clouds: [], birds: [],
  wind: { cur: 0, target: 0, t: 0 }, spawnT: 0, t: 0, modeT: 0, hitstop: 0, shake: 0, flash: 0,
  drag: null, tut: 0, tutAim: null, continued: false, endT: 0, ended: false, hudY: 80,
  pig: { face: 1, sq: 0, sqv: 0, wing: 0, wingT: 0, expr: 'normal', exprT: 0, blinkT: 2, lean: 0, reload: 0 },
};

/* ---------------- level setup ---------------- */
function setupScene(L, attract) {
  G.level = L;
  G.P = levelParams(L);
  computeLayout();
  const r = mulberry(L * 131 + 5);
  G.windows = [];
  LAY.rows.forEach((y, ri) => LAY.cols.forEach((x, ci) => {
    const roll = r();
    const kind = roll < G.P.rollers ? 'roller' : roll < G.P.rollers + G.P.curtains ? 'curtain' : 'shutter';
    G.windows.push({
      c: ci, r: ri, x, y, kind, closure: 1, state: 'closed', t: 0, timer: 0, total: 1, vip: false, res: null, mood: 'wait',
      failed: false, cool: 0, lit: r() < 0.7, fabric: pick([[226, 92, 92], [246, 214, 120], [130, 190, 220], [240, 240, 240], [180, 140, 210]]),
      flowers: false, cat: null, rattle: 0, resOff: 0,
    });
  }));
  buildSky(L);
  buildFacade(L, G.windows);
  // clotheslines between two neighbouring windows, hanging into the gap
  G.lines = [];
  const R = LAY.rows.length;
  const usedGaps = [];
  for (let i = 0; i < G.P.lines; i++) {
    let k = 0, span = 0, tries = 0;
    do { k = irand(0, R - 2); span = irand(0, 1); tries++; } while (usedGaps.includes(k * 2 + span) && tries < 20);
    usedGaps.push(k * 2 + span);
    const a = LAY.cols[span], b = LAY.cols[span + 1];
    const ln = { k, span, x0: a + LAY.winW / 2 + 12, x1: b - LAY.winW / 2 - 12, y: LAY.top + LAY.rowH * (k + 1) + 2, sag: 5, sway: 0, items: [] };
    const n = irand(2, 3);
    for (let j = 0; j < n; j++) {
      const type = pick(['shirt', 'shirt', 'sheet', 'pants', 'sock']);
      const dims = { shirt: [22, 28], sheet: [30, 40], pants: [18, 34], sock: [7, 15] }[type];
      ln.items.push({
        type, u: lerp(0.18, 0.82, n === 1 ? 0.5 : j / (n - 1)), w: dims[0], h: dims[1], ang: 0, angV: 0,
        col: pick([[232, 80, 80], [80, 150, 220], [255, 210, 80], [120, 200, 140], [255, 255, 255], [250, 150, 190], [150, 110, 210]]), stripe: Math.random() < 0.5,
      });
    }
    G.lines.push(ln);
  }
  // cats on window sills
  G.cats = [];
  if (!attract) {
    for (let i = 0; i < G.P.cats; i++) {
      const free = G.windows.filter((w) => !w.cat && !(w.c === 2 && w.r === R - 2));
      const w = pick(free);
      const multi = G.P.multiCat && i === 0;
      const cat = { win: w, state: 'hidden', t: 0, dur: rand(1.2, 3), rise: 0, n: multi ? 2 : 1, cols: [pick(CAT_COLS), pick(CAT_COLS)], dir: 1, pawT: 0 };
      w.cat = cat;
      G.cats.push(cat);
    }
  }
  // sky life
  G.clouds = [];
  for (let i = 0; i < 5; i++) G.clouds.push({ x: rand(-40, W + 40), y: rand(16, LAY.roofY - 40), s: rand(0.6, 1.3), v: rand(4, 10) });
  G.birds = [];
  for (let i = 0; i < 3; i++) G.birds.push({ x: rand(0, W), y: rand(30, LAY.roofY - 50), v: rand(18, 34) * (Math.random() < 0.5 ? -1 : 1), ph: rand(0, 6) });
  G.letters = []; parts.length = 0; popups.length = 0;
  G.wind = { cur: 0, target: 0, t: 1 };
}

function startLevel(L, keepScore) {
  if (!keepScore) G.score = 0;
  G.levelStartScore = G.score;
  setupScene(L, false);
  G.hearts = 3; G.heartsLost = 0; G.combo = 0; G.mult = 1; G.delivered = 0; G.throws = 0; G.hits = 0; G.coinsLevel = 0;
  G.throwN = 0; G.nextType = 'env'; G.spawnT = 0.4; G.continued = false; G.ended = false; G.drag = null;
  G.pig.reload = 0; G.pig.expr = 'normal';
  G.tut = (L === 1 && !save.tut) ? 1 : 0;
  G.tutAim = null;
  setMode('intro');
  save.lastLevel = L; persist();
  UI.hud(true); UI.updateHud();
  setBanner(false);
}

function setMode(m) { G.mode = m; G.modeT = 0; }

/* ---------------- windows ---------------- */
function activeTargets() { return G.windows.filter((w) => w.state === 'opening' || w.state === 'open' || w.state === 'warn').length; }

function openWindow(w, opts = {}) {
  w.state = 'opening'; w.t = 0; w.failed = false; w.mood = 'wait';
  w.vip = opts.vip != null ? opts.vip : Math.random() < G.P.vip;
  w.total = G.P.openTime * (w.vip ? 0.62 : 1) * (opts.long ? 1.4 : 1);
  w.timer = w.total;
  w.res = { kind: irand(0, 4), hue: irand(0, 5) };
  w.resOff = rand(-6, 6);
  Snd.open();
}

function spawnTarget() {
  const R = LAY.rows.length;
  let cand = G.windows.filter((w) => w.state === 'closed' && !w.cat && w.cool <= 0);
  if (!cand.length) return;
  if (G.tut) { // easy first target for the tutorial
    const w = G.windows.find((q) => q.c === 2 && q.r === R - 2 && !q.cat) || cand[0];
    openWindow(w, { vip: false }); G.tutAim = findAim(w); return;
  }
  // avoid opening the same column twice in a row
  const others = cand.filter((w) => w.c !== G.lastCol);
  if (others.length) cand = others;
  const w = pick(cand);
  G.lastCol = w.c;
  openWindow(w, { long: G.level <= 2 });
}

function updateWindows(dt, play) {
  for (const w of G.windows) {
    w.rattle = Math.max(0, w.rattle - dt);
    if (w.cool > 0) w.cool -= dt;
    switch (w.state) {
      case 'closed': {
        const target = w.cat ? 0.55 : 1;
        w.closure += (target - w.closure) * Math.min(1, dt * 8);
        break;
      }
      case 'opening':
        w.t += dt; w.closure = 1 - smooth(clamp(w.t / 0.3, 0, 1));
        if (w.t >= 0.3) { w.state = 'open'; w.t = 0; }
        break;
      case 'open': case 'warn':
        w.t += dt;
        w.closure += (0 - w.closure) * Math.min(1, dt * 10);
        if (!G.tut && play) w.timer -= dt;
        if (w.state === 'open' && w.timer < 1.1) { w.state = 'warn'; Snd.warn(); }
        if (w.timer <= 0) { w.state = 'closing'; w.t = 0; w.failed = true; w.mood = 'angry'; }
        break;
      case 'delivered':
        w.t += dt; w.mood = 'happy';
        if (w.t > 0.95) { w.state = 'closing'; w.t = 0; }
        break;
      case 'closing': {
        const dur = w.kind === 'roller' ? 0.15 : 0.24;
        w.t += dt; w.closure = clamp(Math.pow(w.t / dur, 2), 0, 1);
        if (w.t >= dur) {
          w.state = 'closed'; w.closure = 1; w.cool = 0.9;
          const big = w.failed ? 1 : 0.5;
          if (w.kind === 'roller') Snd.metal(); else Snd.thud(big);
          addShake(w.failed ? 5 : 1.5);
          spawn('dust', w.x, w.y + LAY.winH / 2, w.failed ? 10 : 5, { min: 20, max: 70, g: -20, size: 4, life: 0.5, col: 'rgba(240,230,215,1)' });
          if (w.failed && play) loseHeart(w);
          w.res = null; w.vip = false;
        }
        break;
      }
    }
  }
}

function loseHeart(w) {
  G.hearts--; G.heartsLost++; G.combo = 0; G.mult = 1;
  popup(T('shut'), w.x, w.y - 10, '#ff6a5a', 22, 1.3);
  popup(T('lifeLost'), w.x, w.y + 22, '#ffffff', 17, 1.2);
  Snd.lose(); vibrate(60); addShake(9);
  pigExpr('startled', 1);
  spawn('feather', LAY.perch.x, LAY.perch.y - 30, 7, { min: 40, max: 120, g: 60, size: 3.5, life: 1.2, col: rgb(SKINS[save.skin].wing), drag: 2.5 });
  UI.updateHud(true);
  if (G.hearts <= 0) gameOver();
}

/* ---------------- cats ---------------- */
function updateCats(dt) {
  for (const cat of G.cats) {
    cat.t += dt;
    const target = { hidden: 0, peek: 0.55, ready: 1, swipe: 1, smug: 1 }[cat.state];
    cat.rise += (target - cat.rise) * Math.min(1, dt * 10);
    const w = cat.win;
    // face the nearest flying letter, else the street centre
    let nearest = null, nd = 1e9;
    for (const l of G.letters) { const d = Math.abs(l.x - w.x) + Math.abs(l.y - w.y); if (d < nd) { nd = d; nearest = l; } }
    const fx = nearest ? nearest.x : LAY.cx;
    if (cat.state !== 'swipe') cat.dir = fx >= w.x ? 1 : -1;
    if (cat.state === 'hidden' && cat.t > cat.dur) {
      if (Math.random() < 0.35) { // move to another sill
        const free = G.windows.filter((q) => q.state === 'closed' && !q.cat && q !== w);
        if (free.length) { w.cat = null; cat.win = pick(free); cat.win.cat = cat; }
      }
      cat.state = 'peek'; cat.t = 0; cat.dur = 0.75;
    } else if (cat.state === 'peek' && cat.t > cat.dur) {
      cat.state = 'ready'; cat.t = 0; cat.dur = rand(1.7, 2.9);
      if (Math.random() < 0.5) Snd.meowSoft();
    } else if (cat.state === 'ready' && cat.t > cat.dur) {
      cat.state = 'hidden'; cat.t = 0; cat.dur = rand(1.4, 3.2);
    } else if (cat.state === 'swipe') {
      cat.pawT = clamp(cat.t / 0.22, 0, 1);
      if (cat.t > 0.22) { cat.state = 'smug'; cat.t = 0; cat.dur = 0.8; }
    } else if (cat.state === 'smug' && cat.t > cat.dur) {
      cat.state = 'hidden'; cat.t = 0; cat.dur = rand(1.2, 2.6);
    }
  }
}
function catReach(cat) {
  const w = cat.win;
  return { x: w.x, y: w.y + LAY.winH / 2 - 26, r: cat.n === 2 ? 52 : 42 };
}

/* ---------------- wind ---------------- */
function updateWind(dt, play) {
  const wd = G.wind, amp = G.P.windAmp;
  wd.t -= dt;
  if (wd.t <= 0) {
    if (amp <= 0) wd.target = 0;
    else {
      const sign = Math.random() < (wd.target > 0 ? 0.65 : 0.35) ? -1 : 1;
      wd.target = sign * rand(0.35, 1) * amp;
      if (G.level >= 6 && Math.random() < 0.3) wd.target *= 1.35; // gust
    }
    wd.t = rand(G.P.windShift * 0.7, G.P.windShift * 1.3);
  }
  wd.cur += (wd.target - wd.cur) * Math.min(1, dt * 0.9);
  const a = Math.abs(wd.cur);
  Snd.setWind(clamp(a / 230, 0, 1), G.mode !== 'menu' || true);
  // drifting leaves, feathers and wind streaks show the wind
  const leafRate = a / 45 + 0.12;
  if (Math.random() < leafRate * dt) {
    const fromLeft = wd.cur >= 0;
    spawn('leaf', fromLeft ? -8 : W + 8, rand(LAY.roofY, LAY.groundTop), 1, { angle: 0, spread: 0.01, min: 0, max: 1, vx: wd.cur * 0.5, vy: rand(-20, 20), g: 30, drag: 0.2, size: 3.5, life: 5, cols: G.level >= 6 ? ['#e8963e', '#c8552a', '#e2b33a'] : ['#6fa34a', '#8bbf4c', '#e2b33a'] });
  }
  if (a > 40 && Math.random() < (a / 25) * dt) {
    spawn('streak', wd.cur > 0 ? rand(-40, W * 0.5) : rand(W * 0.5, W + 40), rand(LAY.roofY - 40, LAY.groundTop), 1, { angle: 0, spread: 0.01, min: 0, max: 1, vx: wd.cur * 2.4, vy: 0, g: 0, drag: 0, life: 0.7 });
  }
  if (Math.random() < 0.05 * dt * 10 && G.level % 2) {
    spawn('feather', rand(0, W), LAY.roofY - 20, 1, { min: 0, max: 10, g: 22, drag: 0.6, size: 2.6, life: 6, col: '#f4f4f8' });
  }
  // laundry sways with the wind
  for (const ln of G.lines) {
    ln.sway = Math.sin(G.t * 1.7 + ln.y) * 2 + wd.cur * 0.012;
    for (const it of ln.items) {
      const area = it.w * it.h / 600;
      const force = wd.cur * 0.0016 * (0.6 + area * 0.5) + Math.sin(G.t * 2.3 + it.u * 7) * 0.08 * (a / 200 + 0.2);
      it.angV += (force * 8 - it.ang * 10 - it.angV * 2.2) * dt;
      it.ang = clamp(it.ang + it.angV * dt, -1.1, 1.1);
    }
  }
}

/* ---------------- pigeon ---------------- */
function beakPos() { return { x: LAY.perch.x + 39 * G.pig.face, y: LAY.perch.y - 48 }; }
function pigExpr(e, dur) { G.pig.expr = e; G.pig.exprT = dur; }
function updatePigeon(dt) {
  const p = G.pig;
  p.sqv += (-260 * p.sq - 13 * p.sqv) * dt;
  p.sq += p.sqv * dt;
  if (p.wingT > 0) { p.wingT -= dt; p.wing = Math.abs(Math.sin(p.wingT * 32)) * Math.min(1, p.wingT * 4); } else p.wing *= Math.exp(-dt * 10);
  if (p.exprT > 0) { p.exprT -= dt; if (p.exprT <= 0) p.expr = 'normal'; }
  p.blinkT -= dt; if (p.blinkT < -0.12) p.blinkT = rand(1.5, 4);
  if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) { p.sq = 0.08; p.sqv = -1.2; Snd.pop(); } }
  const targetLean = G.drag ? -G.drag.p * 0.35 : 0;
  p.lean += (targetLean - p.lean) * Math.min(1, dt * 14);
}

/* ---------------- throwing ---------------- */
function launchVel(drag) {
  const dx = drag.sx - drag.x, dy = drag.sy - drag.y;
  const d = Math.hypot(dx, dy) || 1;
  const p = clamp((d - 14) / (PULL_MAX - 14), 0, 1);
  const sp = lerp(VMIN, VMAX, p);
  let vx = dx / d * sp, vy = dy / d * sp;
  if (vy > 120) vy = 120;
  return { vx, vy, p, d };
}
function mailParams(type) { return type === 'parcel' ? { g: PARCEL_GRAV, wind: 0.35, drag: 0.05 } : { g: GRAV, wind: 1, drag: 0.12 }; }

function throwMail(v) {
  const p = G.pig;
  if (Math.abs(v.vx) > 40) p.face = v.vx > 0 ? 1 : -1;
  const b = beakPos();
  const type = G.nextType;
  G.letters.push({ x: b.x, y: b.y, vx: v.vx, vy: v.vy, type, rot: 0, vr: rand(-6, 6), t: 0, seed: rand(0, 9), hitWins: new Set(), hitCloth: new Set(), bank: false, batted: false, caught: null, trail: [] });
  G.throws++;
  G.throwN++;
  G.nextType = G.P.parcels && G.throwN % 3 === 2 ? 'parcel' : Math.random() < G.P.gold ? 'gold' : 'env';
  p.reload = 0.3; p.sq = -0.22; p.sqv = 3; p.wingT = 0.35;
  Snd.flap(); Snd.whoosh(v.p);
  spawn('feather', b.x - 20 * p.face, b.y + 20, 2, { min: 30, max: 90, g: 50, drag: 2.5, size: 3, life: 1.1, col: rgb(SKINS[save.skin].wing) });
  if (G.tut === 1) G.tut = 2;
}

function updateLetters(dt) {
  for (let i = G.letters.length - 1; i >= 0; i--) {
    const l = G.letters[i];
    l.t += dt;
    const mp = mailParams(l.type);
    if (l.caught) { // stuck in a bed sheet, slides off after a moment
      const c = l.caught, a = lineAt(c.ln, c.it.u);
      const ca = Math.cos(c.it.ang), sa = Math.sin(c.it.ang);
      l.x = a.x + c.ox * ca - c.oy * sa; l.y = a.y + c.ox * sa + c.oy * ca;
      c.oy += 14 * dt;
      if (l.t - c.t0 > 0.55) { l.caught = null; l.vx = c.it.angV * 20; l.vy = 40; }
      continue;
    }
    const flutter = l.type === 'parcel' ? 0 : Math.sin(l.t * 8 + l.seed) * 22;
    l.vx += (G.wind.cur * mp.wind + flutter) * dt;
    l.vy += mp.g * dt;
    const dr = Math.exp(-mp.drag * dt);
    l.vx *= dr;
    l.x += l.vx * dt; l.y += l.vy * dt;
    if (l.type === 'parcel') l.rot += l.vr * dt * 0.5;
    else l.rot = Math.sin(l.t * 10 + l.seed) * 0.35 + l.vx * 0.0006;
    l.trail.push(l.x, l.y); if (l.trail.length > 16) l.trail.splice(0, 2);
    if (l.type !== 'parcel' && Math.random() < dt * 10) spawn('paper', l.x, l.y, 1, { min: 5, max: 30, g: 80, size: 2.2, life: 0.6, col: l.type === 'gold' ? '#ffd23c' : '#ffffff' });
    if (l.type === 'gold' && Math.random() < dt * 25) spawn('spark', l.x, l.y, 1, { min: 5, max: 30, g: 0, size: 3, life: 0.5, col: '#fff2a0' });

    if (collideLetter(l)) { G.letters.splice(i, 1); continue; }

    // side walls
    if (l.x < 6 && l.vx < 0) { l.x = 6; l.vx = -l.vx * 0.4; wallPuff(l); }
    if (l.x > W - 6 && l.vx > 0) { l.x = W - 6; l.vx = -l.vx * 0.4; wallPuff(l); }
    // reached the street: missed
    if (l.y > LAY.streetY + 4 && l.vy > 0) {
      G.letters.splice(i, 1);
      missLetter(l);
    }
  }
}
function wallPuff(l) {
  spawn('dust', l.x, l.y, 6, { min: 20, max: 70, g: -10, size: 3.5, life: 0.45, col: 'rgba(235,225,210,1)' });
  Snd.bonk(); addShake(1.5);
}

/** Returns true when the letter is consumed (delivered). */
function collideLetter(l) {
  // laundry
  for (const ln of G.lines) {
    for (const it of ln.items) {
      if (l.hitCloth.has(it)) continue;
      const a = lineAt(ln, it.u);
      const dx = l.x - a.x, dy = l.y - a.y;
      const ca = Math.cos(-it.ang), sa = Math.sin(-it.ang);
      const lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
      if (ly > -3 && ly < it.h + 3 && Math.abs(lx) < it.w / 2 + 4) {
        l.hitCloth.add(it);
        it.angV += clamp(l.vx * 0.006, -3, 3) + (l.vy < 0 ? -1 : 1) * 0.4;
        Snd.cloth();
        spawn('dust', l.x, l.y, 4, { min: 10, max: 40, g: 20, size: 2.5, life: 0.35, col: rgb(shade(it.col, 0.3)) });
        if (it.type === 'sheet' && l.type !== 'parcel') {
          l.caught = { ln, it, ox: lx, oy: ly, t0: l.t };
          popup(T('caught'), l.x, l.y - 18, '#ffe0a0', 17, 1);
        } else {
          l.vy = l.vy < 0 ? Math.abs(l.vy) * 0.18 + 40 : l.vy * 0.5;
          l.vx = -l.vx * 0.3 + it.angV * 20;
        }
        return false;
      }
    }
  }
  // cats
  for (const cat of G.cats) {
    if (cat.state !== 'ready' || l.batted) continue;
    const z = catReach(cat);
    if (Math.hypot(l.x - z.x, l.y - z.y) < z.r) {
      cat.state = 'swipe'; cat.t = 0; cat.pawT = 0;
      cat.dir = l.x >= z.x ? 1 : -1;
      l.batted = true;
      l.vx = cat.dir * rand(380, 480); l.vy = -rand(140, 230);
      G.hitstop = 0.06; addShake(7); vibrate(35);
      Snd.meow(); Snd.hiss(); Snd.whoosh(0.4);
      popup(T('hiss'), z.x, z.y - 40, '#ffb04a', 24, 1);
      spawn('paper', l.x, l.y, 8, { min: 40, max: 160, g: 200, size: 3, life: 0.7, col: '#ffffff' });
      pigExpr('startled', 0.8);
      return false;
    }
  }
  // windows
  for (const w of G.windows) {
    const isTarget = w.state === 'opening' || w.state === 'open' || w.state === 'warn';
    const m = isTarget ? G.P.margin : 0;
    const hw = LAY.winW / 2 + m, hh = LAY.winH / 2 + m * 0.6;
    if (Math.abs(l.x - w.x) > hw || Math.abs(l.y - w.y) > hh || l.vy < ENTER_VY) continue;
    if (isTarget && w.closure < 0.6) { deliver(w, l); return true; }
    if (!isTarget && w.state !== 'delivered' && !l.hitWins.has(w)) {
      l.hitWins.add(w);
      l.bank = true;
      l.vx *= -0.35; l.vy = Math.abs(l.vy) * 0.2 + 60;
      w.rattle = 0.3;
      Snd.bonk(); addShake(2);
      popup(T('bonk'), l.x, l.y - 14, '#ffffff', 16, 0.7);
      spawn('dust', l.x, l.y, 7, { min: 20, max: 80, g: 30, size: 3, life: 0.45, col: rgb(shade(PAL.shutter, 0.4)) });
      return false;
    }
  }
  return false;
}

function comboMult(c) { return Math.min(5, 1 + Math.floor(Math.max(0, c - 1) / 2)); }

function deliver(w, l) {
  const ww = LAY.winW, wh = LAY.winH;
  const dist = Math.hypot((l.x - w.x) / (ww / 2), (l.y - w.y) / (wh / 2));
  const perfect = dist < 0.45, great = dist < 0.78;
  G.combo++;
  const oldMult = G.mult;
  G.mult = comboMult(G.combo);
  let base = 100 + (perfect ? 100 : great ? 40 : 0) + (l.bank ? 60 : 0);
  if (l.type === 'parcel') base *= 1.5;
  if (w.vip) base *= 2;
  if (l.type === 'gold') base *= 2;
  const pts = Math.round(base * G.mult / 10) * 10;
  G.score += pts; G.delivered++; G.hits++;
  const coins = 1 + (perfect ? 1 : 0) + (w.vip ? 2 : 0) + (l.type === 'gold' ? 3 : 0) + (l.type === 'parcel' ? 1 : 0);
  G.coinsLevel += coins;
  w.state = 'delivered'; w.t = 0; w.mood = 'happy';
  // juice
  const label = l.type === 'gold' ? T('golden') : w.vip ? T('express') : l.type === 'parcel' ? T('parcel') : l.bank ? T('bank') : perfect ? T('perfect') : great ? T('great') : T('good');
  const col = l.type === 'gold' || w.vip ? '#ffd23c' : perfect ? '#7dffb0' : '#ffffff';
  popup(label, w.x, w.y - LAY.winH / 2 - 26, col, perfect || w.vip || l.type === 'gold' ? 26 : 22, 1.1);
  popup('+' + pts, w.x, w.y + 4, '#fff6e6', 19, 0.95);
  spawn('confetti', w.x, w.y, perfect ? 26 : 16, { min: 80, max: 260, g: 380, size: 6, life: 0.9, cols: ['#e8673c', '#ffc93c', '#2fa59b', '#ff7aa8', '#ffffff', '#7a8cff'] });
  spawn('spark', w.x, w.y, perfect ? 12 : 6, { min: 40, max: 160, g: 0, size: 5, life: 0.6, col: l.type === 'gold' || w.vip ? '#ffd23c' : '#fffbe0' });
  spawn('heart', w.x + w.resOff, w.y - 10, 3, { angle: -Math.PI / 2, spread: 0.7, min: 30, max: 70, g: -30, size: 4, life: 1, col: '#ff5a7a' });
  Snd.chime(G.combo - 1);
  if (coins > 1) Snd.coin();
  if (perfect) { G.hitstop = 0.05; Snd.perfect(); vibrate(22); addShake(2.5); } else vibrate(12);
  if (l.type === 'gold') { G.flash = 0.35; }
  if (G.mult > oldMult) {
    popup(T('combo', G.mult), LAY.cx, LAY.perch.y - 110, '#ff8a3c', 30, 1.2);
    addShake(3 + G.mult);
    UI.bumpCombo();
  }
  pigExpr('happy', 0.9); G.pig.sq = 0.15; G.pig.sqv = -2; G.pig.wingT = 0.25;
  if (Math.random() < 0.5) Snd.coo();
  if (G.tut) { G.tut = 0; save.tut = true; persist(); popup(T('tutDone'), LAY.cx, LAY.roofY + 30, '#ffe680', 20, 2.2); }
  UI.updateHud();
  if (G.delivered >= G.P.quota) levelClear();
}

function missLetter(l) {
  G.combo = 0; G.mult = 1;
  spawn('paper', l.x, LAY.streetY, 6, { angle: -Math.PI / 2, spread: 1.2, min: 40, max: 130, g: 260, size: 3, life: 0.6, col: l.type === 'gold' ? '#ffd23c' : '#ffffff' });
  spawn('dust', l.x, LAY.streetY, 4, { angle: -Math.PI / 2, spread: 1, min: 10, max: 40, g: -10, size: 3, life: 0.4, col: 'rgba(200,190,180,1)' });
  popup(T('miss'), l.x, LAY.streetY - 40, '#c8c8d8', 17, 0.8);
  Snd.thud(0.25);
  UI.updateHud();
}

function addShake(a) { G.shake = Math.min(14, Math.max(G.shake, a)); }

/* ---------------- tutorial aim helper ---------------- */
function simulate(x, y, vx, vy, type, steps, wind, cb) {
  const mp = mailParams(type), dt = 1 / 60;
  for (let i = 0; i < steps; i++) {
    vx += wind * mp.wind * dt; vy += mp.g * dt; vx *= Math.exp(-mp.drag * dt);
    x += vx * dt; y += vy * dt;
    if (cb(x, y, vx, vy, i) === false) return;
  }
}
function findAim(w) {
  const b = { x: LAY.perch.x + 39, y: LAY.perch.y - 48 };
  let best = null;
  for (let a = -170; a <= -10; a += 2.5) {
    const ar = a * Math.PI / 180;
    for (let p = 0.15; p <= 1; p += 0.025) {
      const sp = lerp(VMIN, VMAX, p);
      let score = 1e9;
      simulate(b.x, b.y, Math.cos(ar) * sp, Math.sin(ar) * sp, 'env', 150, 0, (x, y, vx, vy) => {
        if (vy > ENTER_VY && Math.abs(x - w.x) < LAY.winW / 2 && Math.abs(y - w.y) < LAY.winH / 2) { score = Math.hypot(x - w.x, y - w.y); return false; }
        if (y > LAY.streetY) return false;
      });
      if (score < 1e9 && (!best || score + Math.abs(p - 0.6) * 10 < best.score)) best = { score: score + Math.abs(p - 0.6) * 10, ar, p };
    }
  }
  return best;
}

/* ---------------- flow: clear / over ---------------- */
function levelClear() {
  if (G.ended) return;
  G.ended = true;
  setMode('clear');
  Snd.fanfare(); vibrate(40);
  for (const w of G.windows) if (w.state === 'open' || w.state === 'warn' || w.state === 'opening') { w.state = 'delivered'; w.t = 0.3; }
  for (let i = 0; i < 4; i++) spawn('confetti', rand(40, W - 40), LAY.roofY, 18, { angle: Math.PI / 2, spread: 1.2, min: 40, max: 200, g: 300, size: 7, life: 1.8, cols: ['#e8673c', '#ffc93c', '#2fa59b', '#ff7aa8', '#ffffff'] });
  pigExpr('happy', 3); G.pig.wingT = 0.8;
  const acc = G.throws ? G.hits / G.throws : 1;
  const stars = 1 + (G.heartsLost === 0 ? 1 : 0) + (acc >= 0.6 ? 1 : 0);
  save.coins += G.coinsLevel;
  save.maxLevel = Math.max(save.maxLevel, G.level + 1);
  save.stars[G.level] = Math.max(save.stars[G.level] || 0, stars);
  const newBest = G.score > save.best;
  if (newBest) save.best = G.score;
  persist();
  setTimeout(() => UI.showClear(stars, acc, newBest), 1300);
}
function gameOver() {
  if (G.ended) return;
  G.ended = true;
  setMode('over');
  Snd.gameover(); vibrate(120);
  pigExpr('startled', 2.5);
  save.coins += G.coinsLevel;
  const newBest = G.score > save.best;
  if (newBest) save.best = G.score;
  persist();
  setTimeout(() => UI.showOver(newBest), 1100);
}
function continueRun() {
  G.ended = false; G.continued = true; G.hearts = 2;
  save.coins -= G.coinsLevel; // these are re-added when the level ends
  persist();
  for (const w of G.windows) if (w.state !== 'closed') { w.state = 'closed'; w.closure = 1; w.res = null; w.cool = 0.5; }
  G.letters = []; G.spawnT = 1;
  setMode('play');
  UI.updateHud(true);
}

/* ---------------- main update ---------------- */
function update(dt) {
  G.t += dt; G.modeT += dt;
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  const play = G.mode === 'play';
  if (G.mode === 'intro' && G.modeT > 2.1) setMode('play');
  if (play) {
    G.spawnT -= dt;
    if (G.spawnT <= 0 && activeTargets() < G.P.maxTargets) { spawnTarget(); G.spawnT = G.P.gap + rand(0, 0.7); }
  }
  if (G.mode === 'menu') attractUpdate(dt);
  updateWindows(dt, play);
  updateCats(dt);
  updateWind(dt, play);
  updateLetters(dt);
  updatePigeon(dt);
  updateParts(dt, G.wind.cur);
  for (const c of G.clouds) { c.x += (c.v + G.wind.cur * 0.06) * dt; if (c.x > W + 80) c.x = -80; if (c.x < -80) c.x = W + 80; }
  for (const b of G.birds) { b.x += b.v * dt; b.ph += dt * 6; if (b.x > W + 30) b.x = -30; if (b.x < -30) b.x = W + 30; }
  if (Math.random() < dt * 2.5 && LAY.chim) { const cx = pick(LAY.chim); spawn('smoke', cx + 9, LAY.roofY - 80, 1, { angle: -Math.PI / 2, spread: 0.3, min: 8, max: 18, vx: G.wind.cur * 0.1, g: -6, drag: 0.3, size: 5, life: 2.4, col: '#e8e4ea' }); }
  G.shake *= Math.exp(-dt * 9);
  if (G.flash > 0) G.flash -= dt;
}

/** Menu background: windows open and close by themselves. */
function attractUpdate(dt) {
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    G.spawnT = rand(1, 2.2);
    const open = G.windows.filter((w) => w.state === 'open');
    if (open.length > 2 || (open.length && Math.random() < 0.4)) { const w = pick(open); w.state = 'delivered'; w.t = 0; }
    else { const c = G.windows.filter((w) => w.state === 'closed' && w.cool <= 0); if (c.length) { const w = pick(c); openWindow(w, { vip: Math.random() < 0.2 }); w.total = w.timer = 99; } }
  }
  if (Math.random() < dt * 0.25) { G.pig.wingT = 0.3; pigExpr(Math.random() < 0.5 ? 'happy' : 'normal', 0.8); }
}

/* ---------------- rendering ---------------- */
let CLOUD = null;
function cloudSprite() {
  const { c, g } = makeLayer(120, 60);
  g.fillStyle = '#ffffff';
  [[30, 38, 18], [52, 28, 22], [76, 34, 18], [92, 42, 13], [56, 44, 16]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
  return c;
}

function render() {
  const t = G.t;
  const s = SKYCFG || skyFor(1);
  const k = SC * DPR;
  const sx = (Math.random() - 0.5) * G.shake * 2, sy = (Math.random() - 0.5) * G.shake * 2;
  ctx.setTransform(k, 0, 0, k, sx * k, sy * k);
  ctx.fillStyle = '#2a2238'; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (SKY) ctx.drawImage(SKY, 0, 0, W, H);
  // clouds & birds
  if (!CLOUD) CLOUD = cloudSprite();
  ctx.globalAlpha = s.night > 0.6 ? 0.25 : 0.85;
  for (const c of G.clouds) ctx.drawImage(CLOUD, c.x - 60 * c.s, c.y - 30 * c.s, 120 * c.s, 60 * c.s);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = s.night > 0.6 ? 'rgba(220,220,240,.5)' : '#3d3a4a'; ctx.lineWidth = 1.6;
  for (const b of G.birds) {
    const f = Math.sin(b.ph) * 4;
    ctx.beginPath(); ctx.moveTo(b.x - 7, b.y - f); ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y); ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 7, b.y - f); ctx.stroke();
  }
  if (FACADE) ctx.drawImage(FACADE, 0, 0, W, H);
  // windows
  const night = s.night;
  for (const w of G.windows) {
    if (w.rattle > 0) { ctx.save(); ctx.translate(Math.sin(t * 70) * 1.5 * w.rattle / 0.3, 0); drawWindowDyn(ctx, w, t, night); ctx.restore(); }
    else drawWindowDyn(ctx, w, t, night);
    if (w.vip && (w.state === 'open' || w.state === 'warn' || w.state === 'opening')) {
      ctx.strokeStyle = `rgba(255,214,70,${0.7 + 0.3 * Math.sin(t * 8)})`; ctx.lineWidth = 4;
      ctx.strokeRect(w.x - LAY.winW / 2 - 6, w.y - LAY.winH / 2 - 6, LAY.winW + 12, LAY.winH + 12);
      if (Math.random() < 0.3) spawn('spark', w.x + rand(-LAY.winW / 2, LAY.winW / 2) * 1.1, w.y + rand(-LAY.winH / 2, LAY.winH / 2) * 1.1, 1, { min: 0, max: 10, g: -10, size: 3, life: 0.5, col: '#fff2a0' });
    }
  }
  for (const cat of G.cats) drawCat(ctx, cat, t);
  for (const w of G.windows) if ((w.state === 'opening' || w.state === 'open' || w.state === 'warn') && G.mode !== 'menu') drawBadge(ctx, w, t);
  // warm light pools at night
  if (night > 0.2) {
    ctx.globalCompositeOperation = 'lighter';
    const p = LAY.perch;
    const lg = ctx.createRadialGradient(p.x, p.y + 20, 4, p.x, p.y + 20, 110);
    lg.addColorStop(0, `rgba(255,200,110,${0.45 * night})`); lg.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(p.x - 110, p.y - 90, 220, 220);
    for (const w of G.windows) {
      if (w.state === 'closed' && !w.lit) continue;
      const wg = ctx.createRadialGradient(w.x, w.y, 6, w.x, w.y, 62);
      wg.addColorStop(0, `rgba(255,180,90,${0.16 * night})`); wg.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = wg; ctx.fillRect(w.x - 62, w.y - 62, 124, 124);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const ln of G.lines) drawLine(ctx, ln, t);
  // mail in flight
  for (const l of G.letters) {
    if (l.trail.length > 3) {
      ctx.strokeStyle = l.type === 'gold' ? 'rgba(255,220,80,.45)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(l.trail[0], l.trail[1]);
      for (let i = 2; i < l.trail.length; i += 2) ctx.lineTo(l.trail[i], l.trail[i + 1]);
      ctx.stroke();
    }
    const sp = Math.hypot(l.vx, l.vy);
    const st = clamp(sp / 2400, 0, 0.25);
    ctx.save(); ctx.translate(l.x, l.y);
    const va = Math.atan2(l.vy, l.vx);
    ctx.rotate(va); ctx.scale(1 + st, 1 - st); ctx.rotate(-va + l.rot);
    drawMailShape(ctx, l.type, l.type === 'parcel' ? 1.05 : 1);
    ctx.restore();
  }
  // pigeon (in the menu it poses big between the logo and the buttons)
  const p = G.pig, menu = G.mode === 'menu' && G.menuPigY;
  const pp = menu ? { x: LAY.cx + 10, y: G.menuPigY } : LAY.perch;
  const ps = menu ? 2.4 : 1;
  if (menu) {
    ctx.fillStyle = 'rgba(42,34,56,.35)'; ctx.beginPath(); ctx.ellipse(pp.x, pp.y + 2, 46, 9, 0, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(pp.x, pp.y + (menu ? Math.sin(t * 2) * 3 : 0)); ctx.scale(ps, ps);
  ctx.rotate(p.lean * p.face);
  ctx.scale(PIG_SCALE * p.face * (1 + p.sq), PIG_SCALE * (1 - p.sq));
  drawPigeonLocal(ctx, {
    skin: save.skin, hat: save.hat, wing: p.wing, expr: p.expr, blink: p.blinkT < 0, bob: G.drag ? 0 : Math.sin(t * 4.2) * 1.3,
    letter: menu ? 'env' : (G.mode === 'play' || G.mode === 'intro') && p.reload <= 0 ? G.nextType : null, gold: G.nextType === 'gold',
  }, t);
  ctx.restore();
  // aiming
  if (G.drag && G.mode === 'play' && G.drag.d > 14) drawAim();
  if (G.tut && G.mode === 'play' && G.tutAim && !G.drag) drawTutorial();
  drawParts(ctx);
  drawPopups(ctx);
  if (G.mode !== 'menu') drawWindsock();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(20,10,30,0)'); vg.addColorStop(1, `rgba(20,10,30,${0.25 + night * 0.25})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (G.mode === 'intro') drawIntro();
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,240,180,${G.flash})`; ctx.fillRect(0, 0, W, H); }
}

function drawAim() {
  const v = launchVel(G.drag);
  const face = Math.abs(v.vx) > 40 ? (v.vx > 0 ? 1 : -1) : G.pig.face;
  const b = { x: LAY.perch.x + 39 * face, y: LAY.perch.y - 48 };
  const gold = G.nextType === 'gold';
  const steps = Math.round(lerp(40, 66, v.p));
  simulate(b.x, b.y, v.vx, v.vy, G.nextType, steps, G.wind.cur, (x, y, vx, vy, i) => {
    if (i % 3 !== 0) return;
    const f = 1 - i / steps;
    ctx.fillStyle = gold ? `rgba(255,214,60,${f})` : `rgba(255,255,255,${f})`;
    ctx.strokeStyle = `rgba(42,34,56,${f * 0.6})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, 1.8 + f * 2.6, 0, TAU); ctx.fill(); ctx.stroke();
  });
  // pull band: from the touch anchor to the finger
  const d = G.drag;
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(d.sx, d.sy); ctx.lineTo(d.x, d.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(d.sx, d.sy, 10, 0, TAU); ctx.fill();
  const pc = v.p > 0.85 ? '#ff6a4a' : v.p > 0.5 ? '#ffc93c' : '#7dffb0';
  ctx.strokeStyle = pc; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(d.x, d.y, 16, -Math.PI / 2, -Math.PI / 2 + TAU * v.p); ctx.stroke();
}

function drawTutorial() {
  const a = G.tutAim;
  const cyc = (G.t % 2) / 2;
  const pull = smooth(clamp(cyc / 0.6, 0, 1));
  const ax = LAY.perch.x + 40, ay = LAY.perch.y + 6;
  const d = a.p * (PULL_MAX - 14) + 14;
  const hx = ax - Math.cos(a.ar) * d * pull, hy = ay - Math.sin(a.ar) * d * pull;
  // ghost trajectory
  if (cyc < 0.8) {
    const b = { x: LAY.perch.x + 39, y: LAY.perch.y - 48 }, sp = lerp(VMIN, VMAX, a.p);
    simulate(b.x, b.y, Math.cos(a.ar) * sp, Math.sin(a.ar) * sp, 'env', 70, 0, (x, y, vx, vy, i) => {
      if (i % 4) return;
      ctx.fillStyle = `rgba(255,255,255,${0.5 * pull * (1 - i / 70)})`; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
    });
  }
  ctx.globalAlpha = cyc > 0.8 ? 1 - (cyc - 0.8) / 0.2 : 1;
  if (cyc < 0.08 || (cyc > 0.6 && cyc < 0.7)) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 14 + (cyc % 0.1) * 120, 0, TAU); ctx.stroke(); }
  drawHand(ctx, hx, hy, cyc < 0.6);
  ctx.globalAlpha = 1;
  ctx.font = "900 22px 'Trebuchet MS', Arial"; ctx.lineWidth = 6; ctx.strokeStyle = '#2a2238'; ctx.fillStyle = '#ffe680'; ctx.lineJoin = 'round';
  const msg = T(G.tut === 1 ? 'tut1' : 'tut2');
  const ty = LAY.perch.y - 92;
  ctx.strokeText(msg, LAY.cx, ty); ctx.fillText(msg, LAY.cx, ty);
}

/** Cartoon pointing hand; its fingertip is at (x, y). */
function drawHand(g, x, y, pressed) {
  g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(pressed ? 0.95 : 1, pressed ? 0.95 : 1);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2238'; g.lineWidth = 2.5; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-5, 2); g.lineTo(-5, 26); // index finger
  g.quadraticCurveTo(-5, 34, -12, 34); g.quadraticCurveTo(-20, 32, -18, 40); // thumb
  g.quadraticCurveTo(-12, 56, 4, 60); g.lineTo(18, 60);
  g.quadraticCurveTo(24, 50, 22, 38); g.lineTo(22, 30); g.quadraticCurveTo(16, 26, 13, 30);
  g.quadraticCurveTo(9, 25, 5, 28); g.lineTo(5, 2); g.quadraticCurveTo(0, -5, -5, 2);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(5, 30); g.lineTo(5, 38); g.moveTo(13, 30); g.lineTo(13, 38); g.stroke();
  g.fillStyle = '#e8673c'; g.fillRect(-6, 58, 26, 8); g.strokeRect(-6, 58, 26, 8);
  g.restore();
}

function drawWindsock() {
  const x = W / 2, y = G.hudY;
  const wv = G.wind.cur, a = Math.abs(wv);
  if (G.P.windAmp <= 0 && a < 5) return;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(42,34,56,.75)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-58, -13, 116, 26, 13) : ctx.rect(-58, -13, 116, 26); ctx.fill();
  ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 2; ctx.stroke();
  // pole + sock
  ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2;
  const dir = wv >= 0 ? 1 : -1, px = -dir * 40;
  ctx.beginPath(); ctx.moveTo(px, 9); ctx.lineTo(px, -9); ctx.stroke();
  const len = 12 + clamp(a / 230, 0, 1) * 34, droop = (1 - clamp(a / 160, 0, 1)) * 8;
  for (let i = 0; i < 4; i++) {
    const s0 = i / 4, s1 = (i + 1) / 4;
    const flap = Math.sin(G.t * 12 - i) * 1.5 * clamp(a / 100, 0, 1);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5a3a';
    ctx.beginPath();
    ctx.moveTo(px + dir * len * s0, -7 + 2 * s0 + droop * s0 * s0 + flap);
    ctx.lineTo(px + dir * len * s1, -7 + 2 * s1 + droop * s1 * s1 + flap);
    ctx.lineTo(px + dir * len * s1, 1 - 2 * s1 + droop * s1 * s1 + flap);
    ctx.lineTo(px + dir * len * s0, 1 - 2 * s0 + droop * s0 * s0 + flap);
    ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = "900 12px 'Trebuchet MS', Arial"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const kmh = Math.round(a / 9);
  ctx.fillText((wv < -3 ? '◀ ' : '') + kmh + ' km/h' + (wv > 3 ? ' ▶' : ''), dir * 14, 0.5);
  ctx.restore();
}

function drawIntro() {
  const t = G.modeT;
  const inT = easeOutBack(clamp(t / 0.45, 0, 1));
  const out = t > 1.7 ? clamp((t - 1.7) / 0.4, 0, 1) : 0;
  const y = H * 0.4 - out * 40;
  ctx.save(); ctx.globalAlpha = 1 - out;
  ctx.fillStyle = 'rgba(42,34,56,.78)';
  ctx.fillRect(0, y - 58 * inT, W, 116 * inT);
  ctx.translate(W / 2, y); ctx.scale(inT, inT);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = "900 40px 'Trebuchet MS', Arial"; ctx.lineWidth = 8; ctx.strokeStyle = '#2a2238';
  ctx.strokeText(T('levelN', G.level), 0, -24); ctx.fillStyle = '#ffc93c'; ctx.fillText(T('levelN', G.level), 0, -24);
  ctx.font = "800 17px 'Trebuchet MS', Arial"; ctx.fillStyle = '#fff6e6'; ctx.fillText(levelLabel(G.level) + ' · ' + T('deliver', G.P.quota), 0, 10);
  const news = levelNews(G.level);
  if (news) { ctx.font = "900 17px 'Trebuchet MS', Arial"; ctx.fillStyle = '#ff9a6a'; ctx.fillText(T(news), 0, 36); }
  ctx.restore();
}

/* ---------------- input ---------------- */
function toLogical(e) { return { x: e.clientX / SC, y: e.clientY / SC }; }
cv.addEventListener('pointerdown', (e) => {
  Snd.init();
  if (G.mode !== 'play' || G.drag) return;
  if (G.pig.reload > 0) return;
  const q = toLogical(e);
  G.drag = { id: e.pointerId, sx: q.x, sy: q.y, x: q.x, y: q.y, p: 0, d: 0, lastP: 0 };
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
cv.addEventListener('pointermove', (e) => {
  const d = G.drag;
  if (!d || e.pointerId !== d.id) return;
  const q = toLogical(e);
  d.x = q.x; d.y = q.y;
  const v = launchVel(d);
  d.p = v.p; d.d = v.d;
  if (Math.abs(v.vx) > 40) G.pig.face = v.vx > 0 ? 1 : -1;
  G.pig.sq = 0.1 * v.p; // crouch while pulling
  const step = Math.floor(v.p * 6);
  if (step !== d.lastP) { d.lastP = step; Snd.stretch(v.p); if (step > 0) vibrate(4); }
});
function endDrag(e) {
  const d = G.drag;
  if (!d || e.pointerId !== d.id) return;
  G.drag = null;
  if (G.mode !== 'play') return;
  const v = launchVel(d);
  if (v.d > 18) throwMail(v);
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', (e) => { if (G.drag && e.pointerId === G.drag.id) G.drag = null; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  if (G.mode !== 'paused') update(dt);
  render();
  requestAnimationFrame(frame);
}
