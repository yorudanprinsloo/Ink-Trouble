// Stage flow, the 60-a-second step, and the helper that plays your partner in one-phone mode.
import { G, H, R, NETX, VIEW, ev, req, ctl, isHost, movePlayer, stepPads, stepShots, fireAt, hostRevive, resetPlayers, DIFF, HITS, clamp, hyp, NIB, SMUDGE, SPD, solids } from './core.js';
import { loadAdv, loadArena, stepEls, hostAdv, elTargets, snapAdv, applyAdv } from './adv.js';
import { hostFoes, foeTouch, foeTarget, clientFoes, snapFoes, applyFoes } from './foes.js';
import { stepBul, bulTouch, bulTarget } from './bullets.js';
import { startBoss, hostBoss, cosBoss, bossTarget, floodTouch, snapBoss, applyBoss, startRush, hostRush, BOSSES, BZ } from './boss.js';
import { loadRun, stepRun, snapRun, applyRun, bossOn, LW } from './run.js';
import { STAGES, STORY } from './story.js';

export const LOCAL = { active: 0 };
export const onState = { fn() { } };
const setSt = s => { G.st = s; G.stT = 0; onState.fn(s); };

// ---------- Host: moving between stages ----------
export function startStage(i, skip) {
  const st = STAGES[i];
  if (G.mode === 'story' && !skip && st.story) { ev('story', i); return; }
  ev('stage', { ep: G.epoch + 1, mode: G.mode, i, kind: G.mode === 'rush' ? 'rush' : G.mode === 'bossrush' ? 'boss' : st.k, seed: 1 + Math.floor(Math.random() * 1e6), diff: G.diff, w: G.mode === 'rush' ? Math.floor(Math.random() * 3) : st.w });
}
H.story = i => { G.last = ['story', i]; G.stage = i; G.story = { id: STAGES[i].story, w: STAGES[i].w, line: 0 }; G.kind = ''; setSt('story'); };
R.story = (who, line) => { if (G.st !== 'story' || line !== G.story.line) return; if (G.story.line + 1 >= STORY[G.story.id].length) startStage(G.stage, true); else ev('line', G.story.line + 1); };
R.skip = () => { if (G.st === 'story') startStage(G.stage, true); };
H.line = n => { G.story.line = n; onState.fn('line'); };
H.stage = o => {
  G.last = ['stage', { ...o }]; G.snapT = -1; // G.last is what a partner who rejoins gets sent
  G.mode = o.mode; G.stage = o.i; G.kind = o.kind; G.seed = o.seed; G.diff = o.diff; G.world = o.w; G.epoch = Math.max(G.epoch + 1, o.ep); G.hostEpoch = o.ep; G.paused = false;
  G.boss = G.run = G.rush = null; G.foes = []; G.bul = []; G.puds = []; G.shots = []; G.pads = []; G.sup = G.mode === 'bossrush' && o.i !== 2 ? G.sup : 0; G.supP = [-9, -9]; G.falls = [0, 0]; G.hits = [0, 0]; G.stageT = 0; G.stars = 0; G.time = 0; G.banner = null; G.story = null; G.ready = [false, false];
  resetPlayers();
  if (o.kind === 'adv') loadAdv(o.w, o.seed); else if (o.kind === 'run') loadRun(o.w); else { loadArena(o.w, o.kind === 'boss', o.seed); if (o.kind === 'boss') startBoss(o.w); else startRush(); }
  setSt('intro');
};
H.clear = () => { if (G.st !== 'play' && G.st !== 'ko') return; addTotals(); setSt('win'); VIEW.sfx('fanfare'); };
H.lose = () => { if (G.st !== 'play') return; setSt('lose'); VIEW.sfx('lose'); };
H.go = () => setSt('play');
H.finish = () => setSt('end');
H.menu = () => { G.kind = ''; G.L = null; G.run = null; G.boss = null; G.rush = null; setSt('lobby'); };
H.pause = v => { G.paused = !!v; onState.fn('pause'); };
R.pause = (who, v) => ev('pause', v);
R.quit = () => ev('menu');
R.ready = who => { // both players tap to continue
  if (!['win', 'lose', 'end'].includes(G.st)) return; const r = [...G.ready]; r[who] = true; if (NETX.role === 'local') r[0] = r[1] = true; ev('rdy', r[0], r[1]);
  if (!(r[0] && r[1])) return;
  if (G.st === 'lose') { startStage(G.mode === 'rush' ? 0 : G.stage, true); return; }
  if (G.st === 'end' || G.mode === 'rush') { ev('menu'); return; }
  const n = G.stage + (G.mode === 'bossrush' ? 3 : 1); if (n >= STAGES.length) ev('finish'); else startStage(n);
};
H.rdy = (a, b) => { G.ready = [a, b]; onState.fn('ready'); };
R.start = (who, mode, stage, diff) => { G.tot = null; ev('tot0'); G.diff = diff; G.mode = mode; G.stage = stage; startStage(mode === 'bossrush' ? 2 : mode === 'rush' ? 0 : stage); };
H.tot0 = () => { G.tot = { t: 0, falls: [0, 0], hits: [0, 0], stars: 0 }; };
function addTotals() { const T = G.tot || (H.tot0(), G.tot); T.t += G.stageT; T.stars += G.stars; for (const i of [0, 1]) { T.falls[i] += G.falls[i]; T.hits[i] += G.hits[i]; } }

