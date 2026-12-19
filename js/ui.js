// Ink Trouble — screens, touch controls, rendering and the main loop.
'use strict';
const cv = document.getElementById('c');
cx = cv.getContext('2d');
let SW = WW, SH = WH, SC = 1, DPR = 1, OX = 0, OY = 0, SHAKE = 0;
let screen = 'menu';       // device-only screens: menu | host | join | game
let pauseOpen = false, toastMsg = null, joinCode = '', hostRole = 0, wasPhone = false;
const backdrops = {};

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  SC = Math.min(h / WH, w / WW); SW = w / SC; SH = h / SC; OX = (SW - WW) / 2; OY = (SH - WH) / 2; H_ALL = SH;
}
window.addEventListener('resize', resize); resize(); makeGrain();
function toast(m) { toastMsg = { m, t: 2.5 }; }

// ---------- Particles ----------
let FXL = [];
function spawnFx(kind, x, y, a) {
  const P = (o) => FXL.push(Object.assign({ kind, x, y, vx: 0, vy: 0, t: 0, life: 0.5, s: 1 }, o));
  switch (kind) {
    case 'dust': for (let i = 0; i < 3; i++) P({ vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 40, life: 0.35, s: 4 + Math.random() * 3 }); break;
    case 'inkburst': case 'splat': case 'splash': for (let i = 0; i < (kind === 'splat' ? 5 : 8); i++) P({ kind: 'drop', vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 220, life: 0.5, s: 3 + Math.random() * 5, col: COL.navy }); if (kind === 'splat') P({ kind: 'blotch', life: 0.3, s: 14 }); break;
    case 'erase': case 'crumbs': for (let i = 0; i < 7; i++) P({ kind: 'crumb', vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 200, life: 0.55, s: 3 + Math.random() * 4 }); if (kind === 'erase') P({ kind: 'ring', life: 0.3, s: 10 }); break;
    case 'crumb': for (let i = 0; i < 3; i++) P({ kind: 'crumb', vx: (Math.random() - 0.5) * 200, vy: -60 - Math.random() * 120, life: 0.4, s: 3 }); break;
    case 'tink': P({ kind: 'spark', life: 0.18, s: 9 }); break;
    case 'plate': for (let i = 0; i < 10; i++) P({ kind: 'shard', vx: (Math.random() - 0.5) * 360, vy: -100 - Math.random() * 260, life: 0.8, s: 6 + Math.random() * 6, r: Math.random() * 6 }); P({ kind: 'text', life: 0.8, txt: 'CRACK!', vy: -60 }); break;
    case 'pop': for (let i = 0; i < 8; i++) P({ kind: 'drop', vx: (Math.random() - 0.5) * 300, vy: -100 - Math.random() * 200, life: 0.5, s: 4, col: COL.red }); P({ kind: 'ring', life: 0.3, s: 12 }); break;
    case 'pow': P({ kind: 'text', life: 0.6, txt: ['POW!', 'OOF!', 'BONK!'][Math.floor(Math.random() * 3)], vy: -70, col: COL.red }); break;
    case 'text': P({ kind: 'text', life: 1.1, txt: a, vy: -50 }); break;
    case 'sketch': P({ kind: 'ring', life: 0.5, s: 30, col: COL.grey }); break;
  }
  if (FXL.length > 260) FXL.splice(0, FXL.length - 260);
}
function updateFx(dt) {
  for (let i = FXL.length - 1; i >= 0; i--) { const f = FXL[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.kind === 'drop' || f.kind === 'crumb' || f.kind === 'shard') f.vy += 900 * dt; if (f.t > f.life) FXL.splice(i, 1); }
}
function drawFx() {
  for (const f of FXL) {
    const k = f.t / f.life;
    cx.save(); cx.globalAlpha = Math.max(0, 1 - k * k);
    switch (f.kind) {
      case 'dust': cx.fillStyle = COL.paper3; cx.beginPath(); cx.arc(f.x, f.y - 4, f.s * (1 + k), 0, 7); cx.fill(); break;
      case 'drop': cx.fillStyle = f.col; cx.beginPath(); cx.arc(f.x, f.y, f.s, 0, 7); cx.fill(); break;
      case 'blotch': ell(f.x, f.y, f.s * (1 + k), f.s * (1 + k), f.x, 2); cx.fillStyle = COL.navy; cx.fill(); break;
      case 'crumb': cx.fillStyle = COL.pink; cx.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); break;
      case 'shard': cx.translate(f.x, f.y); cx.rotate(f.r + f.t * 8); cx.fillStyle = COL.greyL; cx.strokeStyle = COL.grey; cx.fillRect(-f.s, -f.s / 2, f.s * 2, f.s); break;
      case 'spark': star(f.x, f.y, f.s * (1 + k), 4, 0.4, COL.cream); break;
      case 'ring': cx.beginPath(); cx.arc(f.x, f.y, f.s + k * 40, 0, 7); cx.lineWidth = 3; cx.strokeStyle = f.col || COL.pink; cx.stroke(); break;
      case 'text': text(f.txt, f.x, f.y, 26 + (1 - k) * 6, { col: f.col || COL.cream }); break;
    }
    cx.restore();
  }
}

