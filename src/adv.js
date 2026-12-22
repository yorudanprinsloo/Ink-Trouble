// Level machinery: signals, moving pieces, ink drawings, pencil walls, puzzles, ambushes.
// The host decides signals; both phones move the pieces themselves so rides feel smooth.
import { G, H, R, HITS, VIEW, ev, req, ctl, isHost, clamp, approach, hyp, insideTop, hurtMe, sfx, fx, pop, NAMES, NIB, SMUDGE } from './core.js';
import { ADV, arenaLevel, prepare, keyX, near } from './levels.js';
import { spawnFoe } from './foes.js';

export function loadAdv(i, seed) { G.L = ADV[i](); prepare(G.L, seed); finish(); }
export function loadArena(world, boss, seed) { G.L = arenaLevel(world, boss); prepare(G.L, seed); finish(); }
function finish() {
  const L = G.L; G.sig = {}; G.pads = []; G.shots = []; G.foes = []; G.bul = []; G.puds = []; G.starGot = {}; G.stars = 0;
  L.touch = p => touch(p); G.p.forEach(p => { p.cp = 0; L.respawn(p); p.y = L.cps[0].top; p.onG = true; p.wasG = true; });
  L.arenas = L.el.filter(e => e.t === 'arena'); L.arenas.forEach(a => { a.wave = -1; a.done = false; a.wait = 0; });
}
const on = s => !s || !!G.sig[s];

// Moving pieces. Runs on both phones.
export function stepEls(dt) {
  const L = G.L, t = G.time;
  for (const e of L.el) {
    if (e.t === 'mov') {
      const tgt = on(e.when) ? 1 : 0, v = approach(e.v, tgt, e.spd * dt); e.v = v;
      const k = v * v * (3 - 2 * v), x = e.a.x + (e.to.x - e.a.x) * k, z = e.a.z + (e.to.z - e.a.z) * k, top = e.a.top + (e.to.top - e.a.top) * k;
      e.dx = x - e.cx; e.dz = z - e.cz; e.cx = x; e.cz = z; e.top = top; e.bot = top - e.h;
      if (e.st === 'door') e.on = v < 0.75;
    } else if (e.t === 'gear') { e.da = e.w * dt; e.v += e.da; }
    else if (e.t === 'orb') {
      e.w0 = approach(e.w0 || 0, on(e.when) ? e.w : 0, 3 * dt); e.v += e.w0 * dt;
      if (e.net !== undefined) { e.v += (e.net - e.v) * Math.min(1, dt * 4); }
      const a = e.a0 + e.v, x = e.x + Math.sin(a) * e.rad, z = e.z + Math.cos(a) * e.rad; e.dx = x - e.cx; e.dz = z - e.cz; e.cx = x; e.cz = z;
      if (e.first === undefined) { e.first = 1; e.dx = e.dz = 0; }
    } else if (e.t === 'draw' || e.t === 'wall') { if (e.rem > 0 && e.rem < 900) { e.rem -= dt; if (e.rem <= 0) { e.rem = 0; e.on = e.t === 'wall'; VIEW.fx('dust', e.cx, e.top, e.cz); } } }
    else if (e.t === 'pend') { const a = Math.sin((t / e.per) * Math.PI * 2 + e.ph) * 1.0; e.px = e.x + Math.sin(a) * e.amp * 1.25; e.py = e.top + 5.4 - Math.cos(a) * 4.5; e.ang = a; }
  }
}
// Things my own player bumps into. Runs on the phone that owns the player.
function touch(p) {
  const L = G.L;
  for (const e of L.el) {
    if (e.t === 'bounce') { if (p.vy <= 0 && on(e.when) && near(p, e, e.r) && Math.abs(p.y - e.top) < 0.35) { p.vy = e.v; p.onG = false; p.coy = 0; p.padOk = true; VIEW.sfx('boing'); VIEW.fx('dust', p.x, p.y, p.z); e.sq = 1; } }
    else if (e.t === 'launch') { const s = on(e.sig); if (s && !(e.was && e.was[p.id]) && near(p, e, e.r) && Math.abs(p.y - e.top) < 0.5) { p.vx = e.v[0]; p.vy = e.v[1]; p.vz = e.v[2]; p.fly = true; p.onG = false; p.wasG = false; p.gid = -1; p.coy = 0; p.dashT = 0; p.face = Math.atan2(p.vx, p.vz); VIEW.sfx('launch'); VIEW.pop('WHEEE!', p.x, p.y + 2, p.z, 'gold'); } (e.was = e.was || {})[p.id] = s; }
    else if (e.t === 'star') { if (!G.starGot[e.i] && Math.abs(p.y + 0.8 - e.y) < 1.3 && near(p, e, 1.1)) { G.starGot[e.i] = 1; VIEW.sfx('coin'); VIEW.fx('star', e.x, e.y, e.z); req(p.id, 'star', e.i); } }
    else if (e.t === 'pend') { if (!p.down && hyp(p.x - e.px, p.z - e.z) < 1.25 && Math.abs(p.y + 0.75 - e.py) < 1.5) hurtMe(p, Math.sign(p.x - e.px) * 0.3, 0.9); }
  }
  for (let i = p.cp + 1; i < L.cps.length; i++) { const c = L.cps[i]; if (p.onG && -p.z >= c.d - 1 && p.y > c.top - 0.6) { p.cp = i; if (!L.arena) VIEW.sfx('cp'); } }
}
R.star = (who, i) => { ev('gstar', i); };
H.gstar = i => { G.starGot[i] = 1; G.stars = Object.keys(G.starGot).length; };
R.draw = (who, i) => { const e = G.L.el[i]; ev('drawn', i, e.time || 999); };
H.drawn = (i, t) => { const e = G.L.el[i]; if (!e) return; e.rem = t; e.on = e.t === 'draw'; e.popT = 0; VIEW.sfx(e.t === 'draw' ? 'draw' : 'plate'); VIEW.fx(e.t === 'draw' ? 'ink' : 'rub', e.cx, e.t === 'draw' ? e.top : e.base + 2, e.cz); };
R.erase = (who, i) => { const e = G.L.el[i]; if (e.on) ev('drawn', i, e.time || 999); };

