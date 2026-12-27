// Stage flow and the 60-a-second step.
import { LOCAL, G, H, R, NETX, VIEW, ev, ctl, isHost, movePlayer, stepPads, stepShots, fireAt, hostRevive, resetPlayers, DIFF, HITS, clamp, hyp, NIB, perk } from './core.js';
import { loadAdv, loadArena, stepEls, hostAdv, elTargets, snapAdv, applyAdv } from './adv.js';
import { hostFoes, foeTouch, foeTarget, clientFoes, snapFoes, applyFoes } from './foes.js';
import { stepBul, bulTouch, bulTarget } from './bullets.js';
import { startBoss, hostBoss, cosBoss, bossTarget, floodTouch, snapBoss, applyBoss } from './boss.js';
import { startRush, hostRush, rushTravel, rushBoss, snapRush, applyRush, saveRush, resumeRush } from './rush.js';
import { loadParty, stepParty, hostParty, snapParty, applyParty, saveParty, resumeParty } from './party.js';
import { stageInfo } from './modes.js';
import { loadRun, grow, stepRun, snapRun, applyRun } from './run.js';
import { loadFly, stepFly, packFly, snapFly, applyFly, saveFly, resumeFly } from './fly.js';
import { STAGES, STORY } from './story.js';

export { LOCAL };
export const onState = { fn() { } };
const setSt = s => { G.st = s; G.stT = 0; onState.fn(s); };

// ---------- Host: moving between stages ----------
export function startStage(i, skip) {
  const st = STAGES[i]; if (G.mode === 'story' && !skip && st.story) { ev('story', i); return; } ev('stage', stageInfo(i));
}
H.story = i => { G.last = ['story', i]; if (i >= 0) G.stage = i; G.story = i < 0 ? { id: 'end', w: 5, line: 0 } : { id: STAGES[i].story, w: STAGES[i].w, line: 0 }; G.kind = ''; setSt('story'); }; // story -1 is the ending
R.story = (who, line) => { if (G.st !== 'story' || line !== G.story.line) return; if (G.story.line + 1 >= STORY[G.story.id].length) told(); else ev('line', G.story.line + 1); };
R.skip = () => { if (G.st === 'story') told(); };
const told = () => { if (G.story.id === 'end') ev('finish'); else startStage(G.stage, true); };
H.line = n => { G.story.line = n; onState.fn('line'); };
H.stage = o => {
  G.last = ['stage', { ...o }]; G.snapT = -1; // G.last is what a partner who rejoins gets sent
  G.mode = o.mode; G.stage = o.i; G.day = o.day; G.kind = o.kind; G.seed = o.seed; G.diff = o.diff; G.world = o.w; G.epoch = Math.max(G.epoch + 1, o.ep); G.hostEpoch = o.ep; G.paused = false;
  G.boss = G.run = G.rush = G.fly = G.party = null; G.perk = o.perk || [{}, {}]; G.mut = o.mut || {}; G.kills = 0; G.beaten = -1; G.goal = { rev: 0, duet: 0, stomp: 0, supers: 0, five: 0 }; G.foes = []; G.bul = []; G.puds = []; G.shots = []; G.pads = []; G.sup = o.sup !== undefined ? o.sup : G.mode === 'bossrush' && o.i !== 2 ? G.sup : 0; G.supP = [-9, -9]; G.falls = [0, 0]; G.hits = [0, 0]; G.stageT = 0; G.stars = 0; G.time = 0; G.banner = null; G.story = null; G.ready = [false, false];
  resetPlayers();
  if (o.kind === 'adv') loadAdv(o.w, o.seed); else if (o.kind === 'run') loadRun(o.w, o.endless ? o.seed : undefined); else if (o.kind === 'fly') loadFly(); else if (o.kind === 'party') { G.cup = o.cup || null; loadParty(o.g, o.cup, o.seed); } else { loadArena(o.w, o.kind === 'boss' || !!(o.carry && o.carry.boss), o.seed); if (o.kind === 'boss') startBoss(o.w); else startRush(o.carry); }
  setSt('intro');
};
H.clear = () => { if (G.st !== 'play' && G.st !== 'ko') return; addTotals(); if (G.L && G.L.holes) for (const e of G.L.el) if (e.strip !== undefined) { e.on = true; e.rem = 999; e.warn = 0; } setSt('win'); VIEW.sfx('fanfare'); };
H.lose = () => { if (G.st !== 'play') return; setSt('lose'); VIEW.sfx('lose'); };
H.go = () => setSt('play');
H.finish = () => { G.ready = [false, false]; setSt('end'); };
H.menu = () => { G.kind = ''; G.L = null; G.run = G.fly = G.party = null; G.mut = {}; G.perk = [{}, {}]; G.boss = null; G.rush = null; setSt('lobby'); };
H.pause = v => { G.paused = !!v; onState.fn('pause'); };
R.pause = (who, v) => ev('pause', v);
R.quit = () => ev('menu');
R.ready = who => { // both players tap to continue
  if (!['win', 'lose', 'end'].includes(G.st)) return; const r = [...G.ready]; r[who] = true; if (NETX.role === 'local') r[0] = r[1] = true; ev('rdy', r[0], r[1]);
  if (!(r[0] && r[1])) return;
  const m = G.mode; if (m === 'cup') { if (G.party && G.party.cup && G.party.cup.n < 4) { G.cup = { ...G.party.cup, n: G.party.cup.n + 1 }; startStage(0); } else { G.cup = null; ev('menu'); } return; }
  if (m === 'party') { startStage(G.party.g); return; } if (m === 'rush' || m === 'endless') { startStage(0, true); return; }
  if (G.st === 'lose') { startStage(G.stage, true); return; } if (G.st === 'end' || m === 'daily') { ev('menu'); return; }
  const n = G.stage + (m === 'bossrush' ? 3 : 1); if (n < STAGES.length) startStage(n); else if (m === 'story') ev('story', -1); else ev('finish');
};
H.rdy = (a, b) => { G.ready = [a, b]; onState.fn('ready'); };
R.start = (who, mode, stage, diff, day) => { if (G.kind || G.st === 'story' || !DIFF[diff]) return; G.tot = null; ev('tot0'); G.diff = diff; G.mode = mode; G.stage = stage; G.day = day; G.cup = null; startStage(mode === 'bossrush' ? 2 : mode === 'story' || mode === 'party' ? stage : 0); };
H.tot0 = () => { G.tot = { t: 0, falls: [0, 0], hits: [0, 0], stars: 0 }; };
function addTotals() { const T = G.tot || (H.tot0(), G.tot); T.t += G.stageT; T.stars += G.stars; for (const i of [0, 1]) { T.falls[i] += G.falls[i]; T.hits[i] += G.hits[i]; } }