// ---------- Aiming ----------
function aim(p, manual) {
  const fight = G.boss || G.rush || G.foes.some(f => f.ar !== undefined);
  p.tgt = G.L && !fight ? elTargets(p) : G.boss && G.boss.fl ? elTargets(p) : null;
  const f = foeTarget(p, fight ? 28 : 11), b = bulTarget(p, 6);
  if (p.tgt && (manual || fight)) return p.tgt;
  if (G.foes.some(q => q.grab >= 0 && q.grab !== p.id)) return f;
  return b || f || (G.boss ? bossTarget(p) : null);
}
function shootStep(p, inp, dt) {
  p.fireT -= dt; if (p.down || p.held > 0) { p.aim = null; return; }
  const t = aim(p, inp.at); p.aim = t; if (!t || p.fireT > 0 || p.dashT > 0) return;
  if (t.k === 'el') { t.p = p; if (G.shots.some(s => !s.cos && s.t.k === 'el' && s.t.i === t.i)) return; }
  p.fireT = p.id === NIB ? 0.16 : 0.2; fireAt(p, t);
  const q = HITS[t.k].pos(t); if (q && hyp(p.vx, p.vz) < 1) p.face = Math.atan2(q[0] - p.x, q[2] - p.z);
}

// ---------- The step ----------
export function tick(dt, inputs) {
  G.stT += dt; if (G.paused || G.st === 'menu' || !G.kind) return;
  G.time += dt; if (G.toff) { const d = clamp(G.toff, -dt * 0.3, dt * 0.3); G.time += d; G.toff -= d; }
  G.p.forEach(p => { p.own = ctl(p.id); });
  const play = G.st === 'play', host = isHost();
  if (G.st === 'intro' && host && G.stT > 2.6) ev('go');
  if (play) G.stageT += dt;
  if (G.kind === 'run') { if (play) stepRun(dt, inputs); return; }
  if (!G.L) return;
  stepEls(dt);
  for (const p of G.p) {
    if (p.own) { const inp = play || G.st === 'ko' || G.st === 'win' ? inputs[p.id] || {} : {}; movePlayer(p, inp, dt); if (play) { foeTouch(p); bulTouch(p); floodTouch(p); shootStep(p, inp, dt); } }
    else remote(p, dt);
  }
  stepPads(dt); stepShots(dt); stepBul(dt); if (G.boss) cosBoss(dt);
  if (host && play) {
    hostAdv(dt); hostFoes(dt); if (G.boss) hostBoss(dt); if (G.rush) hostRush(dt); hostRevive(dt);
    const down = G.p.filter(p => p.down);
    if (down.length === 2) { if (G.boss || G.rush) { if (G.rush) addTotals(); ev('lose'); } else G.p.forEach(p => { ev('back', p.id); }); }
    else if (down.length && G.kind === 'adv' && down[0].downT > 9) ev('back', down[0].id);
  } else if (!host) clientFoes(dt);
  if (G.st === 'ko' && host && G.stT > 3.4) ev('clear');
}
H.back = id => { const p = G.p[id]; H.rev(id, 3, 0); if (ctl(id)) G.L.respawn(p); };
function remote(p, dt) {
  p.anim += dt; p.emoT = Math.max(0, p.emoT - dt); p.shootT = Math.max(0, p.shootT - dt); p.inv = Math.max(0, p.inv - dt); p.dashT = Math.max(0, p.dashT - dt); if (p.tx === undefined) return;
  let x = p.tx, y = p.ty, z = p.tz; const g = p.tg >= 0 && G.L.el[p.tg]; if (g) { x += g.cx; y += g.top; z += g.cz; }
  const k = Math.min(1, dt * 16); if (hyp(x - p.x, z - p.z) > 5) { p.x = x; p.y = y; p.z = z; } p.x += (x - p.x) * k; p.y += (y - p.y) * (g ? 1 : k); p.z += (z - p.z) * k; if (!g) { p.tx += p.vx * dt * 0.7; p.tz += p.vz * dt * 0.7; }
  p.face += Math.atan2(Math.sin(p.tf - p.face), Math.cos(p.tf - p.face)) * k;
  if (p.ts && play1()) { p.fireT -= dt; if (p.fireT <= 0) { p.fireT = p.id ? 0.2 : 0.16; fireAt(p, p.ts, true); } }
}
const play1 = () => G.st === 'play';

