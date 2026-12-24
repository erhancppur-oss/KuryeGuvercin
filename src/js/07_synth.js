// =====================================================================
//  Sound engine: every sound is physically modelled on the device
//  (struck bodies, noise, vocal formants, bubbles) and played through a room.
//  A game fills SOUNDS {name: [variations, render(i), reverb send]} and calls Synth.play().
// =====================================================================
const SynthLib = (() => {
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
const Dsp = {
  sr: 44100,
  buf(sec) { return new Float32Array(Math.ceil(sec * this.sr)); },
  // struck body: modes = [freq, decay seconds, level], optional pitch drop in the first milliseconds
  modes(out, at, modes, vol = 1, drop = 0) {
    const sr = this.sr, s0 = (at * sr) | 0;
    for (const [f, dec, a] of modes) {
      if (f > sr * 0.45) continue;
      const n = Math.min(out.length - s0, (dec * 5 * sr) | 0), k = Math.exp(-1 / (dec * sr)); let e = a * vol, ph = 0;
      for (let i = 0; i < n; i++) { ph += TAU * f * (1 + drop * Math.exp(-i / (0.012 * sr))) / sr; out[s0 + i] += Math.sin(ph) * e * Math.min(1, i / 12); e *= k; }
    }
    return out;
  },
  // noise burst with its own envelope and band (lo..hi one-pole pair)
  noise(out, at, dur, vol, lo, hi, att = 0.001, curve = 5) {
    const sr = this.sr, s0 = (at * sr) | 0, n = Math.min(out.length - s0, (dur * sr) | 0), a = 1 - Math.exp(-TAU * hi / sr), b = 1 - Math.exp(-TAU * lo / sr); let l = 0, l2 = 0, h = 0;
    for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * a; l2 += (l - l2) * a; h += (l2 - h) * b; const t = i / n; out[s0 + i] += (l2 - h) * vol * Math.min(1, i / (att * sr)) * Math.exp(-t * curve) * (1 - t); }
    return out;
  },
  // resonant filter over a whole buffer; f may be a function of time
  bp(x, f, q, gain = 1) {
    const sr = this.sr, y = new Float32Array(x.length); let l = 0, b = 0; const fn = typeof f === 'function';
    let c = fn ? 0 : 2 * Math.sin(Math.PI * Math.min(f, sr / 7) / sr);
    for (let i = 0; i < x.length; i++) { if (fn && !(i & 31)) c = 2 * Math.sin(Math.PI * Math.min(f(i / sr), sr / 7) / sr); const h = x[i] - l - b / q; b += c * h; l += c * b; y[i] = b * gain; }
    return y;
  },
  mix(out, x, vol = 1, at = 0) { const o = (at * this.sr) | 0; for (let i = 0; i < x.length && i + o < out.length; i++) out[i + o] += x[i] * vol; return out; },
  norm(x, peak = 0.9) { let m = 1e-6; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } const g = peak / m; for (let i = 0; i < x.length; i++) x[i] *= g; const f = Math.min(x.length, 400); for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f; return x; },
  // voiced source (glottal pulses with jitter) through moving formants
  voice(sec, pitch, formants, amp, breath = 0.04) {
    const n = this.buf(sec), sr = this.sr; let ph = 0, jit = 0;
    for (let i = 0; i < n.length; i++) { const t = i / sr; if (!(i & 127)) jit = jit * 0.8 + (Math.random() - 0.5) * 0.012; ph += pitch(t) * (1 + jit) / sr; ph -= Math.floor(ph); const g = ph < 0.6 ? Math.sin(Math.PI * ph / 0.6) : 0; n[i] = ((g * g - 0.3) + (Math.random() * 2 - 1) * breath * (0.4 + g)) * amp(t); }
    const d = new Float32Array(n.length); for (let i = 1; i < n.length; i++) d[i] = n[i] - n[i - 1] * 0.94;
    const o = this.buf(sec); formants.forEach(([f, q, a]) => this.mix(o, this.bp(d, f, q), a)); return o;
  }
};
const seg = (pts) => t => { for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], smooth(clamp((t - a[0]) / (b[0] - a[0]), 0, 1))); } return pts[pts.length - 1][1]; };
// random grains: many tiny struck fragments
function grains(out, n, t0, spread, f0, f1, d0, d1, vol) {
  for (let i = 0; i < n; i++) { const t = t0 + Math.pow(Math.random(), 1.8) * spread, f = f0 * Math.pow(f1 / f0, Math.random()), v = vol * Math.pow(Math.random(), 1.5) * (1 - 0.6 * (t - t0) / spread), d = d0 + Math.random() * (d1 - d0); Dsp.modes(out, t, [[f, d, 1], [f * 1.52, d * 0.7, 0.55], [f * 2.31, d * 0.45, 0.35]], v); }
}
const D = Dsp;
// music note: electric piano (FM tine) or plucked upright bass, one buffer per pitch
function renderNote(kind, m) {
  const f = 440 * Math.pow(2, (m - 69) / 12), sr = Dsp.sr; let o;
  if (kind === 'ep') { o = D.buf(2.4); for (let i = 0; i < o.length; i++) { const t = i / sr, a = Math.min(1, t * 260); const md = Math.sin(TAU * f * t) * (0.9 * Math.exp(-t * 3) + 0.22), tn = Math.sin(TAU * f * 14 * t) * 0.13 * Math.exp(-t * 26); o[i] = Math.sin(TAU * f * t + md + tn) * Math.exp(-t * (1.1 + f / 700)) * a; } }
  else { const N = Math.round(sr / f), d = new Float32Array(N); let l = 0; o = D.buf(1.1); for (let i = 0; i < N; i++) { l += ((Math.random() * 2 - 1) - l) * 0.16; d[i] = l; } let p = 0, prev = 0; for (let i = 0; i < o.length; i++) { const v = d[p], q = (v + prev) * 0.4985; prev = v; d[p] = q; p = (p + 1) % N; const t = i / sr; o[i] = v * 1.6 + Math.sin(TAU * f * t) * 0.16 * Math.exp(-t * 4); } }
  return D.norm(o, 0.8);
}