// ---------- Aiming ----------
function aim(p, manual) {
  const fight = G.boss || G.rush || G.foes.some(f => f.ar !== undefined);
  p.tgt = G.L && (!fight || G.L.holes || G.boss && G.boss.fl) ? elTargets(p) : null;
  const f = foeTarget(p, fight ? 28 : 11), b = bulTarget(p, 6);
  if (p.tgt && (manual || fight)) return p.tgt;
  if (G.foes.some(q => q.grab >= 0 && q.grab !== p.id)) return f;
  return b || f || (G.boss ? bossTarget(p) : null);
}
function shootStep(p, inp, dt) {
  p.fireT -= dt; if (p.down || p.held > 0) { p.aim = null; return; }
  const t = aim(p, inp.at); p.aim = t; if (!t || p.fireT > 0 || p.dashT > 0) return;
  if (t.k === 'el') { t.p = p; if (G.shots.some(s => !s.cos && s.t.k === 'el' && s.t.i === t.i)) return; }
  p.fireT = (p.id === NIB ? 0.16 : 0.2) / (1 + 0.2 * perk(p.id, 'rapid')); fireAt(p, t);
  const q = HITS[t.k].pos(t); if (q && hyp(p.vx, p.vz) < 1) p.face = Math.atan2(q[0] - p.x, q[2] - p.z);
}

// After a win the two of them run up to each other and turn to face you
function meet(p) { const q = G.p[1 - p.id], x = clamp((p.x + q.x) / 2, -9, 9) + (p.id ? 1.25 : -1.25) - p.x, z = (p.z + q.z) / 2 - p.z, d = hyp(x, z); if (d > 0.3 && !G.party) return { x: x / d * Math.min(1, d), z: z / d * Math.min(1, d) }; p.face = Math.atan2(Math.sin(p.face), Math.cos(p.face)) * 0.85; return {}; }

