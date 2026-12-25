// Level machinery: signals, moving pieces, ink drawings, pencil walls, puzzles, ambushes.
// The host decides signals; both phones move the pieces themselves so rides feel smooth.
import { G, H, R, HITS, VIEW, ev, req, ctl, isHost, clamp, lerp, approach, hyp, insideTop, hurtMe, sfx, fx, pop, perk, NAMES, NIB, SMUDGE } from './core.js';
import { ADV, arenaLevel, prepare, keyX, toyX, dotAt, near } from './levels.js';
import { kitchen, attic, blank } from './levels2.js';
import { spawnFoe } from './foes.js';
ADV.push(kitchen, attic, blank);

export function loadAdv(i, seed) { G.L = ADV[i](); prepare(G.L, seed); if (G.mut.swarm) swarm(G.L); finish(); }
// Daily twist: every enemy brings a friend
function swarm(L) { for (const e of [...L.el]) if (e.t === 'foe') L.el.push({ ...e, i: L.el.length, x: e.x + 2, z: e.z - 1.5 }); else if (e.t === 'arena') e.waves = e.waves.map(w => [...w, ...w.slice(0, Math.ceil(w.length / 2))]); }
export function loadArena(world, boss, seed) { G.L = arenaLevel(world, boss); prepare(G.L, seed); finish(); }
function finish() {
  const L = G.L; G.sig = {}; G.pads = []; G.shots = []; G.foes = []; G.bul = []; G.puds = []; G.starGot = {}; G.stars = 0; G.pages = {};
  L.touch = (p, dt) => touch(p, dt); G.p.forEach(p => { p.cp = 0; L.respawn(p); p.y = L.cps[0].top; p.onG = true; p.wasG = true; });
  L.arenas = L.el.filter(e => e.t === 'arena'); L.arenas.forEach(a => { a.wave = -1; a.done = false; a.wait = 0; });
}
// 'x': signal x is on. '!x': it is off. '#x': the drawing x is inked in, or the pencil wall x is rubbed out.
export const on = s => !s || (s[0] === '!' ? !G.sig[s.slice(1)] : s[0] === '#' ? elDone(G.L.el[G.L.id[s.slice(1)]]) : !!G.sig[s]);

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
    else if (e.t === 'belt') { e.bv = approach(e.bv, on(e.when) ? e.v1 : e.v0, 24 * dt); e.roll += e.bv * dt; }
    else if (e.t === 'fire') { const lit = e.per ? ((t / e.per + (e.ph || 0)) % 1) < (e.duty || 0.45) : !on(e.off); e.k = approach(e.k, lit ? 1 : 0, (lit ? 2.2 : 6) * dt); }
    else if (e.t === 'steam') e.k = approach(e.k, on(e.when) ? 1 : 0, 3 * dt);
    else if (e.t === 'roll') { const k = (t / e.per + e.ph) % 1; e.pz = -(e.d1 + (e.d0 - e.d1) * k); e.pk = Math.min(1, k * 12, (1 - k) * 12); }
    else if (e.t === 'flip') { const v = !!G.sig.dark === e.dk; if (v !== e.on) { e.on = v; if (Math.abs(G.p[0].z - e.cz) < 30) VIEW.fx('dust', e.cx, e.top, e.cz); } }
    else if (e.t === 'tile') { const [a, b] = G.p, d = Math.abs(a.z - b.z); e.on = !a.down && !b.down && d < (e.on ? 4.4 : 3.4); }
    else if (e.t === 'pup') {
      const q = G.p[e.who], near2 = Math.abs(q.x - e.px) < e.ps + 0.8 && Math.abs(-q.z - e.pd) < e.ps + 0.8 && Math.abs(q.y - e.top) < 1.5 && !q.down;
      if (near2) { e.gx = lerp(e.x0, e.x1, clamp((q.x - e.px) / e.ps / 2 + 0.5, 0, 1)); e.gz = -lerp(e.d0, e.d1, clamp((-q.z - e.pd) / e.ps / 2 + 0.5, 0, 1)); }
      const gx = e.gx ?? e.cx, gz = e.gz ?? e.cz, dx = gx - e.cx, dz = gz - e.cz, d = hyp(dx, dz), st = Math.min(d, 5.4 * dt); e.live = near2;
      e.dx = d > 0.001 ? dx / d * st : 0; e.dz = d > 0.001 ? dz / d * st : 0; e.cx += e.dx; e.cz += e.dz;
    } else if (e.t === 'train') {
      let lim = e.d1 - e.d0; e.stop = ''; for (const [d, s] of e.stops) if (!on(s) && d - e.l / 2 - e.d0 < lim) { lim = Math.max(0, d - e.l / 2 - e.d0); e.stop = s; }
      if (on(e.when)) e.v = approach(e.v, Math.max(e.v, lim), e.spd * dt); if (e.net !== undefined) { e.v += clamp(e.net - e.v, -dt, dt); if (Math.abs(e.net - e.v) > 3) e.v = e.net; }
      const z = -(e.d0 + e.v); e.dx = 0; e.dz = z - e.cz; e.cz = z;
    } else if (e.t === 'chase') {
      if (e.st === 1) e.v = Math.min(e.d1, e.v + e.sp * dt); if (e.net !== undefined) { e.v += clamp(e.net - e.v, -2 * dt, 2 * dt); if (Math.abs(e.net - e.v) > 4) e.v = e.net; }
      L.wipe = e.v; for (const q of L.el) if (q.t === 'box' && q.pg) q.on = -(q.cz - q.hd) > e.v;
    } else if (e.t === 'pend') { const a = Math.sin((t / e.per) * Math.PI * 2 + e.ph) * 1.0; e.px = e.x + Math.sin(a) * e.amp * 1.25; e.py = e.top + 5.4 - Math.cos(a) * 4.5; e.ang = a; }
  }
}
// Things my own player bumps into. Runs on the phone that owns the player.
function touch(p, dt) {
  const L = G.L;
  for (const e of L.el) {
    if (e.t === 'bounce') { if (p.vy <= 0 && on(e.when) && near(p, e, e.r) && Math.abs(p.y - e.top) < 0.35) { p.vy = e.v; p.onG = false; p.coy = 0; p.padOk = true; VIEW.sfx('boing'); VIEW.fx('dust', p.x, p.y, p.z); e.sq = 1; } }
    else if (e.t === 'launch') { const s = on(e.sig); if (s && !(e.was && e.was[p.id]) && near(p, e, e.r) && Math.abs(p.y - e.top) < 0.5) { p.vx = e.v[0]; p.vy = e.v[1]; p.vz = e.v[2]; p.fly = true; p.onG = false; p.wasG = false; p.gid = -1; p.coy = 0; p.dashT = 0; p.face = Math.atan2(p.vx, p.vz); VIEW.sfx('launch'); VIEW.pop('WHEEE!', p.x, p.y + 2, p.z, 'gold'); } (e.was = e.was || {})[p.id] = s; }
    else if (e.t === 'star') { const m = perk(p.id, 'magnet'); if (!G.starGot[e.i] && Math.abs(p.y + 0.8 - e.y) < 1.3 + m && near(p, e, 1.1 + m * 1.7)) { G.starGot[e.i] = 1; VIEW.sfx('coin'); VIEW.fx('star', e.x, e.y, e.z); req(p.id, 'star', e.i); } }
    else if (e.t === 'page') { if (!G.pages[e.n] && Math.abs(p.y + 0.8 - e.y) < 1.5 && near(p, e, 1.2)) { G.pages[e.n] = 1; req(p.id, 'page', e.n); } }
    else if (p.down) continue;
    else if (e.t === 'fire') { if (e.k > 0.6 && p.y < e.top + 2.1 && p.y > e.top - 0.5 && Math.abs(p.x - e.x) < e.hw && Math.abs(p.z - e.z) < e.hd) hurtMe(p, 0, p.z > e.z ? 1 : -1); }
    else if (e.t === 'steam') { if (e.k > 0.5 && near(p, e, e.r) && p.y > e.top - 0.5 && p.y < e.top + e.h) { p.vy = Math.min(9, p.vy + 75 * dt); p.lift = G.time; p.onG = false; p.padOk = true; p.fly = false; p.coy = 0; } }
    else if (e.t === 'roll') { if (e.pk > 0.8 && Math.abs(p.z - e.pz) < 0.8 && Math.abs(p.x - e.x) < e.w / 2 && p.y < e.top + 0.95 && p.y > e.top - 1) hurtMe(p, 0, 0.9); }
    else if (e.t === 'bump') { const d = hyp(p.x - e.x, p.z - e.z) || 1; if (d < e.r + 0.45 && p.y < e.top + 1.7 && p.y > e.top - 1) { if (hurtMe(p, (p.x - e.x) / d * 0.8, (p.z - e.z) / d * 0.8)) VIEW.sfx('boing'); e.hitT = G.time; } }
    else if (e.t === 'chase') { if (e.st === 1 && -p.z < e.v - 0.4) { VIEW.fx('rub', p.x, p.y + 1, p.z); p.inv = 0; hurtMe(p, 0, 0); ahead(p, e); } }
    else if (e.t === 'pend') { if (!p.down && hyp(p.x - e.px, p.z - e.z) < 1.25 && Math.abs(p.y + 0.75 - e.py) < 1.5) hurtMe(p, Math.sign(p.x - e.px) * 0.3, 0.9); }
  }
  for (let i = p.cp + 1; i < L.cps.length; i++) { const c = L.cps[i]; if (p.onG && -p.z >= c.d - 1 && p.y > c.top - 0.6) { p.cp = i; if (!L.arena) VIEW.sfx('cp'); } }
}
// caught by the rubbing out: start again at the next safe spot in front of it
function ahead(p, e) { const L = G.L; let k = L.cps.findIndex(c => c.d > e.v + 5); if (k < 0) k = L.cps.length - 1; p.cp = Math.max(p.cp, k); L.respawn(p); }
R.page = (who, n) => ev('gpage', n, who);
H.gpage = (n, who) => { G.pages[n] = 1; const e = G.L && G.L.el.find(q => q.t === 'page' && q.n === n); if (!e) return; VIEW.sfx('solve'); VIEW.fx('star', e.x, e.y, e.z); VIEW.pop('A LOST PAGE!', e.x, e.y + 1, e.z, 'gold'); VIEW.page(n); };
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
    if (e.hid && !(G.boss && (e.hid === 'flood' ? G.boss.fl && G.boss.fl.st : G.boss.sp && G.boss.sp.k === e.hid))) continue;
    const mine = e.t === 'draw' ? p.id === NIB && e.rem < (e.time ? e.time * 0.55 : 0.1) : e.t === 'wall' ? p.id === SMUDGE && e.on : false;
    if (!mine) continue;
    const dx = p.x - clamp(p.x, e.cx - e.hw, e.cx + e.hw), dz = p.z - clamp(p.z, e.cz - e.hd, e.cz + e.hd), d = hyp(dx, dz);
    if (d > RANGE || !e.any && e.cz - e.hd > p.z + 3) continue; // `any` ones can be behind you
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
      if (hit && !e.dn) sfx('click'); if (e.tog) { if (hit && !e.dn) setSig(e.sig, !G.sig[e.sig]); e.dn = hit; continue; } e.dn = hit;
      if (!(e.latch && G.sig[e.sig])) { if (hit && !G.sig[e.sig] && e.latch) fx('star', e.x, e.top + 0.5, e.z); setSig(e.sig, hit); }
    } else if (e.t === 'logic') { if (!G.sig[e.sig] && e.inp.every(s => G.sig[s])) { setSig(e.sig, 1); sfx('solve'); } }
    else if (e.t === 'hold') { const all = e.inp.every(on), n = Math.floor(e.k || 0); e.k = all ? (e.k || 0) + dt * 3 / e.T : 0; if (all && e.k < 3 && (Math.floor(e.k) !== n || e.k === dt * 3 / e.T)) sfx('tick'); if (all && e.k >= 3 && !G.sig[e.sig]) sfx('bell'); setSig(e.sig, all && e.k >= 3); }
    else if (e.t === 'both') { if (!G.sig[e.sig]) { e.k = G.p.every(p => !p.down && p.onG && Math.abs(p.x - e.x) < e.w / 2 && Math.abs(p.z - e.z) < e.l / 2 && Math.abs(p.y - e.top) < 0.6) ? (e.k || 0) + dt : 0; if (e.k > 0.4) { setSig(e.sig, 1); sfx('bell'); } } }
    else if (e.t === 'bins') stepBins(e); else if (e.t === 'shelf') stepShelf(e); else if (e.t === 'dots') stepDots(e, dt);
    else if (e.t === 'train') { while (e.fi < e.foes.length && e.v >= e.foes[e.fi][0]) { const [, k, dx, dz] = e.foes[e.fi++]; spawnFoe(k, e.cx + dx, e.top, e.cz + dz, { on: e.i, x0: -e.w / 2, x1: e.w / 2, z0: -e.l / 2, z1: e.l / 2 }); } }
    else if (e.t === 'chase') stepChase(e);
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
// ---- the soup pot
const standOn = (e, n, w, X) => { const p = G.p[e.who]; if (standing(p, e, 9) && Math.abs(p.z - e.z) < 0.85 && p.onG) for (let i = 0; i < n; i++) if (Math.abs(p.x - X(e, i)) < w) return i; return -1; };
function stepBins(e) {
  const s = G.L.el[G.L.id[e.of]]; if (G.sig[s.sig]) return; const k = standOn(e, 4, 0.8, keyX); if (k === e.stepOn) return; e.stepOn = k; if (k < 0) return;
  const n = s.seq[s.prog], ok = n[0] === e.who && n[1] === k, prog = ok ? s.prog + 1 : 0; ev('toss', s.i, e.i, k, ok ? 1 : 0, prog);
  if (prog >= s.n) { setSig(s.sig, 1); sfx('solve'); pop('DELICIOUS!', s.x, s.y + 3, s.z, 'gold'); } else if (!ok) pop('YUCK! START OVER!', s.x, s.y + 3, s.z, 'red');
}
H.toss = (si, bi, k, ok, prog) => { const s = G.L.el[si]; s.prog = prog; (s.fly = s.fly || []).push({ k, from: bi, t: G.time, ok }); VIEW.sfx(ok ? 'key' + k : 'oops'); };
// ---- find the wanted toy
function stepShelf(e) {
  if (G.sig[e.sig]) return; const k = standOn(e, e.n, 0.62, toyX); if (k === e.stepOn) return; e.stepOn = k; if (k < 0) return;
  const ok = k === e.want[e.rd]; ev('toy', e.i, k, ok ? 1 : 0, e.rd + (ok ? 1 : 0)); if (ok) { const done = e.rd >= e.rounds; if (done) { setSig(e.sig, 1); sfx('solve'); } pop(done ? 'FOUND THEM ALL!' : "THAT'S THE ONE!", toyX(e, k), e.top + 3, e.z, 'gold'); } else pop('NOT ME!', toyX(e, k), e.top + 3, e.z, 'red');
}
H.toy = (i, k, ok, rd) => { const e = G.L.el[i]; e.rd = rd; e.lit = { k, ok, t: G.time }; VIEW.sfx(ok ? 'solve' : 'oops'); };
// ---- join the dots
function stepDots(e, dt) {
  if (G.sig[e.sig]) return; const p = G.p[e.who]; let k = -1; if (!p.down && p.onG && Math.abs(p.y - e.top) < 0.5) for (const c of e.seq) { const [x, z] = dotAt(e, c); if (hyp(p.x - x, p.z - z) < 0.75) k = c; }
  if (k !== e.stepOn) { e.stepOn = k; e.dw = 0; e.fired = false; } if (k < 0 || e.fired || e.seq.indexOf(k) < e.prog) return;
  e.dw += hyp(p.vx, p.vz) < 3 ? dt : 0; if (e.dw < 0.18) return; e.fired = true;
  const ok = e.seq[e.prog] === k, prog = ok ? e.prog + 1 : 0; ev('dot', e.i, k, ok ? 1 : 0, prog); if (prog >= e.n) { setSig(e.sig, 1); sfx('solve'); pop('A PICTURE!', e.x, e.top + 3, e.z, 'gold'); } else if (!ok) pop('SMUDGED!', p.x, p.y + 2, p.z, 'red');
}
H.dot = (i, k, ok, prog) => { const e = G.L.el[i]; e.prog = prog; e.lit = { k, ok, t: G.time }; VIEW.sfx(ok ? 'key' + (prog + 3) % 4 : 'oops'); };
// ---- the page gets rubbed out behind you
function stepChase(e) {
  if (e.st === 0) { if (G.p.every(p => p.down || -p.z > e.d0) && G.p.some(p => !p.down)) { e.st = 1; ev('chase', e.i, 1, e.v); ev('banner', 'THE PAGE IS BEING RUBBED OUT! RUN!', 2.6); sfx('tele'); } }
  else if (e.st === 1) {
    if (e.v >= e.d1 - 0.01 || G.p.every(p => -p.z > e.d1 + 2 && p.onG)) { e.st = 2; ev('chase', e.i, 2, e.v); setSig(e.sig, 1); sfx('solve'); }
    else if (G.p.every(p => p.down)) { e.v = Math.max(e.d0 - 9, e.v - 26); ev('chase', e.i, 1, e.v); }
  }
}
H.chase = (i, st, v) => { const e = G.L.el[i]; e.st = st; e.v = v; e.net = undefined; };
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
  for (const e of G.L.el) { if (e.t === 'orb' || e.t === 'train' || e.t === 'chase' && e.st === 1) o.v.push([e.i, +e.v.toFixed(2)]); else if (e.t === 'dial') o.v.push([e.i, e.val[0], e.val[1]]); }
  return o;
}
export function applyAdv(o) {
  G.sig = {}; o.g.forEach(k => G.sig[k] = 1);
  for (const a of o.v) { const e = G.L.el[a[0]]; if (!e) continue; if (e.t !== 'dial') e.net = a[1]; else e.val = [a[1], a[2]]; }
}
export function hintFor(i) {
  const p = G.p[i], L = G.L; if (!L || !L.hints) return '';
  for (const h of L.hints) if ((h.who < 0 || h.who === i) && -p.z >= h.d0 && -p.z <= h.d1 && !(h.until && (G.sig[h.until] || L.id[h.until] !== undefined && elDone(L.el[L.id[h.until]])))) return h.txt;
  return '';
}
const elDone = e => e.t === 'draw' ? e.on : e.t === 'wall' ? !e.on : false;
