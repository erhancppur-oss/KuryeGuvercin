/* =====================================================================
 * 10_audio — modelled sounds (07_synth): feathers, wood on stone, paper,
 * brass bells, real voices for the pigeon and the cats, wind and a street.
 * ===================================================================== */
const { Dsp, Dsp: D, seg, grains, bubble, mallet } = SynthLib;
const air = (o, sec, f, e, q, v) => { const r = D.buf(sec); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; const y = D.bp(r, f, q); for (let i = 0; i < y.length && i < o.length; i++) o[i] += y[i] * e(i / Dsp.sr) * v; return o; };
const PIGEON_SOUNDS = {
  // three strokes: air pushed by the wing, then the primaries clap
  flap: [3, (i) => { const o = D.buf(.5); for (let k = 0; k < 4; k++) { const t = k * .085 + Math.random() * .008; D.noise(o, t, .075, 1.2 - k * .2, 140, 1500 + i * 200, .012, 4); D.noise(o, t + .03, .018, .55 - k * .09, 1400, 6500, .001, 5); } return D.norm(o, .8); }, .2],
  whoosh: [4, (i) => { const o = D.buf(.55); air(o, .55, seg([[0, 420], [.12, 1700 + i * 260], [.5, 520]]), seg([[0, 0], [.07, 1], [.5, 0]]), 1.3, 1); for (let k = 0; k < 7; k++) D.noise(o, .02 + k * .022, .012, .35, 2200, 8000, .001, 4); return D.norm(o, .8); }, .2],
  stretch: [5, (i) => { const o = D.buf(.11), n = 5; for (let k = 0; k < n; k++) D.modes(o, k * .014 + Math.random() * .004, [[340 + i * 45, .009, .5], [820 + i * 70, .006, .4], [1500, .003, .2]]); return D.norm(o, .5); }, .08],
  thud: [4, (i) => { const o = D.buf(.45), k = 1 + (i - 1.5) * .06; D.modes(o, 0, [[128 * k, .045, 1], [262 * k, .032, .7], [487 * k, .02, .45], [905 * k, .011, .3], [1740 * k, .006, .2]], 1, .3); D.noise(o, 0, .02, 1.5, 500, 6000, .0005, 5); D.noise(o, .015, .16, .3, 900, 5000, .006, 5); return D.norm(o); }, .3],
  metal: [3, (i) => { const o = D.buf(1.1), f = 182 + i * 17; D.modes(o, 0, [[f, .16, 1], [f * 1.71, .22, .8], [f * 2.83, .16, .7], [f * 4.27, .1, .55], [f * 6.9, .06, .4], [f * 10.3, .03, .3]]); for (let k = 0; k < 14; k++) D.noise(o, .01 + k * .018 + Math.random() * .01, .012, .7 * Math.exp(-k * .2), 1500, 9000, .0004, 4); return D.norm(o, .85); }, .35],
  bonk: [3, (i) => { const o = D.buf(.3); D.modes(o, 0, [[395 + i * 30, .035, 1], [1010 + i * 60, .018, .5], [2300, .006, .3]], 1, .15); D.noise(o, 0, .006, 1, 1000, 8000); return D.norm(o, .8); }, .2],
  cloth: [3, (i) => { const o = D.buf(.55); D.noise(o, 0, .09, 1.6, 90, 900, .008, 4); for (let k = 0; k < 5; k++) D.noise(o, .03 + k * .055, .07, .75 - k * .13, 300, 2600 + i * 300, .015, 4); return D.norm(o, .8); }, .15],
  bell: [1, () => { const o = D.buf(2.1); mallet(o, 0, 783.99, 1, 1); D.modes(o, 0, [[783.99 * 2.01, .5, .22]]); D.noise(o, 0, .003, .5, 3000, 12000); return D.norm(o, .8); }, .45],
  bar: [1, () => { const o = D.buf(.9); mallet(o, 0, 523.25, 1, 0); return D.norm(o, .85); }, .3],
  glass: [1, () => { const o = D.buf(1.6); mallet(o, 0, 1568, 1, 2); return D.norm(o, .7); }, .5],
  // letter lands on the parquet: paper slap and slide
  paper: [4, (i) => { const o = D.buf(.35); D.noise(o, 0, .02, 1.6, 700, 7000, .0006, 5); D.modes(o, 0, [[310 + i * 30, .012, .6]]); D.noise(o, .03, .2, .45, 1800, 8000, .03, 3); return D.norm(o, .8); }, .2],
  // rubber stamp: wood on pad, then a coin settling
  stamp: [2, (i) => { const o = D.buf(.3); D.modes(o, 0, [[96, .04, 1], [214 + i * 12, .026, .7], [640, .01, .4]], 1, .4); D.noise(o, 0, .012, 1.3, 400, 5000); return D.norm(o, .9); }, .15],
  coin: [4, (i) => { const o = D.buf(.7), f = [2480, 2710, 2960, 3240][i]; D.modes(o, 0, [[f, .11, 1], [f * 1.009, .09, .5], [f * 1.57, .08, .6], [f * 2.31, .05, .4], [f * 3.14, .025, .25]]); D.noise(o, 0, .003, .8, 3000, 14000); D.modes(o, .05, [[f * 1.02, .05, .3], [f * 1.61, .04, .2]]); return D.norm(o, .7); }, .2],
  meow: [4, (i) => { const L = .85 + i * .08, p = 1 + (i - 1.5) * .09; const o = D.voice(L, seg([[0, 430 * p], [.16, 760 * p], [.42, 690 * p], [L, 390 * p]]), [[seg([[0, 480], [.2, 1050], [.5, 980], [L, 560]]), 5, 1], [seg([[0, 2100], [.2, 1750], [L, 1250]]), 7, .75], [3500, 7, .35]], seg([[0, 0], [.09, 1], [.5, .8], [L, 0]]), .05); return D.norm(o, .85); }, .3],
  hiss: [2, (i) => { const o = D.buf(.8); air(o, .8, seg([[0, 3200], [.15, 5200 + i * 500], [.8, 3900]]), seg([[0, 0], [.03, 1], [.35, .7], [.8, 0]]), .8, 1); D.noise(o, 0, .03, 1.2, 500, 3000); return D.norm(o, .7); }, .2],
  mew: [2, (i) => { const o = D.voice(.4, seg([[0, 690 + i * 60], [.1, 930], [.4, 640]]), [[1000, 5, 1], [2400, 6, .6]], seg([[0, 0], [.06, 1], [.4, 0]]), .05); return D.norm(o, .7); }, .3],
  coo: [4, (i) => { const p = 1 + (i - 1.5) * .06, L = 1; const o = D.voice(L, (t) => (seg([[0, 255], [.14, 320], [.3, 285], [.38, 300], [.6, 395], [1, 268]])(t) + Math.sin(t * 2 * Math.PI * 23) * 13) * p, [[420, 5, 1], [820, 4, .25]], seg([[0, 0], [.07, .8], [.25, .6], [.33, .1], [.46, 1], [.8, .7], [1, 0]]), .05); return D.norm(o, .85); }, .25],
  // shutters: latch, dry hinge, knock on the wall
  open: [3, (i) => { const o = D.buf(.6); D.modes(o, 0, [[1500 + i * 120, .008, .6], [2700, .005, .4]]); for (let k = 0; k < 12; k++) D.modes(o, .03 + k * .013, [[520 + k * 26 + i * 40, .008, .13], [1240 + k * 30, .005, .09]]); D.modes(o, .23, [[172 + i * 14, .035, 1], [395, .02, .6], [880, .01, .35]], 1, .2); D.noise(o, .23, .012, .9, 500, 5000); return D.norm(o, .8); }, .25],
  tick: [2, (i) => { const o = D.buf(.09); D.modes(o, 0, [[1650 + i * 350, .007, 1], [2900, .004, .5], [820, .008, .4]]); return D.norm(o, .6); }, .1],
  low: [1, () => { const o = D.buf(1.1); mallet(o, 0, 196, 1, 0); D.modes(o, 0, [[98, .22, .6]]); return D.norm(o, .85); }, .35],
  wind: [1, () => { const L = 8, o = D.buf(L), r = D.buf(L); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; const w = (k, a) => (t) => a * (1 + .4 * Math.sin(t / L * TAU * k) + .25 * Math.sin(t / L * TAU * (k + 3) + 2)); D.mix(o, D.bp(r, w(1, 420), 1.6), 1); D.mix(o, D.bp(r, w(2, 900), 5), .35); D.mix(o, D.bp(r, w(3, 1500), 8), .18); const x = D.sr * .8 | 0, n = o.length; for (let i = 0; i < x; i++) { const k = i / x; o[i] = o[i] * k + o[n - x + i] * (1 - k); } return D.norm(o.slice(0, n - x), .8); }, 0],
  // the street far below: hum, swifts, a distant bell
  street: [1, () => { const L = 12, o = D.buf(L); let b = 0; for (let i = 0; i < o.length; i++) { b = b * .995 + (Math.random() * 2 - 1) * .05; o[i] = b * (.7 + .2 * Math.sin(i / o.length * TAU * 2)); } for (let k = 0; k < 7; k++) { const t = Math.random() * (L - 2), n = 3 + Math.random() * 5 | 0; for (let j = 0; j < n; j++) { const s0 = (t + j * .11) * D.sr | 0, f = 3300 + Math.random() * 900; let ph = 0; for (let q = 0; q < .06 * D.sr; q++) { const u = q / (.06 * D.sr); ph += TAU * (f + 900 * Math.sin(u * 3)) / D.sr; o[s0 + q] += Math.sin(ph) * Math.sin(Math.PI * u) * .035; } } } return D.norm(o, .5); }, .2],
};
const Snd = (() => {
  const P = (n, o) => Synth.play(n, o), semi = (n) => Math.pow(2, n / 12);
  const tune = (n, notes, vol, gap, base = 0) => notes.forEach((s, i) => P(n, { vol, rate: semi(s), exact: true, delay: base + i * gap }));
  let wind = null, street = null, wv = 0;
  function loops() {
    if (!street) street = P('street', { vol: .3, loop: true, exact: true });
    if (!wind) { wind = P('wind', { vol: .0001, loop: true, exact: true, lp: 900 }); if (wind) setW(); }
    if (!street || !wind) setTimeout(loops, 300);
  }
  function setW() { const t = Synth.ctx.currentTime; wind.gain.gain.setTargetAtTime(wv < 0 ? .0001 : .05 + wv * .75, t, .5); wind.filter.frequency.setTargetAtTime(500 + Math.max(0, wv) * 3600, t, .5); }
  return {
    init() { Synth.muted = !!save.mute; const first = !Synth.ctx; if (Synth.init(PIGEON_SOUNDS, { first: ['click', 'tick', 'open', 'whoosh', 'coo', 'stretch', 'thud', 'paper', 'bell', 'street'], lib: { air }, room: { size: 1.3, bright: .42, wet: 1.1 } }) && first) loops(); },
    setMute: (m) => Synth.setMute(m), suspend() { if (Synth.ctx) Synth.ctx.suspend(); }, resume() { if (Synth.ctx) Synth.ctx.resume(); },
    setWind(s, playing) { wv = playing ? s : -1; if (wind) setW(); },
    flap() { P('flap', { vol: .55 }); }, whoosh(p = 1) { P('whoosh', { vol: .3 + .3 * p, rate: .85 + p * .3 }); }, stretch(p) { P('stretch', { vol: .3, rate: .9 + p * .6 }); },
    thud(big = 1) { P('thud', { vol: .25 + .55 * Math.min(1, big) }); }, metal() { P('metal', { vol: .55 }); }, bonk() { P('bonk', { vol: .5 }); }, cloth() { P('cloth', { vol: .7 }); },
    chime(combo = 0) { const b = Math.min(combo, 12); P('paper', { vol: .5 }); tune('bell', [b - 5, b, b + 4], .34, .06, .02); tune('bar', [b + 7], .3, 0, .14); },
    perfect() { tune('glass', [0, 5, 9], .3, .06, .16); }, coin() { P('stamp', { vol: .6 }); P('coin', { vol: .35, delay: .05 }); },
    meow() { P('meow', { vol: .55 }); }, hiss() { P('hiss', { vol: .45 }); P('cloth', { vol: .4 }); }, meowSoft() { P('mew', { vol: .25 }); },
    fanfare() { tune('bar', [0, 4, 7, 12, 7, 12], .6, .11); tune('bell', [0, 4, 7], .24, .02, .56); P('coo', { vol: .5, delay: .7 }); P('flap', { vol: .5, delay: .6 }); },
    lose() { tune('low', [5, 0, -5], .6, .12); P('coo', { vol: .3, rate: .8, exact: true, delay: .1 }); }, gameover() { tune('low', [12, 10, 7, 3], .6, .2); },
    click() { P('tick', { vol: .5 }); }, open() { P('open', { vol: .5 }); }, warn() { P('tick', { vol: .4, rate: 1.4 }); P('tick', { vol: .4, rate: 1.4, delay: .1 }); }, coo() { P('coo', { vol: .6 }); }, pop() { P('bonk', { vol: .3, rate: 1.7 }); },
  };
})();