// ---------- The step ----------
export function tick(dt, inputs) {
  G.stT += dt; if (G.paused || G.st === 'menu' || !G.kind) return;
  G.time += dt; if (G.toff) { const d = clamp(G.toff, -dt * 0.3, dt * 0.3); G.time += d; G.toff -= d; }
  G.p.forEach(p => { p.own = ctl(p.id); });
  const play = G.st === 'play', host = isHost();
  if (G.st === 'intro' && host && G.stT > 2.6) ev('go');
  if (play) G.stageT += dt;
  if (G.kind === 'run') { if (play) stepRun(dt, inputs); return; } if (G.kind === 'fly') { if (play) stepFly(dt, inputs); return; }
  if (!G.L) return;
  stepEls(dt); if (G.party) stepParty(dt);
  for (const p of G.party && Math.random() < 0.5 ? [G.p[1], G.p[0]] : G.p) { // in party games neither friend always goes first
    if (p.own) { const inp = play || G.st === 'ko' ? inputs[p.id] || {} : G.st === 'win' ? meet(p) : {}; movePlayer(p, inp, dt); if (play) { if (G.party) bulTouch(p); else { foeTouch(p); bulTouch(p); floodTouch(p); shootStep(p, inp, dt); } } }
    else remote(p, dt);
  }
  stepPads(dt); stepShots(dt); stepBul(dt); if (G.boss) cosBoss(dt);
  if (host && G.rush && G.rush.to && (play || G.st === 'ko')) { rushTravel(dt); return; }
  if (host && play && G.party) hostParty(dt);
  else if (host && play) {
    hostAdv(dt); hostFoes(dt); if (G.boss) hostBoss(dt); if (G.rush) hostRush(dt); hostRevive(dt);
    const down = G.p.filter(p => p.down);
    if (down.length === 2) { if (G.boss || G.rush) { if (G.rush) addTotals(); ev('lose'); } else G.p.forEach(p => { ev('back', p.id); }); }
    else if (down.length && G.kind === 'adv' && down[0].downT > 9) ev('back', down[0].id);
  } else if (!host) clientFoes(dt);
  if (G.st === 'ko' && host && G.stT > 3.4) { if (G.rush) rushBoss(); else ev('clear'); }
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
  const p = G.p[NETX.me]; if (G.kind === 'run') return ['r', q2(p.rx), q2(p.ry), p.shootT > 0 ? 1 : 0]; if (G.kind === 'fly') return packFly(p);
  const g = G.L && p.onG && p.gid >= 0 && G.L.el[p.gid].mv ? G.L.el[p.gid] : null; let ts = 0; if (p.aim && p.shootT > 0) { const a = HITS[p.aim.k].pos(p.aim); if (a) ts = a.map(q2); }
  return ['w', q2(p.x - (g ? g.cx : 0)), q2(p.y - (g ? g.top : 0)), q2(p.z - (g ? g.cz : 0)), g ? p.gid : -1, q2(p.vx), q2(p.vz), q2(p.face), p.onG ? 1 : 0, q2(Math.max(0, p.dashT)), ts, p.held > 0 ? 1 : 0, G.epoch];
}
export function unpackThem(a) {
  const p = G.p[1 - NETX.me]; if (!a) return;
  if (a[0] === 'r' || a[0] === 'f') { if (G.kind !== (a[0] === 'r' ? 'run' : 'fly')) return; p.tx = a[1]; p.ty = a[2]; if (a[3]) p.shootT = 0.2; return; }
  if (G.kind === 'run' || G.kind === 'fly' || !G.L) return;
  [, p.tx, p.ty, p.tz, p.tg, p.vx, p.vz, p.tf] = a; p.onG = !!a[8]; if (a[9] > 0) p.dashT = Math.max(p.dashT, a[9]); p.ts = a[10] || null; p.held = a[11] ? 1 : 0;
}
export function snap() {
  const o = { e: G.epoch, t: q2(G.time), s: G.st, me: packMe(), pl: G.p.map(p => [p.hp, p.down ? 1 : 0]), su: q2(G.sup), sp: G.supP.map(q2), st: [G.stars, G.falls, G.hits, q2(G.stageT), G.kills], pa: G.paused ? 1 : 0 };
  if (G.kind === 'run') o.r = snapRun(); else if (G.kind === 'fly') o.y = snapFly(); else if (G.L) { o.a = snapAdv(); o.f = snapFoes(); if (G.boss) o.b = snapBoss(); if (G.rush) o.q = snapRush(); if (G.party) o.p = snapParty(); }
  return o;
}
export function applySnap(o) {
  if (!G.kind || o.e !== G.hostEpoch || o.t < G.snapT) return; // snapshots can arrive out of order
  G.snapT = o.t;
  const off = o.t + 0.04 - G.time; if (Math.abs(off) > 0.6) { G.time = o.t; G.toff = 0; } else G.toff = off;
  unpackThem(o.me); o.pl.forEach((a, i) => { const p = G.p[i], d = !!a[1]; p.hp = a[0]; if (p.down !== d) { p.down = d; p.downT = 0; if (d) p.held = 0; } });
  G.sup = o.su; G.supP = o.sp; [G.stars, G.falls, G.hits, G.stageT, G.kills] = o.st;
  if (o.r) applyRun(o.r); if (o.y) applyFly(o.y); if (o.a && G.L) applyAdv(o.a); if (o.f && G.L) applyFoes(o.f); if (o.b) applyBoss(o.b); if (o.q && G.rush) applyRush(o.q); if (o.p) applyParty(o.p);
}

