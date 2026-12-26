// Ink Trouble — synthesized ragtime music and cartoon sound effects (Web Audio, no files).
export const AU = {
  ctx: null, master: null, mus: null, fx: null, noiseBuf: null, vm: 1, vf: 1,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    this.mus = this.ctx.createGain(); this.mus.gain.value = 0.28 * this.vm; this.mus.connect(this.master);
    this.fx = this.ctx.createGain(); this.fx.gain.value = 0.75 * this.vf; this.fx.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => MUS.tick(), 40);
  },
  setVol(m, f) { this.vm = m; this.vf = f; if (this.mus) { this.mus.gain.value = 0.28 * m; this.fx.gain.value = 0.75 * f; } },
  get t() { return this.ctx ? this.ctx.currentTime : 0; },
  tone(f, dur, type, vol, dest, t0, f2, attack) {
    if (!this.ctx) return;
    t0 = t0 || this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    const a = attack || 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.fx);
    o.start(t0); o.stop(t0 + dur + 0.02);
    return o;
  },
  voice(f, dur, type, vol, t0, cut, vib) { // one held note of the band, with a softer top and a wobble
    if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, t0); l.type = 'lowpass'; l.frequency.value = cut; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.setValueAtTime(vol, t0 + Math.max(0.03, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.06); o.connect(l); l.connect(g); g.connect(this.mus);
    if (vib && dur > 0.16) { const v = c.createOscillator(), a = c.createGain(); v.frequency.value = 5.6; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(vib * f / 500, t0 + 0.18); v.connect(a); a.connect(o.frequency); v.start(t0); v.stop(t0 + dur + 0.1); } o.start(t0); o.stop(t0 + dur + 0.08);
  },
  noise(dur, vol, freq, ftype, dest, t0, q) {
    if (!this.ctx) return;
    t0 = t0 || this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = ftype || 'bandpass'; f.frequency.value = freq || 1000; f.Q.value = q || 1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.fx);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }
};