// Which level pieces can this player shoot right now?
export const RANGE = 14;
export function elTargets(p, out) {
  const L = G.L; let best = null, bd = 1e9;
  for (const e of L.el) {
    if (e.hid && !(G.boss && G.boss.fl && G.boss.fl.st)) continue;
    const mine = e.t === 'draw' ? p.id === NIB && e.rem < (e.time ? e.time * 0.55 : 0.1) : e.t === 'wall' ? p.id === SMUDGE && e.on : false;
    if (!mine) continue;
    const dx = p.x - clamp(p.x, e.cx - e.hw, e.cx + e.hw), dz = p.z - clamp(p.z, e.cz - e.hd, e.cz + e.hd), d = hyp(dx, dz);
    if (d > RANGE || e.cz - e.hd > p.z + 3) continue;
    if (out) out.push(e.i);
    if (d < bd) { bd = d; best = e; }
  }
  return best && { k: 'el', i: best.i, d: bd, p };
}
HITS.el = {
  pos: t => { const e = G.L.el[t.i], p = t.p; return e && [clamp(p.x, e.cx - e.hw, e.cx + e.hw), e.t === 'wall' ? e.base + 2 : e.top, clamp(p.z, e.cz - e.hd, e.cz + e.hd)]; },
  hit: (who, t) => { const e = G.L.el[t.i]; if (e.t === 'draw') req(who, 'draw', t.i); else if (e.on) req(who, 'erase', t.i); }
};