// A phone that dropped out and came back picks up right where the pair left off.
const KEEP = { keys: ['prog'], soup: ['prog'], dots: ['prog'], shelf: ['rd'], mov: ['v'], train: ['v'], chase: ['v', 'st'], pup: ['cx', 'cz', 'gx', 'gz'] }; // what each kind of level piece has to remember
export function resumeInfo(who) {
  const p = G.p[who], o = { s: G.st, t: G.time, line: G.story ? G.story.line : 0, w: who, p: [p.x, p.y, p.z, p.cp], perk: G.perk, winds: G.p.map(q => q.winds) };
  if (G.L) {
    const E = G.L.el; o.el = E.filter(e => e.t === 'draw' && e.on && e.strip === undefined || e.t === 'wall' && !e.on).map(e => [e.i, e.rem]); o.off = E.filter(e => e.strip !== undefined && !e.on).map(e => e.i);
    o.num = E.filter(e => KEEP[e.t]).map(e => [e.i, ...KEEP[e.t].map(k => e[k])]); o.star = Object.keys(G.starGot).map(Number); o.page = Object.keys(G.pages).map(Number);
  }
  if (G.run) { const r = G.run; o.run = [r.d, r.lives, r.ob.filter(q => q.done && q.z > r.d - 40).map(q => q.i), r.bosses.map(b => b.st)]; }
  if (G.fly) o.fly = saveFly(); if (G.rush) o.rush = saveRush(); if (G.party) o.party = saveParty(); return o;
}
H.resume = o => {
  G.time = o.t; const p = G.p[o.w]; if (G.kind) { G.perk = o.perk; G.p.forEach((q, i) => { q.winds = o.winds[i]; }); }
  if (G.L) {
    const E = G.L.el; o.el.forEach(([i, r]) => { const e = E[i]; e.rem = r; e.on = e.t === 'draw'; }); o.off.forEach(i => { E[i].on = false; E[i].rem = 0; }); o.num.forEach(([i, ...v]) => { const e = E[i]; KEEP[e.t].forEach((k, j) => { if (v[j] !== undefined && v[j] !== null) e[k] = v[j]; }); if (e.t === 'chase' && e.st === 1) G.L.wipe = e.v; });
    o.star.forEach(i => H.gstar(i)); o.page.forEach(i => { G.pages[i] = 1; }); if (!G.party) { p.cp = 0; G.L.cps.forEach((c, i) => { if (-o.p[2] >= c.d - 1 && o.p[1] > c.top - 0.6) p.cp = i; }); if (o.s === 'play') G.L.respawn(p); }
  }
  if (o.run) { const r = G.run; if (r.endless) grow(r, o.run[0] + 260); r.d = o.run[0]; r.lives = o.run[1]; o.run[2].forEach(i => { r.ob[i].done = 1; r.ob[i].pk = 1; }); r.ob.forEach(q => { if (q.z < r.d) q.got = { 0: 1, 1: 1 }; }); r.bosses.forEach((b, i) => { b.st = o.run[3][i] || 0; }); p.inv = 2; }
  if (o.fly) resumeFly(o.fly); if (o.rush && G.rush) resumeRush(o.rush); if (o.party && G.party) resumeParty(o.party);
  if (G.st === 'story') { if (o.line) H.line(o.line); } else if (G.st !== o.s) setSt(o.s); H.banner('BACK TOGETHER!');
};
