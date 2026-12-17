/* =====================================================================
 * 10_audio — every sound is synthesised with the Web Audio API
 * ===================================================================== */
const Snd = (() => {
  let ac = null, master = null, noiseBuf = null, windGain = null, windFilter = null;
  const VOL = 0.85;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain();
    master.gain.value = save.mute ? 0 : VOL;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // looping wind ambience, its level follows the in-game wind
    const src = ac.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    windFilter = ac.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 380; windFilter.Q.value = 0.7;
    windGain = ac.createGain(); windGain.gain.value = 0;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    src.start();
  }
  const ok = () => ac && master && !save.mute;

  function setMute(m) { if (master) master.gain.setTargetAtTime(m ? 0 : VOL, ac.currentTime, 0.05); }
  function suspend() { if (ac && ac.state === 'running') ac.suspend(); }
  function resume() { if (ac && ac.state === 'suspended') ac.resume(); }

  /** strength 0..1; quiet street hum at 0 */
  function setWind(strength, playing) {
    if (!ac) return;
    const t = ac.currentTime;
    windGain.gain.setTargetAtTime(playing ? 0.018 + strength * 0.14 : 0.0, t, 0.5);
    windFilter.frequency.setTargetAtTime(260 + strength * 760, t, 0.5);
  }

  function tone(type, f0, f1, dur, vol, delay = 0, attack = 0.006) {
    if (!ok()) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function noise(dur, vol, ftype, f0, f1, q = 1, delay = 0, attack = 0.004) {
    if (!ok()) return;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  return {
    init, setMute, setWind, suspend, resume,
    flap() { for (let i = 0; i < 3; i++) noise(0.07, 0.35, 'lowpass', 1400, 500, 1, i * 0.075); },
    whoosh(p = 1) { noise(0.28, 0.22 + 0.18 * p, 'bandpass', 500, 2600 * (0.6 + p * 0.5), 2.2); },
    stretch(p) { tone('sine', 180 + p * 220, 200 + p * 260, 0.05, 0.04); },
    thud(big = 1) {
      tone('sine', 150, 55, 0.2, 0.55 * big);
      noise(0.09, 0.3 * big, 'lowpass', 700, 200, 1);
      tone('square', 230, 180, 0.035, 0.06 * big, 0.01);
    },
    metal() { noise(0.25, 0.3, 'bandpass', 2400, 900, 4); tone('square', 120, 70, 0.22, 0.12); },
    bonk() { tone('triangle', 420, 260, 0.09, 0.22); noise(0.06, 0.15, 'highpass', 2000, 1500, 1); },
    cloth() { noise(0.22, 0.28, 'bandpass', 900, 350, 1.4); },
    chime(combo = 0) {
      const base = 587 * Math.pow(2, Math.min(combo, 14) / 12);
      [1, 1.26, 1.5, 2].forEach((m, i) => { tone('sine', base * m, base * m, 0.55, 0.16, i * 0.045); tone('triangle', base * m * 2, base * m * 2, 0.25, 0.03, i * 0.045); });
    },
    perfect() { [1568, 2093, 2637].forEach((f, i) => tone('sine', f, f * 1.01, 0.3, 0.08, 0.12 + i * 0.05)); },
    coin() { tone('square', 988, 988, 0.07, 0.06); tone('square', 1319, 1319, 0.16, 0.06, 0.07); },
    meow() {
      if (!ok()) return;
      const t = ac.currentTime;
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(860, t + 0.12); o.frequency.exponentialRampToValueAtTime(400, t + 0.42);
      lfo.frequency.value = 24; lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1500, t + 0.14); f.frequency.linearRampToValueAtTime(700, t + 0.42);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t); lfo.start(t); o.stop(t + 0.5); lfo.stop(t + 0.5);
    },
    hiss() { noise(0.4, 0.22, 'highpass', 3500, 5000, 0.8, 0.02, 0.02); noise(0.12, 0.28, 'bandpass', 1200, 3000, 2); },
    meowSoft() { tone('triangle', 700, 520, 0.22, 0.05); },
    fanfare() {
      const n = [523, 659, 784, 1047, 784, 1047];
      n.forEach((f, i) => { tone('square', f, f, i === 5 ? 0.6 : 0.16, 0.07, i * 0.11); tone('triangle', f / 2, f / 2, 0.2, 0.08, i * 0.11); });
    },
    lose() { tone('triangle', 420, 140, 0.55, 0.22); tone('square', 210, 80, 0.5, 0.05, 0.05); },
    gameover() { [523, 466, 392, 311].forEach((f, i) => tone('triangle', f, f * 0.98, 0.32, 0.18, i * 0.2)); },
    click() { tone('sine', 820, 520, 0.06, 0.12); },
    open() { tone('sine', 300, 520, 0.12, 0.08); noise(0.08, 0.08, 'bandpass', 1500, 900, 2); },
    warn() { tone('square', 880, 880, 0.05, 0.035); tone('square', 880, 880, 0.05, 0.035, 0.1); },
    coo() { tone('sine', 300, 380, 0.16, 0.12); tone('sine', 380, 290, 0.22, 0.1, 0.16); },
    pop() { tone('sine', 600, 1200, 0.08, 0.1); },
  };
})();