// Sound effects by name. Kept short and punchy, rubber-hose cartoon style.
export const SFX = {
  last: {},
  play(name, id) {
    if (!AU.ctx || !AU.vf) return;
    const now = AU.ctx.currentTime;
    const key = name + (id || '');
    const gap = { shoot: 0.05, tink: 0.06, hit: 0.04, crumb: 0.06 }[name] || 0.02;
    if (this.last[key] && now - this.last[key] < gap) return;
    this.last[key] = now;
    const f = this[name]; if (f) f.call(this, id, now);
  },
  shoot(id, t) { if (id === 1) AU.noise(0.04, 0.12, 2600, 'bandpass', 0, t, 3); else AU.tone(900, 0.06, 'sine', 0.09, 0, t, 420); },
  hit(id, t) { AU.tone(220, 0.09, 'square', 0.07, 0, t, 90); AU.noise(0.05, 0.08, 500, 'lowpass', 0, t); },
  tink(id, t) { AU.tone(2400, 0.05, 'triangle', 0.05, 0, t, 2000); },
  crumb(id, t) { AU.tone(1300, 0.05, 'sine', 0.06, 0, t, 1700); },
  plate(id, t) { AU.noise(0.25, 0.25, 1800, 'bandpass', 0, t, 0.8); AU.tone(500, 0.2, 'triangle', 0.1, 0, t, 150); },
  exposed(id, t) { [523, 659, 784].forEach((f, i) => AU.tone(f, 0.12, 'square', 0.06, 0, t + i * 0.07)); },
  jump(id, t) { AU.tone(id === 1 ? 380 : 300, 0.14, 'sine', 0.1, 0, t, id === 1 ? 900 : 720); },
  land(id, t) { AU.noise(0.06, 0.08, 300, 'lowpass', 0, t); },
  hurt(id, t) { AU.tone(500, 0.3, 'sawtooth', 0.1, 0, t, 110); AU.noise(0.15, 0.15, 900, 'bandpass', 0, t); },
  down(id, t) { AU.tone(330, 0.25, 'sawtooth', 0.09, 0, t, 300); AU.tone(300, 0.25, 'sawtooth', 0.09, 0, t + 0.25, 270); AU.tone(270, 0.6, 'sawtooth', 0.09, 0, t + 0.5, 140); },
  revive(id, t) { [523, 659, 784, 1046].forEach((f, i) => AU.tone(f, 0.18, 'sine', 0.1, 0, t + i * 0.07)); },
  ledge(id, t) { AU.noise(0.22, 0.18, 700, 'bandpass', 0, t, 2); AU.noise(0.12, 0.1, 1600, 'bandpass', 0, t + 0.1, 2); },
  dash(id, t) { AU.noise(0.18, 0.2, 3000, 'highpass', 0, t); AU.tone(700, 0.15, 'sine', 0.05, 0, t, 1400); },
  erase(id, t) { AU.tone(1500, 0.07, 'sine', 0.07, 0, t, 1900); },
  tele(id, t) { AU.tone(150, 0.25, 'square', 0.06, 0, t, 110); AU.tone(160, 0.25, 'square', 0.05, 0, t + 0.12, 100); },
  splat(id, t) { AU.noise(0.15, 0.15, 400, 'lowpass', 0, t); },
  slam(id, t) { AU.tone(90, 0.4, 'sine', 0.25, 0, t, 40); AU.noise(0.3, 0.25, 250, 'lowpass', 0, t); },
  note(id, t) { AU.tone(660 + Math.random() * 300, 0.12, 'square', 0.035, 0, t); },
  bell(id, t) { for (let i = 0; i < 6; i++) AU.tone(1800 + (i % 2) * 300, 0.08, 'square', 0.04, 0, t + i * 0.06); },
  cuckoo(id, t) { AU.tone(784, 0.15, 'sine', 0.1, 0, t, 760); AU.tone(622, 0.25, 'sine', 0.1, 0, t + 0.2, 600); },
  ko(id, t) { AU.noise(0.8, 0.35, 300, 'lowpass', 0, t); [392, 523, 659, 784, 1046].forEach((f, i) => AU.tone(f, 0.3, 'square', 0.07, 0, t + 0.3 + i * 0.1)); },
  lose(id, t) { [392, 370, 349, 330].forEach((f, i) => AU.tone(f, 0.4, 'sawtooth', 0.07, 0, t + i * 0.35, f * 0.97)); },
  ui(id, t) { AU.tone(880, 0.06, 'square', 0.05, 0, t); AU.tone(1320, 0.08, 'square', 0.04, 0, t + 0.05); },
  lever(id, t) { AU.tone(200, 0.08, 'square', 0.08, 0, t); AU.tone(300, 0.15, 'square', 0.06, 0, t + 0.08); },
  ring(id, t) { for (let i = 0; i < 8; i++) AU.tone(1400 + (i % 2) * 200, 0.05, 'square', 0.04, 0, t + i * 0.055); },
  coin(id, t) { AU.tone(988, 0.06, 'square', 0.04, 0, t); AU.tone(1318, 0.12, 'square', 0.04, 0, t + 0.06); },
  oops(id, t) { AU.tone(400, 0.12, 'triangle', 0.08, 0, t, 300); AU.tone(300, 0.2, 'triangle', 0.08, 0, t + 0.12, 200); },
  turn(id, t) { [659, 784, 988].forEach((f, i) => AU.tone(f, 0.12, 'triangle', 0.09, 0, t + i * 0.09)); },
  boing(id, t) { AU.tone(180, 0.3, 'triangle', 0.14, 0, t, 620); AU.tone(360, 0.2, 'sine', 0.06, 0, t + 0.04, 900); },
  launch(id, t) { AU.tone(200, 0.7, 'sine', 0.14, 0, t, 1500); AU.noise(0.3, 0.2, 900, 'bandpass', 0, t); },
  cp(id, t) { [784, 1046].forEach((f, i) => AU.tone(f, 0.12, 'triangle', 0.07, 0, t + i * 0.08)); },
  draw(id, t) { AU.noise(0.3, 0.16, 1400, 'bandpass', 0, t, 3); [330, 440, 554].forEach((f, i) => AU.tone(f, 0.12, 'triangle', 0.09, 0, t + i * 0.05)); },
  click(id, t) { AU.tone(260, 0.06, 'square', 0.08, 0, t, 180); AU.tone(520, 0.05, 'square', 0.05, 0, t + 0.05); },
  solve(id, t) { [523, 659, 784, 1046, 1318].forEach((f, i) => AU.tone(f, 0.22, 'triangle', 0.1, 0, t + i * 0.08)); },
  tick(id, t) { AU.tone(1500, 0.03, 'square', 0.06, 0, t); AU.tone(900, 0.04, 'square', 0.05, 0, t + 0.02); },
  spawn(id, t) { AU.noise(0.25, 0.12, 2200, 'bandpass', 0, t, 4); AU.tone(240, 0.25, 'sine', 0.06, 0, t, 520); },
  poof(id, t) { AU.noise(0.2, 0.2, 700, 'lowpass', 0, t); AU.tone(620, 0.16, 'sine', 0.09, 0, t, 160); },
  toot(id, t) { for (const q of [0, 0.2]) [587, 740, 880].forEach(f => AU.tone(f, q ? 0.45 : 0.13, 'triangle', 0.075, 0, t + q, f * 0.97)); },
  blare(id, t) { [196, 247, 294].forEach(f => AU.tone(f, 0.5, 'sawtooth', 0.06, 0, t, f * 0.94)); AU.tone(70, 0.4, 'sine', 0.2, 0, t, 40); },
  fanfare(id, t) { [523, 523, 523, 698, 880, 784, 1046].forEach((f, i) => AU.tone(f, i > 4 ? 0.4 : 0.14, 'square', 0.06, 0, t + [0, 0.12, 0.24, 0.36, 0.52, 0.7, 0.84][i])); },
  key0(id, t) { AU.tone(523, 0.5, 'triangle', 0.16, 0, t); }, key1(id, t) { AU.tone(659, 0.5, 'triangle', 0.16, 0, t); }, key2(id, t) { AU.tone(784, 0.5, 'triangle', 0.16, 0, t); }, key3(id, t) { AU.tone(1046, 0.5, 'triangle', 0.16, 0, t); },
  scrub(id, t) { AU.noise(0.13, 0.12, 1500 + Math.random() * 900, 'bandpass', 0, t, 0.9); },
  whistle(id, t) { for (const d of [0, 7]) { AU.tone(1500 + d, 1.1, 'sine', 0.1, 0, t, 2300 + d, 0.12); AU.tone(1120 + d, 1.1, 'triangle', 0.05, 0, t, 1750, 0.12); } AU.noise(1.1, 0.12, 5200, 'bandpass', 0, t, 1.5); },
  duet(id, t) { [[523, 659], [659, 784], [784, 1046]].forEach((p, i) => p.forEach(f => AU.tone(f, 0.26, 'triangle', 0.1, 0, t + i * 0.09))); },
  buy(id, t) { AU.tone(1318, 0.08, 'square', 0.05, 0, t); AU.tone(1760, 0.3, 'square', 0.05, 0, t + 0.08); AU.noise(0.1, 0.08, 6000, 'highpass', 0, t + 0.08); },
  cheer(id, t) { for (let i = 0; i < 7; i++) AU.noise(0.9, 0.05, 900 + Math.random() * 1400, 'bandpass', 0, t + Math.random() * 0.35, 1.2); [523, 659, 784, 1046, 784, 1046].forEach((f, i) => AU.tone(f, i > 4 ? 0.5 : 0.13, 'square', 0.055, 0, t + i * 0.11)); },
  leaf(id, t) { AU.noise(0.16, 0.14, 3400, 'bandpass', 0, t, 0.8); AU.noise(0.2, 0.1, 2200, 'bandpass', 0, t + 0.1, 0.8); [784, 988, 1175].forEach((f, i) => AU.tone(f, 0.3, 'sine', 0.07, 0, t + 0.12 + i * 0.09)); },
  door(id, t) { AU.tone(120, 0.5, 'sawtooth', 0.06, 0, t, 80); AU.noise(0.4, 0.1, 600, 'bandpass', 0, t); }
};