// ---------- Backdrops (drawn once per stage) ----------
function makeBackdrop(kind) {
  const c = document.createElement('canvas'); c.width = WW; c.height = WH;
  const g = c.getContext('2d'), save = cx; cx = g; const sb = BOIL; BOIL = 3;
  g.fillStyle = COL.paper; g.fillRect(0, 0, WW, WH);
  g.globalAlpha = 0.07; for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? COL.brown : '#fff'; g.fillRect(Math.random() * WW, Math.random() * WH, 1 + Math.random() * 3, 1); }
  g.globalAlpha = 1;
  const faint = (fn) => { g.save(); g.globalAlpha = 0.16; fn(); g.restore(); };
  if (kind === 'boss0') faint(() => {
    for (let i = 0; i < 8; i++) { g.save(); g.globalAlpha = 0.25; line(80 + i * 40, 0, -100 + i * 90, 420, 18, COL.paper3); g.restore(); }
    polyS([[90, G], [90, 250], [150, 250], [150, G]], 1, 2); ink(COL.paper2, 3);
    polyS([[160, G], [160, 300], [240, 300], [240, G]], 2, 2); ink(COL.paper2, 3);
    polyS([[600, G], [640, 120], [660, 120], [700, G]], 3, 2); ink(COL.paper2, 3);
    ell(420, 360, 60, 90, 4, 3); ink(COL.paper2, 3); polyS([[380, 280], [460, 280], [450, 250], [390, 250]], 5, 2); ink(COL.paper2, 3);
    for (let i = 0; i < 5; i++) { cx.beginPath(); cx.arc(840, 90, 30 + i * 22, 0, 7); g.lineWidth = 2; g.strokeStyle = COL.grey; g.stroke(); }
  });
  if (kind === 'boss1') faint(() => {
    for (let s = 0; s < 3; s++) for (let i = 0; i < 5; i++) line(0, 90 + s * 90 + i * 10, WW, 90 + s * 90 + i * 10 + Math.sin(i) * 4, 2, COL.grey);
    for (let i = 0; i < 9; i++) { const x = 60 + i * 120, y = 110 + (i % 3) * 90; ell(x, y, 10, 7, i, 1); ink(COL.grey, 2); line(x + 9, y, x + 9, y - 34, 2, COL.grey); }
    for (let i = 0; i < 8; i++) { cx.beginPath(); cx.moveTo(i * 150, 0); cx.quadraticCurveTo(i * 150 + 75, 70, i * 150 + 150, 0); ink(COL.paper2, 3); }
  });
  if (kind === 'boss2') faint(() => {
    for (let x = 0; x < WW; x += 44) line(x, 0, x, G, 10, COL.paper2);
    polyS([[120, 80], [330, 80], [330, 300], [120, 300]], 7, 2); ink(COL.navy2, 4);
    line(225, 80, 225, 300, 4); line(120, 190, 330, 190, 4);
    ell(270, 135, 26, 26, 8, 1); ink(COL.cream, 3);
    for (let i = 0; i < 12; i++) star(450 + Math.random() * 600, 40 + Math.random() * 200, 5, 5, 0, COL.cream);
  });
  if (kind === 'puzzle1') faint(() => { for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) line(0, 60 + s * 100 + i * 10, WW, 60 + s * 100 + i * 10, 2, COL.grey); for (let i = 0; i < 5; i++) { cx.beginPath(); cx.arc(150 + i * 200, 250, 70, 0, 7); g.lineWidth = 3; g.strokeStyle = COL.ink; g.stroke(); } });
  if (kind === 'puzzle2') faint(() => { for (let i = 0; i < 7; i++) { const x = 80 + i * 160, y = 120 + (i % 3) * 90, r = 40 + (i % 2) * 30; g.beginPath(); for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2, rr = j % 2 ? r : r * 0.82; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.lineWidth = 3; g.strokeStyle = COL.ink; g.stroke(); } });
  if (kind === 'puzzle0' || kind === 'puzzle') faint(() => {
    for (let x = 0; x < WW; x += 30) line(x, 0, x, G, 1, COL.blue);
    for (let y = 0; y < G; y += 30) line(0, y, WW, y, 1, COL.blue);
    for (let i = 0; i < 6; i++) { const x = 100 + i * 170; line(x, 40, x, 140, 6, COL.grey); ell(x, 30, 12, 12, i, 1); ink(COL.paper2, 3); }
  });
  // floor
  g.fillStyle = kind.startsWith('puzzle') ? '#b98c5a' : COL.brown; g.fillRect(0, G, WW, WH - G);
  g.globalAlpha = 0.35; for (let y = G + 14; y < WH; y += 16) line(0, y, WW, y + Math.sin(y) * 2, 2, COL.brownD);
  for (let i = 0; i < 18; i++) { const x = (i * 137) % WW, y = G + 10 + (i * 31) % (WH - G - 10); line(x, y, x, y + 14, 2, COL.brownD); }
  g.globalAlpha = 1; line(0, G, WW, G, 5);
  cx = save; BOIL = sb; return c;
}
function backdropFor() {
  const st = STAGES[S.stage] || STAGES[0];
  const k = st.t === 'boss' ? 'boss' + st.i : 'puzzle' + st.i;
  return backdrops[k] || (backdrops[k] = makeBackdrop(k));
}
let vignette = null;
function drawPost() {
  // film grain, scratches and gentle flicker over everything
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  const pat = cx.createPattern(grainCanvas, 'repeat'); cx.translate(Math.random() * 256, Math.random() * 256);
  cx.globalAlpha = 0.35; cx.fillStyle = pat; cx.fillRect(-256, -256, cv.width + 512, cv.height + 512);
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
  if (Math.random() < 0.08) { const x = Math.random() * cv.width; cx.fillStyle = 'rgba(40,30,20,0.25)'; cx.fillRect(x, 0, 1.5 * DPR, cv.height); }
  if (!vignette || vignette.w !== cv.width) { const v = document.createElement('canvas'); v.width = cv.width; v.height = cv.height; const g = v.getContext('2d'); const gr = g.createRadialGradient(v.width / 2, v.height / 2, v.height * 0.35, v.width / 2, v.height / 2, v.width * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,25,10,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, v.width, v.height); vignette = v; vignette.w = cv.width; }
  cx.drawImage(vignette, 0, 0);
  cx.fillStyle = 'rgba(30,20,10,' + (Math.random() * 0.04) + ')'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.restore();
}