// ---------- What travels between phones ----------
const q2 = v => Math.round(v * 100) / 100;
export function packMe() {
  const p = G.p[NETX.me]; if (G.kind === 'run') return ['r', q2(p.rx), q2(p.ry), p.shootT > 0 ? 1 : 0];
  const g = G.L && p.onG && p.gid >= 0 && G.L.el[p.gid].mv ? G.L.el[p.gid] : null; let ts = 0; if (p.aim && p.shootT > 0) { const a = HITS[p.aim.k].pos(p.aim); if (a) ts = a.map(q2); }
  return ['w', q2(p.x - (g ? g.cx : 0)), q2(p.y - (g ? g.top : 0)), q2(p.z - (g ? g.cz : 0)), g ? p.gid : -1, q2(p.vx), q2(p.vz), q2(p.face), p.onG ? 1 : 0, q2(Math.max(0, p.dashT)), ts, p.held > 0 ? 1 : 0, G.epoch];
}
export function unpackThem(a) {
  const p = G.p[1 - NETX.me]; if (!a) return;
  if (a[0] === 'r') { if (G.kind !== 'run') return; p.tx = a[1]; p.ty = a[2]; if (a[3]) p.shootT = 0.2; return; }
  if (G.kind === 'run' || !G.L) return;
  [, p.tx, p.ty, p.tz, p.tg, p.vx, p.vz, p.tf] = a; p.onG = !!a[8]; if (a[9] > 0) p.dashT = Math.max(p.dashT, a[9]); p.ts = a[10] || null; p.held = a[11] ? 1 : 0;
}
export function snap() {
  const o = { e: G.epoch, t: q2(G.time), s: G.st, me: packMe(), pl: G.p.map(p => [p.hp, p.down ? 1 : 0]), su: q2(G.sup), sp: G.supP.map(q2), st: [G.stars, G.falls, G.hits, q2(G.stageT)], pa: G.paused ? 1 : 0 };
  if (G.kind === 'run') o.r = snapRun(); else if (G.L) { o.a = snapAdv(); o.f = snapFoes(); if (G.boss) o.b = snapBoss(); if (G.rush) o.q = [G.rush.wave, G.rush.score]; }
  return o;
}
export function applySnap(o) {
  if (!G.kind || o.e !== G.hostEpoch || o.t < G.snapT) return; // snapshots can arrive out of order
  G.snapT = o.t;
  const off = o.t + 0.04 - G.time; if (Math.abs(off) > 0.6) { G.time = o.t; G.toff = 0; } else G.toff = off;
  unpackThem(o.me); o.pl.forEach((a, i) => { const p = G.p[i], d = !!a[1]; p.hp = a[0]; if (p.down !== d) { p.down = d; p.downT = 0; if (d) p.held = 0; } });
  G.sup = o.su; G.supP = o.sp; [G.stars, G.falls, G.hits, G.stageT] = o.st;
  if (o.r) applyRun(o.r); if (o.a && G.L) applyAdv(o.a); if (o.f && G.L) applyFoes(o.f); if (o.b) applyBoss(o.b); if (o.q && G.rush) { G.rush.wave = o.q[0]; G.rush.score = o.q[1]; }
}