// Puzzles and signals. Host only.
const standing = (p, e, r) => !p.down && near(p, e, r) && Math.abs(p.y - e.top) < 0.55;
const setSig = (s, v) => { if (!!G.sig[s] !== !!v) G.sig[s] = v ? 1 : 0; };
export function hostAdv(dt) {
  const L = G.L;
  for (const e of L.el) {
    if (e.t === 'plate') {
      let hit = false; for (const p of G.p) if ((e.who === undefined || e.who < 0 || e.who === p.id) && standing(p, e, e.r)) hit = true;
      if (hit && !e.dn) sfx('click'); e.dn = hit;
      if (!(e.latch && G.sig[e.sig])) { if (hit && !G.sig[e.sig] && e.latch) fx('star', e.x, e.top + 0.5, e.z); setSig(e.sig, hit); }
    } else if (e.t === 'logic') { if (!G.sig[e.sig] && e.inp.every(s => G.sig[s])) { setSig(e.sig, 1); sfx('solve'); } }
    else if (e.t === 'keys') stepKeys(e);
    else if (e.t === 'dial') stepDial(e, dt);
    else if (e.t === 'arena') stepArena(e, dt);
    else if (e.t === 'foe' && !e.dn && G.p.some(p => !p.down && hyp(p.x - e.x, p.z - e.z) < 17 && Math.abs(p.y - e.top) < 4)) { e.dn = 1; spawnFoe(e.k, e.x, e.top, e.z, { x0: e.x - e.w, x1: e.x + e.w, z0: e.z - e.l, z1: e.z + e.l }); }
    else if (e.t === 'exit' && G.st === 'play' && G.p.every(p => standing(p, e, e.r))) { e.dn = 1; ev('clear'); }
  }
}
function stepKeys(e) {
  if (G.sig[e.sig]) return;
  const p = G.p[e.who]; let k = -1;
  if (standing(p, e, 9) && Math.abs(p.z - e.z) < 0.85 && p.onG) for (let i = 0; i < 4; i++) if (Math.abs(p.x - keyX(e, i)) < 0.8) k = i;
  if (k === e.stepOn) return; e.stepOn = k; if (k < 0) return;
  if (k === e.seq[e.prog]) { e.prog++; ev('key', e.i, k, 1, e.prog); if (e.prog >= e.n) { setSig(e.sig, 1); sfx('solve'); pop('BRAVO!', e.x, e.top + 3, e.z, 'gold'); } }
  else { e.prog = k === e.seq[0] ? 1 : 0; ev('key', e.i, k, e.prog, e.prog); if (!e.prog) pop('OOPS!', p.x, p.y + 2, p.z, 'red'); }
}
H.key = (i, k, ok, prog) => { const e = G.L.el[i]; e.prog = prog; e.lit = { k, ok, t: G.time }; VIEW.sfx(ok ? 'key' + k : 'oops'); };
function stepDial(e, dt) {
  if (G.sig[e.sig]) return; let busy = false;
  for (const w of [0, 1]) {
    if (G.sig[w ? 'm+' : 'h+']) { busy = true; e.tk[w] -= dt; if (e.tk[w] <= 0) { e.tk[w] = 1; e.val[w] = (e.val[w] + 1) % 12; sfx('tick'); } } else e.tk[w] = 0.35;
  }
  e.ok = !busy && e.val[0] === e.tgt[0] && e.val[1] === e.tgt[1] ? e.ok + dt : 0;
  if (e.ok > 0.5) { setSig(e.sig, 1); sfx('bell'); pop('RIGHT ON TIME!', e.x, e.y, e.z, 'gold'); }
}
function stepArena(a, dt) {
  if (a.done) return;
  if (a.wave < 0) { if (G.p.every(p => -p.z > a.d0 && -p.z < a.d1 + 4 || p.down) && G.p.some(p => !p.down)) { a.wave = 0; a.wait = 0.8; ev('banner', 'AMBUSH!'); sfx('tele'); } return; }
  if (a.wait > 0) {
    a.wait -= dt; if (a.wait > 0) return;
    a.waves[a.wave].forEach((k, i, arr) => { const ang = i / arr.length * 6.28 + a.wave; spawnFoe(k, Math.cos(ang) * a.w * 0.34, a.top, -(a.d0 + a.d1) / 2 + Math.sin(ang) * (a.d1 - a.d0) * 0.32, { x0: -a.w / 2, x1: a.w / 2, z0: -a.d1, z1: -a.d0 }, a.i); }); return;
  }
  if (!G.foes.some(f => f.ar === a.i)) { a.wave++; if (a.wave >= a.waves.length) { a.done = true; setSig(a.sig, 1); sfx('solve'); ev('banner', 'ALL CLEAR!'); } else a.wait = 1.1; }
}
H.banner = (t, d) => { G.banner = { t, until: G.time + (d || 1.8) }; };

// ---------- What the other phone needs to know ----------
export function snapAdv() {
  const o = { g: Object.keys(G.sig).filter(k => G.sig[k]), v: [] };
  for (const e of G.L.el) { if (e.t === 'orb') o.v.push([e.i, +e.v.toFixed(2)]); else if (e.t === 'dial') o.v.push([e.i, e.val[0], e.val[1]]); }
  return o;
}
export function applyAdv(o) {
  G.sig = {}; o.g.forEach(k => G.sig[k] = 1);
  for (const a of o.v) { const e = G.L.el[a[0]]; if (!e) continue; if (e.t === 'orb') e.net = a[1]; else e.val = [a[1], a[2]]; }
}
export function hintFor(i) {
  const p = G.p[i], L = G.L; if (!L || !L.hints) return '';
  for (const h of L.hints) if ((h.who < 0 || h.who === i) && -p.z >= h.d0 && -p.z <= h.d1 && !(h.until && (G.sig[h.until] || L.id[h.until] !== undefined && elDone(L.el[L.id[h.until]])))) return h.txt;
  return '';
}
const elDone = e => e.t === 'draw' ? e.on : e.t === 'wall' ? !e.on : false;
