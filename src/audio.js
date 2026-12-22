// Ink Trouble — synthesized ragtime music and cartoon sound effects (Web Audio, no files).
export const AU = {
  ctx: null, master: null, mus: null, fx: null, noiseBuf: null, on: true,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.7 : 0;
    this.master.connect(this.ctx.destination);
    this.mus = this.ctx.createGain(); this.mus.gain.value = 0.28; this.mus.connect(this.master);
    this.fx = this.ctx.createGain(); this.fx.gain.value = 0.75; this.fx.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => MUS.tick(), 40);
  },
  setOn(v) { this.on = v; if (this.master) this.master.gain.value = v ? 0.7 : 0; },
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
    if (!AU.ctx || !AU.on) return;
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
  blare(id, t) { [196, 247, 294].forEach(f => AU.tone(f, 0.5, 'sawtooth', 0.06, 0, t, f * 0.94)); AU.tone(70, 0.4, 'sine', 0.2, 0, t, 40); },
  fanfare(id, t) { [523, 523, 523, 698, 880, 784, 1046].forEach((f, i) => AU.tone(f, i > 4 ? 0.4 : 0.14, 'square', 0.06, 0, t + [0, 0.12, 0.24, 0.36, 0.52, 0.7, 0.84][i])); },
  key0(id, t) { AU.tone(523, 0.5, 'triangle', 0.16, 0, t); }, key1(id, t) { AU.tone(659, 0.5, 'triangle', 0.16, 0, t); }, key2(id, t) { AU.tone(784, 0.5, 'triangle', 0.16, 0, t); }, key3(id, t) { AU.tone(1046, 0.5, 'triangle', 0.16, 0, t); },
  door(id, t) { AU.tone(120, 0.5, 'sawtooth', 0.06, 0, t, 80); AU.noise(0.4, 0.1, 600, 'bandpass', 0, t); }
};

// Tiny ragtime band: oom-pah bass, chord stabs, brushed snare and a clarinet-ish melody.
const TUNES = {
  music: { bpm: 122, key: 65, ch: [['M', 0], ['7', 9], ['m', 2], ['7', 7], ['m', 4], ['7', 9], ['7', 2], ['7', 7]], seed: 23 },
  tower: { bpm: 108, key: 57, ch: [['m', 0], ['m', 0], ['m', 5], ['7', 7], ['m', 0], ['M', 8], ['7', 7], ['m', 0]], seed: 52 },
  title: { bpm: 128, key: 58, ch: [['M', 0], ['M', 0], ['7', 9], ['7', 9], ['7', 2], ['7', 7], ['M', 0], ['7', 7]], seed: 3 },
  boss1: { bpm: 150, key: 60, ch: [['M', 0], ['M', 0], ['7', 9], ['7', 9], ['7', 2], ['7', 7], ['M', 0], ['7', 7]], seed: 11 },
  boss2: { bpm: 162, key: 65, ch: [['M', 0], ['7', 9], ['m', 2], ['7', 7], ['M', 0], ['7', 9], ['7', 2], ['7', 7]], seed: 27 },
  boss3: { bpm: 172, key: 57, ch: [['m', 0], ['7', 7], ['m', 0], ['7', 7], ['m', 5], ['m', 0], ['7', 7], ['m', 0]], seed: 41 },
  chase: { bpm: 184, key: 55, ch: [['M', 0], ['M', 0], ['7', 5], ['M', 0], ['7', 7], ['7', 7], ['M', 0], ['7', 7]], seed: 19 },
  puzzle: { bpm: 112, key: 62, ch: [['M', 0], ['m', 4], ['M', 5], ['7', 7], ['M', 0], ['m', 9], ['m', 2], ['7', 7]], seed: 7 }
};
const CHORD = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10] };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export const MUS = {
  tune: null, name: '', next: 0, step: 0, mel: null,
  start(name) {
    if (this.name === name && this.tune) return;
    this.name = name; this.tune = TUNES[name]; this.step = 0;
    this.next = AU.ctx ? AU.ctx.currentTime + 0.1 : 0;
    this.mel = this.makeMelody(this.tune);
  },
  stop() { this.tune = null; this.name = ''; },
  makeMelody(tu) {
    let s = tu.seed * 9301 + 49297;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const phrase = [];
    let p = 7;
    for (let i = 0; i < 16; i++) { // two-bar motif of eighth notes
      const on = i % 2 === 0 ? rnd() < 0.75 : rnd() < 0.4;
      p = Math.max(0, Math.min(14, p + Math.floor(rnd() * 5) - 2));
      phrase.push(on ? p : -1);
    }
    const out = [];
    for (let bar = 0; bar < tu.ch.length; bar++)
      for (let e = 0; e < 8; e++) {
        let v = phrase[(bar % 2) * 8 + e];
        if (bar >= 4 && bar % 2 === 1 && e > 4) v = rnd() < 0.5 ? -1 : v + 2;
        out.push(v);
      }
    return out;
  },
  tick() {
    if (!this.tune || !AU.ctx) return;
    const ctx = AU.ctx;
    if (this.next < ctx.currentTime - 0.3) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) {
      this.play(this.step, this.next);
      const e = 60 / this.tune.bpm / 2;
      this.next += this.step % 2 === 0 ? e * 1.3 : e * 0.7;
      this.step++;
    }
  },
  play(step, t) {
    const tu = this.tune, bar = Math.floor(step / 8) % tu.ch.length, e = step % 8;
    const [type, off] = tu.ch[bar], root = tu.key + off, tones = CHORD[type];
    const M = AU.mus;
    if (e === 0 || e === 4) {
      const n = root - 24 + (e === 4 ? 7 : 0);
      AU.tone(mtof(n), 0.28, 'triangle', 0.5, M, t);
      AU.tone(mtof(n) * 2, 0.1, 'sine', 0.12, M, t);
      AU.noise(0.08, 0.18, 120, 'lowpass', M, t);
    }
    if (e === 2 || e === 6) {
      tones.slice(0, 3).forEach(iv => AU.tone(mtof(root + iv), 0.12, 'square', 0.05, M, t));
      AU.noise(0.12, 0.12, 5000, 'highpass', M, t);
    }
    if (e % 2 === 1) AU.noise(0.03, 0.04, 8000, 'highpass', M, t);
    const deg = this.mel[(step) % this.mel.length];
    if (deg >= 0) {
      const scale = type === 'm' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 10];
      let n = tu.key + 12 + scale[deg % 7] + 12 * Math.floor(deg / 7);
      // lean on chord tones on strong beats
      if (e % 4 === 0) { const ct = tones.map(iv => tu.key + off + 12 + iv); n = ct.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a); }
      const o = AU.tone(mtof(n), 0.22, 'square', 0.06, M, t, 0, 0.02);
      if (o) { const lfo = AU.ctx.createOscillator(), lg = AU.ctx.createGain(); lfo.frequency.value = 6; lg.gain.value = 4; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.25); }
    }
  }
};