// A phone that dropped out and came back picks up right where the pair left off.
export function resumeInfo(who) {
  const p = G.p[who], o = { s: G.st, t: G.time, line: G.story ? G.story.line : 0, w: who, p: [p.x, p.y, p.z, p.cp], wh: G.rush ? 1 : 0 };
  if (G.L) { o.el = G.L.el.filter(e => e.t === 'draw' && e.on || e.t === 'wall' && !e.on).map(e => [e.i, e.rem]); o.mv = G.L.el.filter(e => e.t === 'mov').map(e => [e.i, e.v]); o.ky = G.L.el.filter(e => e.t === 'keys').map(e => [e.i, e.prog]); o.star = Object.keys(G.starGot).map(Number); }
  if (G.run) o.run = [G.run.d, G.run.lives, G.run.ob.filter(q => q.done).map(q => q.i), G.run.bosses.map(b => b.st)];
  return o;
}
H.resume = o => {
  G.time = o.t; const p = G.p[o.w];
  if (G.L) { o.el.forEach(([i, r]) => { const e = G.L.el[i]; e.rem = r; e.on = e.t === 'draw'; }); o.mv.forEach(([i, v]) => { G.L.el[i].v = v; }); o.ky.forEach(([i, v]) => { G.L.el[i].prog = v; }); o.star.forEach(i => H.gstar(i)); p.cp = 0; G.L.cps.forEach((c, i) => { if (-o.p[2] >= c.d - 1 && o.p[1] > c.top - 0.6) p.cp = i; }); if (o.s === 'play') G.L.respawn(p); }
  if (o.run) { const r = G.run; r.d = o.run[0]; r.lives = o.run[1]; o.run[2].forEach(i => { r.ob[i].done = 1; r.ob[i].pk = 1; }); r.ob.forEach(q => { if (q.z < r.d) q.got = { 0: 1, 1: 1 }; }); r.bosses.forEach((b, i) => { b.st = o.run[3][i]; }); p.inv = 2; }
  if (G.st === 'story') { if (o.line) H.line(o.line); } else if (G.st !== o.s) setSt(o.s); H.banner('BACK TOGETHER!');
};