// ---------- Input ----------
const touches = new Map(), keys = {};
const INP = [{}, {}], prevIn = [{}, {}];
let UIB = [], CTRLS = [], tapQueue = [];
function toScreen(e) { return { x: e.clientX / SC, y: e.clientY / SC }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AU.init(); goFullscreen();
  const p = toScreen(e); touches.set(e.pointerId, p); tapQueue.push(p); claimStick(e.pointerId, p);
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
});
cv.addEventListener('pointermove', e => { if (touches.has(e.pointerId)) touches.set(e.pointerId, toScreen(e)); });
const endTouch = e => { touches.delete(e.pointerId); for (const w of [0, 1]) if (sticks[w] && sticks[w].pid === e.pointerId) sticks[w] = null; };
cv.addEventListener('pointerup', endTouch); cv.addEventListener('pointercancel', endTouch);
window.addEventListener('keydown', e => { keys[e.code] = true; AU.init(); if (e.code === 'Escape') onBack(); if (phoneOpen() && ['Space', 'KeyW', 'ArrowUp'].includes(e.code)) MG.jump(); });
window.addEventListener('keyup', e => { keys[e.code] = false; });
let fsTried = false;
function goFullscreen() {
  if (fsTried || window.AndroidBridge) return; fsTried = true;
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { });
}
// Floating thumb joystick: touch anywhere on your movement side and drag.
const sticks = [null, null], STICK_R = 62;
function stickZone(p) {
  if (!controlsVisible() || p.y < 70) return -1;
  if (CTRLS.some(c => dist(p.x, p.y, c.x, c.y) < c.r * 1.35)) return -1;
  if (Math.abs(p.x - SW / 2) < 50 && p.y > SH - 60) return -1; // pause button
  if (ME === -1) return p.x < SW * 0.3 ? 0 : p.x > SW * 0.7 ? 1 : -1;
  return p.x < SW * 0.5 ? ME : -1;
}
function claimStick(pid, p) { const w = stickZone(p); if (w >= 0 && !sticks[w]) sticks[w] = { pid, ox: p.x, oy: p.y, dx: 0, dy: 0 }; }
function stickHome(w) { return ME === -1 ? { x: w ? SW - 110 : 110, y: SH - 110 } : { x: 130, y: SH - 110 }; }
function layoutControls() {
  const C = [], by = SH - 74;
  const add = (who, k, x, y, r) => C.push({ who, k, x, y, r });
  if (ME === -1) {
    [0, 1].forEach(w => { const m = x => w ? SW - x : x;
      add(w, 'j', m(290), by + 8, 48); add(w, 's', m(272), by - 92, 40); });
  } else {
    add(ME, 'j', SW - 92, by, 60); add(ME, 's', SW - 236, by + 14, 48);
  }
  return C;
}
function readInputs() {
  CTRLS = layoutControls();
  for (const i of [0, 1]) { prevIn[i] = INP[i]; INP[i] = { l: false, r: false, j: false, s: false }; }
  const k = keys;
  const kb = [{ l: k.KeyA, r: k.KeyD, j: k.KeyW || (ME !== -1 && k.Space), s: k.KeyS || k.KeyF }, { l: k.ArrowLeft, r: k.ArrowRight, j: k.ArrowUp, s: k.ArrowDown || k.ShiftRight }];
  if (ME === -1) { [0, 1].forEach(i => Object.keys(kb[i]).forEach(q => { if (kb[i][q]) INP[i][q] = true; })); }
  else Object.keys(kb[0]).forEach(q => { if (kb[0][q] || kb[1][q]) INP[ME][q] = true; });
  if (controlsVisible()) for (const t of touches.values()) {
    let best = null, bd = 1e9;
    for (const c of CTRLS) { const d = dist(t.x, t.y, c.x, c.y); const lim = c.r * (c.k === 'l' || c.k === 'r' ? 1.5 : 1.35); if (d < lim && d < bd) { bd = d; best = c; } }
    if (best) INP[best.who][best.k] = true;
  }
  for (const w of [0, 1]) {
    const st = sticks[w]; if (!st) continue;
    const t = touches.get(st.pid); if (!t || !controlsVisible()) { sticks[w] = null; continue; }
    let dx = t.x - st.ox, dy = t.y - st.oy; const L = Math.hypot(dx, dy);
    if (L > STICK_R) { st.ox = t.x - dx / L * STICK_R; st.oy = t.y - dy / L * STICK_R; dx = dx / L * STICK_R; dy = dy / L * STICK_R; }
    st.dx = dx; st.dy = dy;
    const ax = dx / STICK_R, ay = dy / STICK_R;
    INP[w].ax = Math.abs(ax) > 0.25 ? ax : 0; INP[w].ay = ay;
    if (ax < -0.25) INP[w].l = true; if (ax > 0.25) INP[w].r = true;
  }
  for (const i of [0, 1]) {
    INP[i].jp = INP[i].j && !prevIn[i].j; INP[i].sp = INP[i].s && !prevIn[i].s;
    INP[i].lc = INP[i].l && !prevIn[i].l ? -1 : INP[i].r && !prevIn[i].r ? 1 : 0;
    INP[i].upHeld = (INP[i].ay || 0) < -0.6; INP[i].up = INP[i].upHeld && !prevIn[i].upHeld;
  }
}
function controlsVisible() { return screen === 'game' && !pauseOpen && ['fight', 'intro', 'ko', 'puzzle', 'run', 'rintro'].includes(S.st) && !phoneOpen(); }
function phoneOpen() { return screen === 'game' && MODE !== 'local' && ME >= 0 && S.pz && (S.st === 'puzzle' || S.st === 'pturn') && !PZ.active(ME); }

// ---------- Screens & buttons ----------
function btn(x, y, w, h, label, act, opts) { const b = Object.assign({ x, y, w, h, label, act }, opts || {}); UIB.push(b); boxButton(b); return b; }
function handleTaps() {
  const taps = tapQueue; tapQueue = [];
  for (const t of taps) {
    let hit = false;
    for (let i = UIB.length - 1; i >= 0; i--) { const b = UIB[i]; if (!b.disabled && Math.abs(t.x - b.x) < b.w / 2 + 6 && Math.abs(t.y - b.y) < b.h / 2 + 6) { SFX.play('ui'); b.act(); hit = true; break; } }
    if (!hit && phoneOpen() && !pauseOpen) MG.jump();
  }
}
function startLocal() { MODE = 'local'; ME = -1; newRun(); screen = 'game'; pauseOpen = false; MUS.start('title'); }
function startOnline(mode, me) {
  MODE = mode; ME = me; newRun(); screen = 'game'; pauseOpen = false; MG.best = 0; MG.reset(); MUS.start('title');
  if (mode === 'client') S.st = 'wait';
}
function toMenu() { if (MODE !== 'local' && NET.connected) NET.raw(['bye', 1]); NET.close(); MODE = 'local'; ME = -1; screen = 'menu'; pauseOpen = false; newRun(); MUS.start('title'); }
function onBack() {
  if (screen === 'host' || screen === 'join') { NET.close(); screen = 'menu'; }
  else if (screen === 'game') togglePause();
  else if (screen === 'menu' && window.AndroidBridge && AndroidBridge.exit) AndroidBridge.exit();
}
window.onAppBack = onBack;
window.onAppPause = () => { if (screen === 'game' && MODE === 'local' && !S.paused) togglePause(); };
function togglePause() {
  pauseOpen = !pauseOpen;
  if (MODE === 'local') S.paused = pauseOpen;
  else cardAction(ME, 'pause');
}
function onStateChange(a, b) { if (b === 'intro' || b === 'pintro') FXL = []; }