// A tiny cartoon band. Tunes are written in steps of the scale, eight eighth notes to a bar (six in
// a waltz): 1 is the home note, 8 the one above it, 0 the one just below. # and b bend a note, a dot
// rests. ch: the chord of each bar, by its step in the scale: M major, m minor, 7 seventh.
const TUNES = {
  title: { bpm: 128, key: 58, st: 'rag', lead: 'clar', ch: '1M 1M 67 67 27 57 1M 57', mel: '3 . 5 . 6 5 3 . 5 . 8 . . . 5 . 8# . 6 . 5 . 3 . 8# . . 6 5 . 3 . 2 . 4# . 6 4# 6 . 5 . 4 . 2 . 0 . 1 . 3 . 5 . 8 . 7 . 6 . 5 . . .' },
  puzzle: { bpm: 104, key: 62, st: 'sneak', lead: 'box', ch: '1M 3m 4M 57 1M 6m 2m 57', mel: '5 . 3 . 5 . 8 . 7 . 5 . 3 . . . 6 . 4 . 6 . 8 . 7 . 5 . 2 . . . 3 . 5 . 8 . 10 . 8 . 6 . 3 . . . 4 . 6 . 9 . 8 . 7 . 6 . 5 . . .' },
  music: { bpm: 122, key: 65, st: 'rag', lead: 'clar', ch: '1M 67 2m 57 3m 67 27 57', mel: '8 . 5 6 5 . 3 . 8# . 8# . 6 . 5 . 4 . 6 . 9 . 6 . 5 . 4 . 2 . . . 5 . 7 . 10 . 7 . 8# . 6 . 5 . 3 . 4# . 6 . 8 . 6 . 7 . 9 . 7 . 5 .' },
  tower: { bpm: 108, key: 57, st: 'clock', lead: 'box', mode: 'm', ch: '1m 1m 4m 57 1m 6M 57 1m', mel: '1 . 3 . 5 . 3 . 5 . 4 . 3 . 2 . 4 . 6 . 8 . 6 . 5 . 7# . 9 . . . 8 . 5 . 3 . 5 . 6 . 8 . 10 . 8 . 7# . 5 . 4 . 2 . 1 . . . 5 . 1 .' },
  kitchen: { bpm: 116, key: 62, st: 'sneak', lead: 'pluck', mode: 'm', ch: '1m 1m 4m 4m 57 57 1m 57', mel: '1 . . 1 3 . 4 . 5 . 5b . 4 . 3 . 4 . . 4 6 . 8 . 6 . 5 . 4 . . . 5 . . 5 7# . 9 . 8 . 7# . 6 . 5 . 3 . 2 . 1 . . . 5 . 7# . 8 . . .' },
  attic: { bpm: 152, key: 60, st: 'waltz', lead: 'box', ch: '1M 1M 57 57 57 57 1M 1M 4M 4M 1M 1M 57 57 1M 1M', mel: '5 . 3 . 5 . 8 . . . 5 . 4 . 2 . 4 . 7 . . . . . 4 . 2 . 4 . 9 . 7 . 5 . 3 . 5 . 8 . 10 . . . . . 6 . 8 . 11 . 10 . 8 . 6 . 5 . 8 . 10 . 8 . 5 . 3 . 4 . 5 . 6 . 7 . 9 . 7 . 8 . 5 . 3 . 1 . . . . .' },
  blank: { bpm: 84, key: 57, st: 'float', lead: 'whis', mode: 'm', ch: '1m 1m 6M 6M 3M 3M 7M 57', mel: '5 . . . . . 3 . 2 . . . . . . . 3 . . . 1 . . . -1 . . . . . . . 5 . . . 7 . 5 . 3 . . . . . . . 4 . . . 2 . . . 0# . . . . . . .' },
  chase: { bpm: 176, key: 55, st: 'gallop', lead: 'clar', ch: '1M 1M 4M 1M 57 57 1M 57', mel: '8 . 5 5 6 . 5 . 3 . 5 . 8 . . . 6 . 4 4 6 . 8 . 5 . 3 . 5 . . . 7 . 5 5 7 . 9 . 8 . 7 . 6 . 5 . 3 5 8 5 10 . 8 . 7 . 9 . 5 . . .' },
  chase2: { bpm: 180, key: 57, st: 'gallop', lead: 'brass', mode: 'm', ch: '1m 1m 7M 7M 6M 6M 57 57', mel: '1 1 3 . 5 . 3 . 8 . 7 . 5 . . . 4 4 2 . 7 . 4 . 9 . 7 . 4 . . . 3 3 6 . 8 . 6 . 10 . 8 . 6 . . . 5 5 7# . 9 . 7# . 11 . 9 . 7# . 5 .' },
  chase3: { bpm: 188, key: 54, st: 'gallop', lead: 'whis', mode: 'm', ch: '1m 1m 6M 6M 4m 4m 57 57', mel: '8 . . 8 7 . 8 . 5 . . . . . 5 . 6 . . 6 5 . 6 . 3 . . . . . 3 . 4 . 6 . 8 . 6 . 11 . 10 . 9 . 8 . 7# . 9 . 7# . 5 . 5 . 5 . 7# . 9 .' },
  fly: { bpm: 138, key: 60, st: 'soar', lead: 'whis', ch: '1M 5M 6m 3m 4M 1M 4M 57', mel: '5 . . 3 5 . 8 . 7 . . 5 7 . 9 . 8 . . 6 8 . 10 . 7 . 5 . 3 . . . 6 . . 4 6 . 8 . 5 . . 3 5 . 8 . 11 . 10 . 8 . 6 . 7 . 8 . 9 . . .' },
  party: { bpm: 144, key: 60, st: 'samba', lead: 'clar', ch: '1M 4M 1M 57 1M 4M 57 1M', mel: '3 3 . 3 . 5 . 3 4 4 . 4 . 6 . 4 5 . 8 . 5 . 3 . 2 . 4 . 2 . . . 3 3 . 3 . 5 . 8 6 6 . 6 . 8 . 11 9 . 7 . 5 . 7 . 8 . 8 . 8 . . .' },
  ending: { bpm: 92, key: 58, st: 'float', lead: 'box', ch: '1M 1M 67 67 27 57 1M 57', mel: '3 . 5 . 6 5 3 . 5 . 8 . . . 5 . 8# . 6 . 5 . 3 . 8# . . 6 5 . 3 . 2 . 4# . 6 4# 6 . 5 . 4 . 2 . 0 . 1 . 3 . 5 . 8 . 7 . 6 . 5 . . .' },
  boss1: { bpm: 146, key: 55, st: 'march', lead: 'brass', mode: 'm', ch: '1m 1m 57 57 1m 4m 57 1m', mel: '1 . 1 . 3 . 1 . 5 . 4 . 3 . . . 2 . 2 . 4 . 2 . 7# . 5 . 4 . 2 . 8 . 8 . 7# . 8 . 6 . 4 . 8 . 6 . 5 . 7# . 9 . 7# . 8 . 5 . 1 . . .' },
  boss2: { bpm: 160, key: 65, st: 'rag', lead: 'brass', ch: '1M 67 2m 57 1M 67 27 57', mel: '5 5 8 . 5 . 3 . 5 5 8# . 6 . 5 . 6 6 9 . 6 . 4 . 7 7 9 . 7 . 5 . 10 . 8 . 5 . 3 . 8# . 6 . 5 . 3 . 6 . 4# . 6 . 8 . 7 . 5 . 4 . 2 .' },
  boss3: { bpm: 166, key: 57, st: 'clock', lead: 'brass', mode: 'm', ch: '1m 57 1m 57 4m 1m 57 1m', mel: '8 . 5 . 8 . 5 . 7# . 5 . 7# . 5 . 8 . 9 . 10 . 8 . 9 . 7# . 5 . . . 11 . 8 . 6 . 4 . 10 . 8 . 5 . 3 . 9 . 7# . 5 . 4 . 3 . 2 . 1 . . .' },
  boss4: { bpm: 154, key: 62, st: 'samba', lead: 'brass', mode: 'm', ch: '1m 1m 4m 1m 57 57 1m 57', mel: '1 . 1 3 . 5 . 3 8 . 7 . 5 . . . 4 . 4 6 . 8 . 6 5 . 3 . 1 . . . 5 . 5 7# . 9 . 7# 11 . 9 . 7# . 5 . 10 . 8 . 5 . 3 . 2 . 4 . 5 . 7# .' },
  boss5: { bpm: 178, key: 60, st: 'gallop', lead: 'clar', ch: '1M 1M 57 57 57 57 1M 1M', mel: '8 . 7 7# 7 . 6# . 6 . 5# . 5 . . . 7 . 6 6# 6 . 5# . 5 . 4# . 4 . . . 2 4 5 7 9 . 7 . 5 7 9 11 9 . 7 . 10 . 8 . 5 . 3 . 8 . 5 . 8 . . .' },
  boss6: { bpm: 158, key: 54, st: 'march', lead: 'whis', mode: 'm', ch: '1m 6M 4m 57 1m 6M 57 1m', mel: '5 . . . 3 . 1 . 3 . . . 6 . 5 . 4 . . . 6 . 8 . 7# . . . 5 . . . 8 . . 8 10 . 8 . 6 . . 6 8 . 10 . 9 . 7# . 5 . 4 . 3 . 2 . 1 . . .' }
};
const SCALE = { M: [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 10] }, CHORD = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] }, mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const semi = (tok, sc) => { const n = parseInt(tok, 10) - 1; return sc[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) + (tok.includes('#') ? 1 : tok.includes('b') ? -1 : 0); };
const LEAD = { // f: pitch, t: when, d: how long
  clar(f, t, d, v) { AU.voice(f, d, 'square', 0.055 * v, t, 2600, 5); }, brass(f, t, d, v) { AU.voice(f, d, 'sawtooth', 0.075 * v, t, 1500, 4); AU.voice(f * 1.004, d, 'sawtooth', 0.04 * v, t, 1200, 0); },
  box(f, t, d, v) { AU.tone(f * 2, 0.7, 'sine', 0.09 * v, AU.mus, t); AU.tone(f * 4, 0.25, 'sine', 0.035 * v, AU.mus, t); AU.tone(f, 0.4, 'triangle', 0.05 * v, AU.mus, t); }, whis(f, t, d, v) { AU.voice(f * 2, d * 1.5, 'sine', 0.1 * v, t, 6000, 7); }, pluck(f, t, d, v) { AU.voice(f, 0.2, 'triangle', 0.2 * v, t, 3000, 0); AU.tone(f * 2, 0.08, 'square', 0.02 * v, AU.mus, t); }
};
// What the rest of the band plays, by eighth note. b: bass, c: chord, s: snare, h: brushes, k: kick
const BAND = {
  rag: { b: { 0: 0, 4: 7 }, c: [2, 6], s: [2, 6], h: [1, 3, 5, 7], k: [0, 4], sw: 1.3 }, march: { b: { 0: 0, 2: 0, 4: 7, 6: 0 }, c: [2, 6], s: [2, 6, 7], h: [], k: [0, 4], sw: 1 }, gallop: { b: { 0: 0, 2: 7, 4: 0, 6: 7 }, c: [1, 3, 5, 7], s: [1, 3, 5, 7], h: [2, 6], k: [0, 4], sw: 1.12 }, sneak: { b: { 0: 0, 3: 7, 6: 0 }, c: [4], s: [], h: [2, 4, 6], k: [], sw: 1.35 },
  clock: { b: { 0: 0, 4: 7 }, c: [2, 6], s: [6], h: [0, 1, 2, 3, 4, 5, 6, 7], k: [0], sw: 1, tick: 1 }, samba: { b: { 0: 0, 3: 7, 4: 7, 7: 0 }, c: [0, 3, 5], s: [2, 5], h: [0, 1, 2, 3, 4, 5, 6, 7], k: [0, 4], sw: 1 }, waltz: { b: { 0: 0 }, c: [2, 4], s: [], h: [2, 4], k: [], sw: 1, n: 6 }, float: { b: { 0: 0 }, c: [], s: [], h: [], k: [], sw: 1, arp: 1 }, soar: { b: { 0: 0, 3: 7, 6: 0 }, c: [2, 4], s: [4], h: [1, 3, 5, 7], k: [0], sw: 1, arp: 1 }
};
export const MUS = {
  tune: null, name: '', next: 0, step: 0, mel: null, rate: 1,
  start(name) { if (this.name === name && this.tune) return; this.name = name; this.rate = 1; const t = this.tune = TUNES[name]; this.step = 0; this.next = AU.ctx ? AU.ctx.currentTime + 0.1 : 0; this.sc = SCALE[t.mode || 'M']; this.mel = t.mel.split(' '); this.bars = t.ch.split(' ').map(c => [SCALE.M[c[0] - 1] - (t.mode && '367'.includes(c[0]) ? 1 : 0), c[1]]); this.band = BAND[t.st]; },
  stop() { this.tune = null; this.name = ''; },
  tick() {
    if (!this.tune || !AU.ctx || !AU.vm) return; const now = AU.ctx.currentTime; if (this.next < now - 0.3) this.next = now + 0.05;
    while (this.next < now + 0.25) { this.play(this.step, this.next); const e = 30 / this.tune.bpm / this.rate, w = this.band.sw; this.next += this.step % 2 ? e * (2 - w) : e * w; this.step++; }
  },
  play(step, t) {
    const tu = this.tune, B = this.band, n = B.n || 8, len = this.bars.length * n, at = step % len, e = at % n, [off, type] = this.bars[Math.floor(at / n)], root = tu.key + off, tones = CHORD[type], M = AU.mus, pass = Math.floor(step / len), thin = pass % 4 === 3 && at < len / 2, d = 60 / tu.bpm / this.rate;
    if (B.b[e] !== undefined) { const f = mtof(root - 24 + B.b[e]); AU.tone(f, 0.28, 'triangle', 0.48, M, t); AU.tone(f * 2, 0.1, 'sine', 0.12, M, t); }
    if (!thin) { if (B.k.includes(e)) AU.tone(110, 0.12, 'sine', 0.3, M, t, 45); if (B.s.includes(e)) AU.noise(0.1, 0.13, 4200, 'highpass', M, t); if (B.h.includes(e)) AU.noise(0.03, 0.045, 8000, 'highpass', M, t); } if (B.tick && e % 2 === 0) AU.tone(e % 4 ? 1500 : 2100, 0.02, 'square', 0.035, M, t);
    if (B.c.includes(e)) tones.slice(0, 3).forEach(iv => AU.tone(mtof(root + iv), 0.12, 'square', 0.04, M, t)); if (B.arp) { const k = [0, 1, 2, 3, 2, 1, 2, 1][e] || 0, iv = k > 2 ? 12 : tones[k]; AU.tone(mtof(root + iv), 0.5, 'triangle', 0.09, M, t, 0, 0.02); }
    const tok = this.mel[at]; if (tok && tok !== '.') { let l = 1; while (l < 6 && this.mel[at + l] === '.') l++; const p = tu.key + 12 + semi(tok, this.sc), f = mtof(p); LEAD[tu.lead](f, t, Math.min(1.1, d * l * 0.46), 1); if (pass % 2) { // the second time round somebody joins in below
        const under = tones.map(iv => root + iv + 12).filter(m => m < p - 2 && m > p - 13).pop(); if (under) LEAD[tu.lead === 'box' ? 'pluck' : 'box'](mtof(under), t, d * 0.4, 0.5); } }
  }
};