// ---------- Helper partner for one-phone mode ----------
const B = { t: 0, x: 0, z: 0, lane: 0 };
export function bot(p, dt) {
  const inp = { x: 0, z: 0, j: true }, q = G.p[1 - p.id]; if (G.st !== 'play') return inp;
  if (G.kind === 'run') return botRun(p, dt);
  if (G.kind === 'adv') return inp; // you swap between the two yourself
  if (G.supP[1 - p.id] > G.time - 2) req(p.id, 'super');
  B.t -= dt; if (B.t <= 0) { B.t = 0.8 + Math.random(); const s = p.id ? 1 : -1; B.x = clamp(q.x * 0.4 + s * (2 + Math.random() * 6), -12, 12); B.z = Math.random() * 9 - 3; }
  let gx = B.x - p.x, gz = B.z - p.z; const l = hyp(gx, gz); if (l > 1) { gx /= l; gz /= l; } else gx = gz = 0;
  if (q.down && !p.down) { gx = q.x - p.x; gz = q.z - p.z; const m = hyp(gx, gz) || 1; gx /= m; gz /= m; }
  const fl = G.boss && G.boss.fl; if (fl) { const d = G.L.el.filter(e => e.hid && e.on).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0]; if (d) { gx = d.x - p.x; gz = d.z - p.z; const m = hyp(gx, gz); if (m > 1) { gx /= m; gz /= m; } if (p.onG && p.y < 1 && m < 4.5) inp.jp = true; } }
  let ax = 0, az = 0;
  for (const b of G.bul) {
    if (b.k === 'ring') { const d = hyp(p.x - b.x, p.z - b.z) - b.rad; if (d > 0 && d < b.spd * 0.22) inp.jp = true; }
    else if (b.k === 'bar') { const a = Math.atan2(p.x - b.x, p.z - b.z), pr = b.dbl ? Math.PI : Math.PI * 2, df = (((a - b.ang) % pr) + pr) % pr; if (b.t > 0.8 && df < b.w * 0.24) inp.jp = true; }
    else { const x = b.lob ? b.tx : b.x + (b.vx || 0) * 0.3, z = b.lob ? b.tz : b.z + (b.vz || 0) * 0.3, dx = p.x - x, dz = p.z - z, d = hyp(dx, dz), r = b.k === 'pend' ? 4 : 2.2; if (d < r) { ax += dx / (d + 0.1) * (r - d); az += dz / (d + 0.1) * (r - d); if (d < 1.2 && b.pink && p.id === SMUDGE) inp.sk = true; } }
  }
  for (const u of G.puds) { const dx = p.x - u.x, dz = p.z - u.z, d = hyp(dx, dz); if (d < 2) { ax += dx * 1.2; az += dz * 1.2; } }
  for (const f of G.foes) { const dx = p.x - f.x, dz = p.z - f.z, d = hyp(dx, dz); if (d < 3 && f.grab !== q.id) { ax += dx / (d + 0.1) * 1.4; az += dz / (d + 0.1) * 1.4; } }
  inp.x = gx + ax * 1.6; inp.z = gz + az * 1.6; return inp;
}
function botRun(p, dt) {
  const r = G.run, inp = {}; const bad = l => r.ob.some(o => !o.done && (o.side < 0 || o.side === p.id) && o.lane === l && (o.t === 'crate' || o.t === 'blob') && o.z - r.d > -0.5 && o.z - r.d < 8.5);
  const ahead = r.ob.filter(o => !o.done && (o.side < 0 || o.side === p.id) && o.z - r.d > 0 && o.z - r.d < r.sp);
  for (const o of ahead) { const a = o.z - r.d; if (o.t === 'hurdle' && o.lane === p.lane && a < r.sp * 0.2) inp.jp = true; if (a < r.sp * 0.7 && (o.t === 'wall' && p.id === SMUDGE || o.t === 'gap' && p.id === NIB)) inp.sk = true; if (o.t === 'gap' && a < 3) inp.jp = true; }
  const key = ahead.find(o => o.t === 'key' && !(o.got && o.got[p.id])); let want = p.lane; if (bad(p.lane)) want = [0, -1, 1].filter(l => !bad(l)).sort((a, b) => Math.abs(a - p.lane) - Math.abs(b - p.lane))[0] ?? p.lane; else if (key && !bad(key.lane)) want = key.lane;
  if (want !== p.lane && Math.abs(p.rx - p.lane * LW) < 0.4) inp.lc = Math.sign(want - p.lane); if (bossOn() && Math.random() < dt * 4) inp.sk = true; return inp;
}