function drawMenu() {
  cx.drawImage(backdrops.boss0 || (backdrops.boss0 = makeBackdrop('boss0')), OX, OY);
  const mx = SW / 2, t = performance.now() / 1000;
  ribbon(mx, 92, 560, 92, 'NIB & SMUDGE', 54, COL.red);
  text('in  INK  TROUBLE!', mx, 160, 34, { col: COL.gold, italic: true });
  const hop = Math.abs(Math.sin(t * 4)) * 14;
  drawNib({ id: 0, x: mx - 330, y: 320 - hop, face: 1, anim: t, onG: true, vx: 0, shootT: 0 });
  drawSmudge({ id: 1, x: mx + 330, y: 320 - Math.abs(Math.sin(t * 4 + 1.5)) * 14, face: -1, anim: t, onG: true, vx: 0, shootT: 0, dashT: 0 });
  btn(mx, 238, 330, 62, 'HOST A GAME', () => { screen = 'host'; hostRole = 0; NET.host(hostRole); }, { col: COL.gold });
  btn(mx, 312, 330, 62, 'JOIN A GAME', () => { screen = 'join'; joinCode = ''; NET.status = ''; });
  btn(mx, 386, 330, 56, 'ONE-PHONE PRACTICE', () => startLocal(), { size: 22 });
  btn(SW - 70, 40, 110, 46, AU.on ? 'SOUND ON' : 'SOUND OFF', () => AU.setOn(!AU.on), { size: 15 });
  let best = 0; try { best = JSON.parse(localStorage.getItem('inktrouble') || '{}').mgBest || 0; } catch (e) { }
  text('A co-op cartoon caper for two phones' + (best ? '   -   your pocket phone best: ' + best : ''), mx, SH - 70, 16, { col: COL.cream, lw: 4 });
}
function drawHost() {
  cx.drawImage(backdrops.puzzle || (backdrops.puzzle = makeBackdrop('puzzle')), OX, OY);
  const mx = SW / 2;
  ribbon(mx, 66, 420, 70, 'HOST A GAME', 36, COL.red);
  text('Your room code', mx, 132, 22, { col: COL.cream });
  const code = NET.code.split('').join(' ');
  polyS([[mx - 170, 160], [mx + 170, 160], [mx + 170, 250], [mx - 170, 250]], 9, 1.4); ink(COL.cream, 5);
  text(code, mx, 207, 64, { col: COL.ink, stroke: false });
  text(NET.status, mx, 282, 18, { col: COL.cream, lw: 4 });
  btn(mx - 130, 345, 230, 60, 'INVITE', () => NET.invite(), { col: COL.gold });
  btn(mx + 130, 345, 230, 60, 'YOU PLAY: ' + NAMES[hostRole], () => { if (!NET.connected) { hostRole = 1 - hostRole; NET.hostRole = hostRole; } }, { size: 20 });
  if (NET.error) btn(mx, 420, 230, 50, 'TRY AGAIN', () => NET.host(hostRole), { size: 20 });
  btn(80, 40, 120, 46, 'BACK', () => { NET.close(); screen = 'menu'; }, { size: 18 });
  text('Send the code to your partner, then they tap JOIN A GAME.', mx, SH - 40, 15, { col: COL.cream, lw: 4 });
}
function drawJoin() {
  cx.drawImage(backdrops.puzzle || (backdrops.puzzle = makeBackdrop('puzzle')), OX, OY);
  const mx = SW / 2;
  ribbon(mx, 60, 420, 64, 'JOIN A GAME', 34, COL.red);
  polyS([[mx - 150, 104], [mx + 150, 104], [mx + 150, 168], [mx - 150, 168]], 10, 1.2); ink(COL.cream, 4);
  text((joinCode + '____').slice(0, 4).split('').join(' '), mx, 138, 46, { col: COL.ink, stroke: false });
  const L = CODE_LETTERS.split(''), cols = 9, kw = Math.min(70, (SW - 80) / cols);
  L.forEach((ch, i) => { const r = Math.floor(i / cols), c = i % cols; btn(mx + (c - (cols - 1) / 2) * kw, 214 + r * 66, kw - 8, 56, ch, () => { if (joinCode.length < 4) joinCode += ch; }, { size: 26 }); });
  btn(mx - 120, 360, 200, 54, 'DELETE', () => { joinCode = joinCode.slice(0, -1); }, { size: 20 });
  btn(mx + 120, 360, 200, 54, 'JOIN', () => NET.join(joinCode), { disabled: joinCode.length < 4, col: COL.gold });
  text(NET.status || 'Type the 4-letter code from your partner\'s screen.', mx, 420, 17, { col: COL.cream, lw: 4 });
  btn(80, 40, 120, 46, 'BACK', () => { NET.close(); screen = 'menu'; }, { size: 18 });
}