// rising (or falling) sine chirp of an air bubble: the sound of water
function bubble(out, at, f, dur, vol, rise = 0.6) { const sr = Dsp.sr, s0 = (at * sr) | 0, n = (dur * 5 * sr) | 0; let ph = 0; for (let i = 0; i < n && s0 + i < out.length; i++) { const t = i / sr; ph += TAU * f * (1 + rise * t / (dur * 5)) / sr; out[s0 + i] += Math.sin(ph) * Math.exp(-t / dur) * Math.min(1, i / 30) * vol; } return out; }
// soft mallet tone (marimba / glockenspiel): kind 0 wood, 1 metal, 2 glass
function mallet(out, at, f, vol = 1, kind = 0) { const m = kind === 1 ? [[1, .7, 1], [2.76, .35, .35], [5.4, .16, .2], [8.9, .07, .1]] : kind === 2 ? [[1, .55, 1], [2.32, .4, .3], [4.25, .22, .18], [6.63, .1, .1]] : [[1, .26, 1], [3.93, .08, .32], [9.2, .025, .14]]; Dsp.modes(out, at, m.map(([r, d, a]) => [f * r, d * Math.min(1.4, 600 / f + .35), a]), vol); Dsp.noise(out, at, .006, .3 * vol, 800, 7000); return out; }
return { TAU, clamp, lerp, smooth, Dsp, seg, grains, renderNote, bubble, mallet };
})();