// ---------- Game rendering ----------
function drawWorld() {
  cx.save(); cx.translate(OX + (Math.random() - 0.5) * SHAKE, OY + (Math.random() - 0.5) * SHAKE);
  if (S.rn && ['rintro', 'run', 'rdone', 'lose'].includes(S.st)) { RN.draw(); drawFx(); cx.restore(); return; }
  if (S.st === 'story' || S.st === 'howto' || S.st === 'wait') { cx.drawImage(backdrops.boss0 || (backdrops.boss0 = makeBackdrop('boss0')), 0, 0); cx.restore(); return; }
  cx.drawImage(backdropFor(), 0, 0);
  // puddles
  for (const u of S.puddles) { const k = Math.min(1, u.t / 0.15), fade = u.life - u.t < 1 ? (u.life - u.t) : 1; cx.save(); cx.globalAlpha = fade; ell(u.x, G + 2, u.w / 2 * k, 7, u.x, 1.5); ink(COL.navy, 2.5); cx.restore(); }
  // flood warning/ink
  if (S.flood && S.flood.st === 'warn') { for (let i = 0; i < 14; i++) { const x = (i * 83 + S.flood.t * 60) % WW; cx.fillStyle = COL.navy; cx.beginPath(); cx.arc(x, G - 4 - Math.abs(Math.sin(S.flood.t * 8 + i)) * 10, 4, 0, 7); cx.fill(); } text('!', 60, G - 60, 50, { col: COL.red }); }
  // ledges
  for (const L of allLedges()) {
    cx.save(); if (L.life < 1.2 && Math.floor(L.life * 10) % 2) cx.globalAlpha = 0.4;
    cx.beginPath(); cx.moveTo(L.x - L.w / 2, L.y + 3);
    for (let i = 0; i <= 8; i++) cx.lineTo(L.x - L.w / 2 + i * L.w / 8, L.y + 3 + J(i + L.x, 1.5));
    cx.lineWidth = 9; cx.strokeStyle = COL.navy; cx.lineCap = 'round'; cx.stroke();
    for (let i = 0; i < 3; i++) { const dx = L.x - L.w / 3 + i * L.w / 3; cx.fillStyle = COL.navy; cx.beginPath(); cx.ellipse(dx, L.y + 10 + ((S.t * 20 + i * 7) % 12), 2.5, 4, 0, 0, 7); cx.fill(); }
    cx.restore();
  }
  if (S.boss && ['intro', 'fight', 'ko', 'win', 'lose'].includes(S.st)) drawBoss();
  if (S.pz && ['pintro', 'puzzle', 'pturn', 'pdone'].includes(S.st)) PZ.draw();
  // players
  for (const p of S.players) {
    if (S.pz && S.pz.inDoor && S.pz.inDoor[p.id] && S.st === 'puzzle') continue;
    if (p.waiting && S.pz) drawWaiting(p); else drawPlayer(p);
    if (MODE !== 'local' && p.id === ME && !p.waiting && !p.down) { cx.beginPath(); cx.moveTo(p.x - 7, p.y - 96); cx.lineTo(p.x + 7, p.y - 96); cx.lineTo(p.x, p.y - 86); cx.closePath(); ink(COL.gold, 2); }
  }
  // shots
  for (const s of S.shots) {
    if (s.o === 0) { ell(s.x, s.y, 7, 6, s.x * 0.1, 0.6); ink(COL.navy, 2); }
    else { cx.save(); cx.translate(s.x, s.y); cx.rotate(s.x * 0.05); cx.fillStyle = COL.pink; cx.strokeStyle = COL.ink; cx.lineWidth = 2; cx.fillRect(-5, -4, 10, 8); cx.strokeRect(-5, -4, 10, 8); cx.restore(); }
  }
  for (const q of S.bullets) drawBullet(q);
  if (S.flood && S.flood.st === 'on') {
    const h = Math.min(1, S.flood.t / 0.3) * 30;
    cx.beginPath(); cx.moveTo(0, WH); cx.lineTo(0, G - h);
    for (let x = 0; x <= WW; x += 25) cx.lineTo(x, G - h + Math.sin(x * 0.05 + S.flood.t * 6) * 5);
    cx.lineTo(WW, WH); cx.closePath(); cx.save(); cx.globalAlpha = 0.9; ink(COL.navy, 3); cx.restore();
  }
  drawFx();
  cx.restore();
}
function drawBoss() {
  const b = S.boss, d = bossDef();
  cx.save();
  if (S.st === 'ko' || S.st === 'win') {
    const k = Math.min(1, b.deathT / 2.8);
    cx.translate(b.x, G); cx.translate((Math.random() - 0.5) * 8 * (1 - k), 0); cx.scale(1 + k * 0.1, 1 - k * 0.9); cx.translate(-b.x, -G);
    cx.globalAlpha = 1 - k * 0.7;
    if (S.st === 'win') { cx.restore(); ell(b.x, G - 6, d.bw / 2, 14, 900, 2); ink(COL.navy, 3); return; }
  }
  d.draw(b);
  // pencil armour plates
  if (!b.exposed) d.armor.forEach((a, i) => {
    const hp = b.plates[i]; if (hp <= 0) return;
    const x = b.x + a.ox, y = G + a.oy, k = hp / d.plateHp;
    cx.save(); ell(x, y, a.r, a.r, 950 + i, 1.4); cx.fillStyle = 'rgba(183,176,160,0.92)'; cx.fill(); cx.clip();
    cx.strokeStyle = COL.grey; cx.lineWidth = 2; cx.beginPath();
    for (let j = -a.r; j < a.r; j += 7) { cx.moveTo(x + j, y - a.r); cx.lineTo(x + j + a.r, y + a.r); }
    if (k < 0.7) for (let j = -a.r; j < a.r; j += 9) { cx.moveTo(x + j + a.r, y - a.r); cx.lineTo(x + j, y + a.r); }
    cx.stroke();
    if (k < 0.5) { line(x - a.r * 0.6, y - a.r * 0.2, x + a.r * 0.1, y + a.r * 0.3, 2.5); line(x + a.r * 0.1, y + a.r * 0.3, x + a.r * 0.5, y - a.r * 0.4, 2.5); }
    cx.restore();
    cx.save(); cx.setLineDash([7, 5]); ell(x, y, a.r, a.r, 960 + i, 1.4); cx.lineWidth = 3; cx.strokeStyle = COL.grey; cx.stroke(); cx.restore();
  });
  else { const pulse = 1 + Math.sin(b.anim * 10) * 0.08; cx.save(); cx.globalAlpha = 0.5; cx.beginPath(); cx.arc(b.x + d.core.ox, G + d.core.oy, d.core.r * pulse, 0, 7); cx.lineWidth = 4; cx.strokeStyle = COL.gold; cx.setLineDash([10, 8]); cx.stroke(); cx.restore(); }
  if (b.tele > 0 && S.st === 'fight') text('!', b.x, G - d.bh - 30, 44, { col: COL.red });
  cx.restore();
}
function drawHUD() {
  if (S.rn && ['rintro', 'run'].includes(S.st)) {
    const R = S.rn, def = RUNS[R.i];
    text(def.name, SW / 2, 22, 18, { col: COL.cream });
    for (let h = 0; h < 6; h++) heart(SW / 2 - 75 + h * 30, 52, 10, h < R.lives);
    const w = Math.min(320, SW * 0.28), x0 = 22;
    text('ESCAPE!', x0, 22, 15, { align: 'left', col: COL.cream });
    polyS([[x0, 38], [x0 + w, 38], [x0 + w, 52], [x0, 52]], 970, 0.6); ink(COL.paper3, 3);
    cx.fillStyle = COL.gold; cx.fillRect(x0 + 3, 41, (w - 6) * RN.progress(), 8);
    text('\u2605 ' + R.stars, SW - 22, 34, 24, { align: 'right', col: COL.gold });
    if (['run', 'rintro'].includes(S.st)) btn(SW / 2, SH - 28, 64, 40, 'II', togglePause, { size: 20 });
    return;
  }
  if (S.st === 'story') return;
  // hearts
  S.players.forEach((p, i) => {
    const x = i === 0 ? 22 : SW - 22, al = i === 0 ? 'left' : 'right', dir = i === 0 ? 1 : -1;
    text(NAMES[i] + (MODE !== 'local' && i === ME ? ' (YOU)' : ''), x, 24, 18, { align: al, col: i === 0 ? COL.gold : COL.pink });
    for (let h = 0; h < 3; h++) heart(x + dir * (14 + h * 30), 54, 11, h < p.hp);
  });
  if (S.boss && (S.st === 'fight' || S.st === 'intro')) {
    const b = S.boss, d = bossDef(), w = Math.min(360, SW * 0.32), x0 = SW / 2 - w / 2;
    text(d.name, SW / 2, 22, 18, { col: COL.cream });
    polyS([[x0, 38], [x0 + w, 38], [x0 + w, 54], [x0, 54]], 980, 0.8); ink(COL.paper3, 3);
    cx.fillStyle = b.exposed ? COL.gold : COL.red; cx.fillRect(x0 + 3, 41, (w - 6) * Math.max(0, b.hp / b.maxHp), 10);
    line(x0 + w / 2, 38, x0 + w / 2, 54, 2);
  }
  if (S.pz && (S.st === 'puzzle' || S.st === 'pturn') && !phoneOpen()) {
    const D = PZ.def(), who = D.who;
    text(PUZZLES[S.pz.pi].name + '  -  ' + (who === 2 ? 'TOGETHER!' : NAMES[who] + "'S TURN"), SW / 2, 26, 20, { col: who === 1 ? COL.pink : who === 0 ? COL.gold : COL.cream });
    text('ROOM ' + (S.pz.seg + 1) + ' OF ' + PUZZLES[S.pz.pi].segs.length, SW / 2, 52, 14, { col: COL.cream, lw: 3 });
  }
  if (S.banner && !phoneOpen()) { const a = Math.min(1, S.banner.t * 3); cx.save(); cx.globalAlpha = a; ribbon(SW / 2, 104, Math.min(SW - 60, S.banner.txt.length * 15 + 80), 46, S.banner.txt, 20, COL.navy); cx.restore(); }
  // pause button (bottom centre, away from the thumbs)
  if (['fight', 'puzzle', 'intro', 'pintro', 'pturn', 'ko'].includes(S.st)) btn(SW / 2, SH - 28, 64, 40, 'II', togglePause, { size: 20 });
}
function drawControls() {
  if (!controlsVisible()) return;
  const pressed = (c) => INP[c.who][c.k];
  for (const w of (ME === -1 ? [0, 1] : [ME])) {
    const st = sticks[w], home = stickHome(w), bx = st ? st.ox : home.x, by = st ? st.oy : home.y;
    cx.save(); cx.globalAlpha = st ? 0.75 : 0.4;
    ell(bx, by, STICK_R, STICK_R, 40 + w, 1.2); ink('rgba(255,248,228,0.35)', 3);
    ell(bx + (st ? st.dx : 0), by + (st ? st.dy : 0), 30, 30, 42 + w, 0.8); ink(w ? '#f6c9cf' : '#f3dca6', 3.5);
    if (!st) text(S.st === 'run' || S.st === 'rintro' ? 'SWIPE' : 'MOVE', bx, by + STICK_R + 14, 13, { col: COL.cream, lw: 3 });
    cx.restore();
  }
  for (const c of CTRLS) {
    const p = S.players[c.who];
    if (c.k === 'j') stampButton(c.x, c.y, c.r, 'JUMP', { pressed: pressed(c), alpha: 0.75, size: c.r * 0.36 });
    else { const max = S.st === 'run' || S.st === 'rintro' ? 0.45 : S.st === 'puzzle' ? (c.who === 0 ? 1.0 : 0.85) : (c.who === 0 ? 4.5 : 0.85); stampButton(c.x, c.y, c.r, c.who === 0 ? 'LEDGE' : 'ERASE', { pressed: pressed(c), alpha: 0.75, size: c.r * 0.33, cd: p.skillCd / max, col: c.who === 0 ? '#f3dca6' : '#f6c9cf' }); }
  }
}
function wrapText(str, x, y, maxW, size) {
  cx.font = '700 ' + size + 'px ' + FONT; const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * size * 1.25, size, { col: COL.ink, stroke: false, weight: 700 }));
}
function panel(w, h) { const x = SW / 2, y = SH / 2; const r0 = { w }; polyS([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 990, 1.6); ink(COL.cream, 5); return { x, y, w, t: y - h / 2, b: y + h / 2 }; }
function dim(a) { cx.fillStyle = 'rgba(20,14,8,' + a + ')'; cx.fillRect(0, 0, SW, SH); }
function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawCards() {
  const mx = SW / 2, my = SH / 2, st = S.st, t = S.stT;
  const anyone = (lbl, act, y) => btn(mx, y, 260, 58, lbl, () => cardAction(ME, act), { col: COL.gold });
  if (st === 'wait') { dim(0.5); text('Connected! Waiting for the host...', mx, my, 26); }
  if (st === 'howto') {
    dim(0.45); const P = panel(Math.min(SW - 40, 900), 410);
    text('HOW TO PLAY', mx, P.t + 34, 30, { col: COL.red });
    const col = (x, i, lines) => { (i ? drawSmudge : drawNib)({ id: i, x, y: P.t + 150, face: i ? -1 : 1, anim: performance.now() / 1000, onG: true, vx: 0, shootT: 0, dashT: 0 }); text(NAMES[i], x, P.t + 172, 24, { col: i ? COL.pink : COL.gold }); lines.forEach((l, k) => text(l, x, P.t + 202 + k * 24, 16, { col: COL.ink, stroke: false, weight: 700 })); };
    col(mx - 210, 0, ['Your ink is the only thing', 'that hurts a boss... once', 'its grey armour is gone.', 'LEDGE: draw an ink platform', '(in the air: right under you).']);
    col(mx + 210, 1, ['Your crumbs rub off the grey', 'pencil armour and pink shots.', 'ERASE: a quick dash that wipes', 'out pink things, puddles and', 'pencil walls. Can\'t hurt bosses much!']);
    text('Shooting is automatic. If one of you is knocked out, touch their ghost to revive them!', mx, P.b - 92, 15, { col: COL.redD, stroke: false, weight: 700 });
    if (MODE !== 'client' && unlockedWorlds() > 1) btn(P.x + P.w / 2 - 110, P.t + 34, 190, 44, 'WORLD ' + ((S.startWorld || 0) + 1) + ' \u25B8', () => cardAction(ME, 'world'), { size: 18 });
    else text('WORLD ' + ((S.startWorld || 0) + 1), P.x + P.w / 2 - 100, P.t + 34, 18, { col: COL.ink, stroke: false });
    if (MODE === 'local') btn(mx, P.b - 42, 260, 56, 'START!', () => cardAction(0, 'ready'), { col: COL.gold });
    else { const r = S.ready[ME]; btn(mx, P.b - 42, 260, 56, r ? 'WAITING FOR PARTNER' : "I'M READY!", () => { if (!r) cardAction(ME, 'ready'); }, { col: r ? COL.greyL : COL.gold, size: r ? 18 : 26 }); }
  }
  if (st === 'intro') {
    const d = bossDef(), k = Math.min(1, t * 2.5);
    dim(0.35 * (1 - Math.max(0, t - 2) * 2));
    if (t < 2.2) { cx.save(); cx.translate(mx, my - 30); cx.scale(k, k); ribbon(0, 0, 560, 80, 'BOSS:  ' + d.name, 30, COL.red); cx.restore(); text(d.sub, mx, my + 34, 22, { col: COL.cream, italic: true }); }
    else text('HERE WE GO!', mx, my, 70 + (t - 2.2) * 40, { col: COL.gold });
  }
  if (st === 'story') {
    const L = STORY[S.story.k], [who, line] = L[Math.min(S.story.line, L.length - 1)];
    dim(0.35);
    const sw = STAGES[S.stage]; ribbon(SW / 2, 40, 460, 50, 'WORLD ' + (sw.w + 1) + ':  ' + WORLDS[sw.w], 22, COL.red);
    text(['PUZZLE', 'ESCAPE', 'BOSS'][S.stage % 3], SW / 2, 80, 16, { col: COL.cream, lw: 4 });
    const tt = performance.now() / 1000, left = who !== 'S';
    if (who === 'N' || who === 'S') {
      cx.save(); cx.translate(left ? SW * 0.2 : SW * 0.8, SH - 70); cx.scale(2.6, 2.6);
      (who === 'N' ? drawNib : drawSmudge)({ id: who === 'N' ? 0 : 1, x: 0, y: 0, face: left ? 1 : -1, anim: tt, onG: true, vx: 0, shootT: Math.sin(tt * 6) > 0.6 ? 0.1 : 0, dashT: 0 });
      cx.restore();
    } else { const bd = BOSSES[STAGES[S.stage].i]; ribbon(SW * 0.2, SH - 120, 300, 60, bd.name, 22, COL.redD); }
    const bw = Math.min(SW * 0.56, 620), bx = left ? SW * 0.62 : SW * 0.38, byy = SH * 0.42;
    polyS([[bx - bw / 2, byy - 70], [bx + bw / 2, byy - 70], [bx + bw / 2, byy + 70], [bx - bw / 2, byy + 70]], 77, 1.4); ink(COL.cream, 4);
    cx.beginPath(); cx.moveTo(bx + (left ? -bw / 2 + 30 : bw / 2 - 30), byy + 70); cx.lineTo(bx + (left ? -bw / 2 - 20 : bw / 2 + 20), byy + 120); cx.lineTo(bx + (left ? -bw / 2 + 80 : bw / 2 - 80), byy + 70); ink(COL.cream, 4);
    const name = who === 'N' ? NAMES[0] : who === 'S' ? NAMES[1] : BOSSES[STAGES[S.stage].i].name;
    text(name, bx - bw / 2 + 20, byy - 46, 18, { align: 'left', col: who === 'N' ? COL.goldD : who === 'S' ? COL.pinkD : COL.red, stroke: false });
    wrapText(line.slice(0, Math.floor(S.story.t * 45)), bx, byy + 6, bw - 50, 24);
    btn(SW - 90, SH - 40, 140, 46, 'NEXT \u25B6', () => cardAction(ME, 'story'), { size: 18 });
  }
  if (st === 'rintro') {
    const def = RUNS[S.rn.i], k = Math.min(1, t * 2.5);
    if (t < 2.6) {
      dim(0.4); cx.save(); cx.translate(mx, my - 90); cx.scale(k, k); ribbon(0, 0, 600, 76, def.name, 30, COL.navy); cx.restore();
      const P = { t: my - 30 };
      ['Swipe the joystick left and right to switch lanes. JUMP over rulers.', 'SMUDGE: hit ERASE when a pencil wall comes, or you BOTH crash!', 'NIB: hit LEDGE before an ink pit to bridge it for you BOTH!', 'You share 6 hearts. Grab stars. Every crash lets the boss catch up!']
        .forEach((l, i) => text(l, mx, P.t + i * 30, 17, { col: i === 1 ? COL.pink : i === 2 ? COL.gold : COL.cream, lw: 4 }));
    } else text('RUN!', mx, my - 40, 80 + (t - 2.6) * 60, { col: COL.gold });
  }
  if (st === 'rdone') {
    dim(0.45); const P = panel(Math.min(SW - 60, 600), 300);
    text('YOU GOT AWAY... FOR NOW!', mx, P.t + 42, 32, { col: COL.red });
    text('Stars grabbed: ' + S.rn.stars, mx, P.t + 104, 22, { col: COL.ink, stroke: false });
    text('Hearts left: ' + S.rn.lives + ' of 6', mx, P.t + 140, 22, { col: COL.ink, stroke: false });
    if (t > 0.8) anyone(S.stage + 1 >= STAGES.length ? 'FINISH' : 'NEXT', 'next', P.b - 46);
  }
  if (st === 'pintro') {
    dim(0.4); const P = panel(Math.min(SW - 60, 760), 230);
    text('PUZZLE: ' + PUZZLES[S.pz.pi].name, mx, P.t + 40, 32, { col: COL.red });
    text('Take turns! While one of you solves a room, the other', mx, P.t + 96, 18, { col: COL.ink, stroke: false, weight: 700 });
    text('plays Hop Blot on the pocket phone. Best score wins bragging rights.', mx, P.t + 124, 18, { col: COL.ink, stroke: false, weight: 700 });
    text('The last room needs you both at once.', mx, P.t + 166, 18, { col: COL.redD, stroke: false, weight: 700 });
  }
  if (st === 'pturn') { const w = PZ.def().who; dim(0.3); ribbon(mx, my - 20, 520, 86, w === 2 ? 'TOGETHER NOW!' : NAMES[w] + "'S TURN!", 42, w === 1 ? COL.pinkD : w === 0 ? COL.goldD : COL.red); }
  if (st === 'ko') { const k = Math.min(1, t * 3); cx.save(); cx.translate(mx, my - 40); cx.rotate(-0.08); cx.scale(k, k); text('BOSS BLOTTED!', 0, 0, 76, { col: COL.gold, lw: 10 }); cx.restore(); }
  if (st === 'win' || st === 'pdone') {
    dim(0.45); const P = panel(Math.min(SW - 60, 620), 330);
    if (st === 'win') {
      text(bossDef().name + ' DEFEATED!', mx, P.t + 40, 30, { col: COL.red });
      const s = S.stats; const rows = [['Fight time', fmtTime(s.stageTime)], ['Hits taken: Nib / Smudge', s.stageHits[0] + ' / ' + s.stageHits[1]], ['Revives: Nib / Smudge', s.revives[0] + ' / ' + s.revives[1]]];
      rows.forEach(([a, b], i) => { text(a, P.x - 220, P.t + 100 + i * 42, 20, { align: 'left', col: COL.ink, stroke: false, weight: 700 }); text(b, P.x + 220, P.t + 100 + i * 42, 22, { align: 'right', col: COL.ink, stroke: false }); });
    } else {
      text('PUZZLE SOLVED!', mx, P.t + 40, 34, { col: COL.red });
      const rows = [['Oopses: Nib / Smudge', S.pz.oops[0] + ' / ' + S.pz.oops[1]], ['Pocket phone best: Nib', String(S.mg[0])], ['Pocket phone best: Smudge', String(S.mg[1])]];
      rows.forEach(([a, b], i) => { text(a, P.x - 220, P.t + 100 + i * 42, 20, { align: 'left', col: COL.ink, stroke: false, weight: 700 }); text(b, P.x + 220, P.t + 100 + i * 42, 22, { align: 'right', col: COL.ink, stroke: false }); });
    }
    if (t > 0.8) anyone(S.stage + 1 >= STAGES.length ? 'FINISH' : 'NEXT', 'next', P.b - 46);
  }
  if (st === 'lose') {
    dim(0.5); const P = panel(Math.min(SW - 60, 600), 300);
    text('BOTH INKED OUT!', mx, P.t + 42, 36, { col: COL.red });
    const b = S.boss, k = S.rn ? RN.progress() : b ? 1 - b.hp / b.maxHp : 0, w = 380;
    text('How close you got:', mx, P.t + 96, 18, { col: COL.ink, stroke: false, weight: 700 });
    polyS([[mx - w / 2, P.t + 116], [mx + w / 2, P.t + 116], [mx + w / 2, P.t + 140], [mx - w / 2, P.t + 140]], 991, 0.8); ink(COL.paper3, 3);
    cx.fillStyle = COL.gold; cx.fillRect(mx - w / 2 + 3, P.t + 119, (w - 6) * k, 18);
    if (t > 0.8) { btn(mx - 120, P.b - 50, 200, 56, 'RETRY', () => cardAction(ME, 'retry'), { col: COL.gold }); btn(mx + 120, P.b - 50, 200, 56, 'MENU', toMenu); }
  }
  if (st === 'end') {
    dim(0.5); const P = panel(Math.min(SW - 60, 700), 400);
    text('THE END!', mx, P.t + 44, 48, { col: COL.red });
    text('The sketchbook is safe. Lights out, Old Tick-Tock.', mx, P.t + 92, 18, { col: COL.ink, stroke: false, italic: true, weight: 700 });
    const s = S.stats;
    text('Total time ' + fmtTime(s.time) + '   -   hits taken ' + (s.hits[0] + s.hits[1]) + '   -   revives ' + (s.revives[0] + s.revives[1]), mx, P.t + 134, 18, { col: COL.ink, stroke: false, weight: 700 });
    text('POCKET PHONE SHOWDOWN', mx, P.t + 186, 26, { col: COL.gold });
    const [a, b] = S.mg;
    text('Nib ' + a + '   vs   Smudge ' + b, mx, P.t + 226, 26, { col: COL.ink, stroke: false });
    text(a === b ? (a ? "It's a tie!" : 'Nobody played the pocket phone!') : (a > b ? 'NIB' : 'SMUDGE') + ' IS THE POCKET PHONE CHAMPION!', mx, P.t + 266, 22, { col: COL.redD });
    btn(mx, P.b - 50, 240, 56, 'MENU', toMenu, { col: COL.gold });
  }
}
function drawPhone() {
  if (!phoneOpen()) return;
  dim(0.45);
  const D = PZ.def(), other = 1 - ME;
  text(NAMES[other] + ' is doing their part of the puzzle...', SW / 2, 30, 20, { col: COL.cream });
  const k = Math.min(1, (SH - 110) / 390); cx.save(); cx.translate(SW / 2, SH / 2 + 22); cx.scale(k, k); MG.draw(0, 0, ME); cx.restore();
  if (S.st === 'pturn') text('GET READY, IT\'S YOUR TURN!', SW / 2, SH - 26, 22, { col: COL.gold });
}
function drawPause() {
  if (!pauseOpen && !(S.paused && screen === 'game')) return;
  dim(0.55); const P = panel(380, 320);
  text('PAUSED', P.x, P.t + 40, 36, { col: COL.red });
  btn(P.x, P.t + 104, 260, 54, 'RESUME', togglePause, { col: COL.gold });
  btn(P.x, P.t + 170, 260, 54, AU.on ? 'SOUND: ON' : 'SOUND: OFF', () => AU.setOn(!AU.on), { size: 22 });
  btn(P.x, P.t + 236, 260, 54, 'QUIT TO MENU', toMenu, { size: 22 });
}
function drawDisconnected() {
  if (screen !== 'game' || MODE === 'local' || NET.connected) return;
  dim(0.6); const P = panel(520, 200);
  text(NET.status || 'Connection lost.', P.x, P.t + 60, 22, { col: COL.ink, stroke: false });
  btn(P.x, P.b - 50, 220, 54, 'MENU', toMenu, { col: COL.gold });
}

function render() {
  cx.setTransform(SC * DPR, 0, 0, SC * DPR, 0, 0);
  cx.fillStyle = '#1a120c'; cx.fillRect(0, 0, SW, SH);
  UIB = [];
  if (screen === 'menu') drawMenu();
  else if (screen === 'host') drawHost();
  else if (screen === 'join') drawJoin();
  else {
    drawWorld();
    // theatre curtains in the spare space at the sides
    if (OX > 1) [0, 1].forEach(s => { const x0 = s ? OX + WW : 0; cx.fillStyle = COL.redD; cx.fillRect(x0, 0, OX, SH); cx.save(); cx.globalAlpha = 0.3; for (let x = x0 + 8; x < x0 + OX; x += 18) line(x, 0, x, SH, 4, COL.ink); cx.restore(); });
    drawHUD(); drawControls(); drawCards(); drawPhone(); drawDisconnected(); drawPause();
  }
  if (toastMsg) { text(toastMsg.m, SW / 2, SH - 100, 18, { col: COL.cream }); }
  if (window.innerHeight > window.innerWidth * 1.1) { cx.fillStyle = '#1a120c'; cx.fillRect(0, 0, SW, SH); text('\u21BB', SW / 2, SH / 2 - 60, 90, { col: COL.gold }); text('Turn your phone sideways', SW / 2, SH / 2 + 30, 34, { col: COL.cream }); }
  drawPost();
}

// ---------- Main loop ----------
const STEP = 1 / 60; let last = performance.now(), acc = 0;
function tick(dt) {
  BOIL = Math.floor(performance.now() / 83);
  readInputs();
  if (toastMsg) { toastMsg.t -= dt; if (toastMsg.t <= 0) toastMsg = null; }
  if (screen === 'game') {
    if (MODE !== 'client') simStep(dt, INP); else clientStep(dt);
    NET.tick(dt);
    const po = phoneOpen();
    if (po) { if (!wasPhone) MG.open(); if (!pauseOpen) MG.update(dt); }
    else if (wasPhone) { SFX.play('ring'); banner('YOUR TURN!', 1.8); }
    wasPhone = po;
    if (MODE !== 'local' && NET.connected && NET.lastHeard && performance.now() - NET.lastHeard > 8000) NET.lost();
  }
  updateFx(dt); SHAKE = Math.max(0, SHAKE - dt * 30);
}
function clientStep(dt) {
  if (!NET.gotSnap) return;
  if (S.banner) S.banner.t -= dt;
  if (S.paused) return;
  const me = S.players[ME];
  if (S.st === 'fight' || S.st === 'ko') movePlayer(me, INP[ME], dt);
  else if (S.st === 'intro') movePlayer(me, {}, dt);
  else if (S.st === 'run' && S.rn) RN.clientStep(dt, INP);
  else if (S.st === 'rintro' && S.rn) RN.local(me, {}, dt);
  else if (S.st === 'puzzle' && S.pz) { PZ.localPlayers(dt, INP); S.pz.t += dt; for (const k in S.pz.wt) S.pz.wt[k] -= dt; }
  S.players.forEach(p => { if (p.id !== ME) remoteTick(p, dt); });
  stepBullets(dt, false); for (const s of S.shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
  for (const L of S.ledges) L.life -= dt;
  if (S.boss) S.boss.anim += dt; S.t += dt;
  const now = performance.now(); pendingLedges = pendingLedges.filter(l => now - l.born < 1500 && !S.ledges.some(q => q.id === l.id));
}
function frame(ts) {
  const dt = Math.min(0.1, (ts - last) / 1000); last = ts; acc += dt;
  let n = 0; while (acc >= STEP && n < 6) { tick(STEP); acc -= STEP; n++; }
  if (n === 6) acc = 0;
  try { render(); handleTaps(); } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
MUS.start('title');
requestAnimationFrame(frame);
window.__ink = { get S() { return S; }, get screen() { return screen; }, startLocal, cardAction, NET, PZ, MG, tick, render, INP, keys, setScreen: s => screen = s };