const Synth = {
  ctx: null, out: null, sfx: null, mus: null, rev: null, bank: {}, last: {}, notes: {}, queue: [], SOUNDS: {}, muted: false, room: { size: 1.1, bright: 0.5, wet: 1.2 },
  /** Call once from a user gesture; opts.first = names to prepare first. */
  init(sounds, opts = {}) {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    const c = this.ctx = new AC(), L = SynthLib; this.SOUNDS = sounds; L.Dsp.sr = c.sampleRate; Object.assign(this.room, opts.room || {});
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.2; comp.connect(c.destination);
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.95; this.out.connect(comp);
    this.sfx = c.createGain(); this.sfx.connect(this.out); this.mus = c.createGain(); this.mus.connect(this.out);
    const R = this.room, n = c.sampleRate * R.size | 0, ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, a = R.bright * Math.exp(-t * 2.4) + 0.06; l += ((Math.random() * 2 - 1) - l) * a; d[i] = t < 0.008 ? 0 : l * Math.exp(-t * 5.5 / R.size); } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = R.wet; this.rev.connect(rg); rg.connect(this.sfx);
    const names = Object.keys(sounds), first = (opts.first || []).filter(k => sounds[k]);
    first.concat(names.filter(k => first.indexOf(k) < 0)).forEach(k => { for (let i = 0; i < sounds[k][0]; i++) this.queue.push([k, i]); });
    (opts.notes || []).forEach(([k, m]) => this.queue.push(['note', k + ':' + m]));
    const slow = () => { const q = this.queue.shift(); if (!q) return; if (q[0] === 'note') { const [k, m] = q[1].split(':'); this.note(k, +m, true); } else this.get(q[0], q[1], true); setTimeout(slow, 30); };
    try {
      const m = o => '{' + Object.keys(o).filter(k => k !== 'sr').map(k => o[k].toString()).join(',\n') + '}';
      const src = `'use strict';const TAU=Math.PI*2,clamp=${L.clamp},lerp=${L.lerp},smooth=${L.smooth};const Dsp=${m(L.Dsp)};Dsp.sr=${L.Dsp.sr};const D=Dsp,seg=${L.seg};${L.grains}\n${L.renderNote}\n${L.bubble}\n${L.mallet}\n${Object.keys(opts.lib || {}).map(k => 'const ' + k + '=' + opts.lib[k]).join(';')};
const S={${names.map(k => k + ':' + sounds[k][1]).join(',\n')}};onmessage=e=>{const [n,i]=e.data;let d;if(n==='note'){const [k,m]=i.split(':');d=renderNote(k,+m);}else d=S[n](i);postMessage([n,i,d],[d.buffer]);};`;
      const w = this.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))), left = this.queue.slice(); let k = left.length;
      w.onmessage = e => { const [nm, i, d] = e.data; if (nm === 'note') this.notes[i] = this.wrap(d); else this.bank[nm + i] = this.wrap(d); this.queue.shift(); if (!--k) { w.terminate(); this.ready = true; } };
      w.onerror = () => { w.terminate(); this.worker = null; slow(); };
      left.forEach(q => w.postMessage(q));
    } catch (e) { this.worker = null; setTimeout(slow, 30); }
    return true;
  },
  wrap(d) { const b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate); b.getChannelData(0).set(d); return b; },
  get(n, i, force) { const k = n + i; if (this.bank[k]) return this.bank[k]; if (this.worker && !force) return null; return (this.bank[k] = this.wrap(this.SOUNDS[n][1](i))); },
  note(k, m, force) { const id = k + ':' + m; if (this.notes[id]) return this.notes[id]; if (this.worker && !force) return null; return (this.notes[id] = this.wrap(SynthLib.renderNote(k, m))); },
  setMute(m) { this.muted = m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 0.95, this.ctx.currentTime, 0.04); },
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  /** o: vol, rate, pan, delay, lp, send, exact, i, dest */
  play(n, o = {}) {
    const S = this.SOUNDS[n]; if (!this.ctx || !S || this.ctx.state !== 'running') return null;
    const c = this.ctx; let i = o.i != null ? o.i % S[0] : (Math.random() * S[0]) | 0; if (o.i == null && S[0] > 1 && i === this.last[n]) i = (i + 1) % S[0]; this.last[n] = i;
    const b = this.get(n, i); if (!b) return null;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = (o.rate || 1) * (o.exact ? 1 : 0.97 + Math.random() * 0.06); g.gain.value = o.vol == null ? 0.7 : o.vol;
    let e = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; e.connect(f); e = f; s.filter = f; }
    e.connect(g); e = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, o.pan)); g.connect(p); e = p; }
    e.connect(o.dest || this.sfx); const sv = o.send == null ? (S[2] || 0) : o.send; if (sv > 0) { const w = c.createGain(); w.gain.value = sv; e.connect(w); w.connect(this.rev); }
    s.start(c.currentTime + (o.delay || 0)); s.gain = g; return s;
  },
};
