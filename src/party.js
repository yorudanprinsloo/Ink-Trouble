// Party games: Nib against Smudge. The host keeps score, each phone moves its own player, and
// both work out moving things (the clock hand, the crumbling floor) from the shared clock.
import { G, H, R, NETX, SKILL, VIEW, ev, req, ctl, clamp, hyp, sfx, rng, NIB, SMUDGE } from './core.js';
import { builder, prepare } from './levels.js';
import { lobAt } from './bullets.js';

// w: which world it is played in. to: points to win. T: seconds on the clock.
export const GAMES = [
  { k: 'turf', name: 'INK VS RUB', sub: 'Colour in more of the floor than the other one.', w: 0, T: 45 }, { k: 'stars', name: 'STAR SCRAMBLE', sub: 'Grab the most stars. Bump the other one to shake some loose!', w: 1, T: 45 },
  { k: 'potato', name: 'HOT INKWELL', sub: 'Pass it on by touching. Do not be holding it when it blows!', w: 3, to: 3 }, { k: 'crumble', name: 'CRUMBLE', sub: 'The floor falls away behind you. Last one standing wins.', w: 5, to: 3 },
  { k: 'hockey', name: 'INK HOCKEY', sub: 'Dash into the blot to shoot. First to five goals.', w: 2, to: 5, T: 120 }, { k: 'hand', name: 'JUMP THE HAND', sub: 'Jump over the clock hand. It only gets faster!', w: 2, to: 3 }, { k: 'sumo', name: 'BUMP OFF', sub: 'Dash into the other one and knock them off the drum.', w: 1, to: 3 }];
export const CW = 12, CH = 8, CS = 2, RINK = [11.6, 7.6], GOAL = 2.7, DRUM = 7.4;
const START = { crumble: 6.4, sumo: 4 };
export function partyLevel(g) {
  const q = GAMES[g], b = builder(q.w), L = b.L; L.arena = L.party = true;
  if (q.k === 'crumble') for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) b.add({ t: 'pad', x: (i - 4) * 2.6, z: (j - 2.5) * 2.6, w: 2.5, l: 2.5, top: 0, h: 0.6, tl: j * 9 + i }); else if (q.k === 'sumo') b.add({ t: 'pad', x: 0, z: 0, r: DRUM, top: 0, h: 3, cyl: true, drum: 1 }); else b.box(0, -8, 24, 16, 0, { st: ['desk', 'stage', 'stone', 'tile', 'plank', 'sheet'][q.w], h: 2 });
  b.cp(0, 0, -(START[q.k] || 6), START[q.k] || 6); if (!START[q.k]) L.bound = { x: RINK[0], z0: -RINK[1], z1: RINK[1] }; L.onFall = p => { p.y = -7; p.vy = 0; p.out = true; if (p.own !== false) req(p.id, 'pout', r2(G.time)); }; return L;
}
export function loadParty(g, cup, seed) {
  const L = G.L = partyLevel(g), q = GAMES[g]; prepare(L, seed); if (q.k === 'crumble' || q.k === 'sumo') L.clampP = () => { }; const clear = { sig: {}, pads: [], shots: [], foes: [], bul: [], puds: [], starGot: {}, stars: 0, pages: {} }; Object.assign(G, clear); L.arenas = []; L.touch = touch;
  G.party = { g, k: q.k, sc: [0, 0], st: 'set', t: 0, T: q.T || 0, rd: 0, seed, cup, it: [], cell: q.k === 'turf' ? new Array(CW * CH).fill(-1) : null, who: -1, pk: null, win: null }; place();
}
function place() { // both back to their corners
  const P = G.party, L = G.L; for (const p of G.p) { p.cp = 0; L.respawn(p); Object.assign(p, { y: 0, z: 0, onG: true, wasG: true, out: false, outT: 0, dr: 0, hk: 0, hitS: 0, bt: 0, bg: null, jw: 0, ow: 0, stun: 0, dashT: 0, cd: 0, boost: 1, inv: 0, down: false, face: p.id ? -Math.PI / 2 : Math.PI / 2 }); delete p.tx; }
  P.t0 = undefined; P.ow = 0; P.pk = P.k === 'hockey' ? { x: 0, z: 0, vx: 0, vz: 0 } : null; P.it = []; P.pot = null; P.who = -1; P.n = 0; G.bul = []; for (const e of L.el) if (e.t === 'pad') { e.on = true; delete e.cr; if (e.drum) e.hw = e.hd = DRUM; }
}
const other = i => 1 - i;

// ---------- Both phones ----------
export const handAt = (P, i) => { const t = Math.max(0, G.time - (P.t0 ?? G.time)), s = P.seed % 2 ? 1 : -1; return i ? Math.PI + -s * (0.9 * t + 0.012 * t * t) : s * (1.25 * t + 0.045 * t * t); };
const handW = (P, i) => { const t = Math.max(0, G.time - (P.t0 ?? G.time)), s = P.seed % 2 ? 1 : -1; return i ? -s * (0.9 + 0.024 * t) : s * (1.25 + 0.09 * t); }; // how fast it turns
export const handsOn = P => P.st !== 'go' ? 0 : G.time - (P.t0 ?? G.time) > 13 ? 2 : 1;
export function stepParty(dt) {
  const P = G.party, L = G.L; P.t += dt; if (P.st === 'go' && P.T > 0) P.T = Math.max(0, P.T - dt);
  if (P.k === 'crumble') for (const e of L.el) if (e.cr !== undefined && e.on && G.time > e.cr + 0.8) { e.on = false; VIEW.fx('dust', e.x, 0, e.z); }
  if (P.k === 'sumo') { const e = L.el[0], t = P.st === 'go' ? G.time - P.t0 : 0; e.hw = e.hd = DRUM - clamp((t - 10) * 0.16, 0, 3.4); }
  for (const s of P.it) s.t += dt;
  if (P.pk && NETX.role === 'client') { const k = P.pk; k.x += k.vx * dt; k.z += k.vz * dt; if (k.nx !== undefined) { k.x += (k.nx - k.x) * Math.min(1, dt * 10); k.z += (k.nz - k.z) * Math.min(1, dt * 10); } }
  for (const p of G.p) { p.ox = p.x; p.oz = p.z; p.boost = P.k === 'potato' && P.who === p.id ? 1.14 : 1; if (p.dashT <= 0) p.hitS = 0; }
}
function touch(p) { // my own player: bumping the other one, and being knocked out
  const P = G.party, q = G.p[other(p.id)]; if (P.st !== 'go' || p.out) return; const d = hyp(q.x - p.x, q.z - p.z);
  if (p.dashT > 0 && !p.hitS && !q.out && d < 1.5 && Math.abs(q.y - p.y) < 1.5) { p.hitS = 1; const l = d || 1; req(p.id, 'shove', r2((q.x - p.x) / l * 0.6 + Math.sin(p.face) * 0.4), r2((q.z - p.z) / l * 0.6 + Math.cos(p.face) * 0.4)); }
  else if (!q.out && Math.abs(q.y - p.y) < 1.2) { const dx = q.ox - p.x, dz = q.oz - p.z, e = hyp(dx, dz); if (e < 0.85 && e > 0.01) { p.x -= dx / e * (0.85 - e) * 0.5; p.z -= dz / e * (0.85 - e) * 0.5; } } // can't stand inside each other
  if (P.k === 'hand' && p.inv <= 0) for (let i = 0; i < handsOn(P); i++) { const a = handAt(P, i), c = Math.sin(a), s = Math.cos(a), al = p.x * c + p.z * s; if (al > 0.8 && al < 15 && Math.abs(p.x * s - p.z * c) < 0.55 && p.y < 0.55) { p.out = true; p.vy = 9; p.vx = -s * 9; p.vz = c * 9; p.stun = 1; req(p.id, 'pout', r2(G.time)); return; } }
}
const r2 = v => Math.round(v * 100) / 100;
SKILL.party = p => { p.dashT = 0.19; p.cd = 0.85; p.hitS = 0; VIEW.sfx('dash'); }; // everybody gets the same dash here
SKILL.hurt = who => { if (G.party.k === 'stars') drop(who, 2); };
R.shove = (who, x, z) => { const P = G.party; if (!P || P.st !== 'go') return; const v = other(who), k = P.k === 'sumo' ? 17 : 11, clash = G.p[v].dashT > 0; ev('shoved', v, x, z, clash ? k * 0.8 : k); if (clash) ev('shoved', who, -x, -z, k * 0.8); else if (P.k === 'stars') drop(v, 3); if (P.k === 'potato' && P.who === who && P.cd <= 0) { P.cd = 0.9; ev('ppass', v); } };
H.shoved = (v, x, z, k) => { const p = G.p[v]; if (ctl(v)) { p.vx = x * k; p.vz = z * k; p.vy = 5; p.onG = false; p.stun = 0.42; p.dashT = 0; } VIEW.sfx('boing'); VIEW.buzz(v, 60); VIEW.shake(0.2); VIEW.pop('BONK!', p.x, 2.4, p.z, 'gold'); VIEW.fx('hit', p.x, 0.9, p.z); };

// ---------- Host: rounds and points ----------
const say = (t, d) => ev('banner', t, d);
export function hostParty(dt) {
  const P = G.party, q = GAMES[P.g];
  if (P.st === 'set') { if (P.t > 1.5) { ev('pgo'); say('GO!', 0.9); sfx('bell'); } return; }
  if (P.st === 'pt') { if (P.t > 1.9) { const m = Math.max(...P.sc); if (q.to && m >= q.to) ev('pover', P.sc[0] > P.sc[1] ? 0 : 1); else { ev('pset'); say(m === q.to - 1 ? 'MATCH POINT!' : 'ROUND ' + (P.rd + 1), 1.3); } } return; }
  if (P.st !== 'go') return; PLAY[P.k](P, dt);
  if (q.T && P.T <= 0) { if (P.sc[0] === P.sc[1] && !P.extra) { P.extra = 1; ev('ptime', 12); say('A TIE! TWELVE MORE SECONDS!', 1.8); } else ev('pover', P.sc[0] === P.sc[1] ? -1 : P.sc[0] > P.sc[1] ? 0 : 1); }
  else if (q.T && P.T < 5.05 && Math.floor(P.T) !== Math.floor(P.T + dt)) sfx('tick');
}
H.pgo = () => { const P = G.party; if (P) { P.st = 'go'; P.t = 0; P.t0 = G.time; } };
H.pset = () => { const P = G.party; if (P) { P.st = 'set'; P.t = 0; P.rd++; place(); } };
H.ptime = t => { if (G.party) G.party.T = t; };
H.ppt = (who, txt) => { const P = G.party; if (!P) return; if (who >= 0) P.sc[who]++; P.st = 'pt'; P.t = 0; VIEW.sfx(who >= 0 ? 'solve' : 'oops'); H.banner(txt || (who < 0 ? 'NOBODY!' : (who ? 'SMUDGE' : 'NIB') + ' GETS IT!'), 1.6); if (who >= 0) VIEW.fx('star', G.p[who].x, 2, G.p[who].z); };
H.pover = who => { const P = G.party; if (!P) return; P.st = 'over'; P.win = who; if (P.cup && who >= 0) P.cup = { ...P.cup, wins: P.cup.wins.map((w, i) => w + (i === who ? 1 : 0)) }; H.clear(); };
const point = who => { if (G.party.st === 'go') ev('ppt', who); };
R.pout = (who, t) => { const P = G.party; if (!P || P.st !== 'go') return; const p = G.p[who]; p.out = true; p.outT = t; if (P.T > 0) ev('pback', who); };
function last(P, dt) { const [a, b] = G.p; if (!a.out && !b.out) { P.ow = 0; return; } P.ow = (P.ow || 0) + dt; if (P.ow > 0.3) point(!a.out ? 0 : !b.out ? 1 : Math.abs(a.outT - b.outT) < 0.05 ? -1 : a.outT > b.outT ? 0 : 1); }
H.pback = who => { if (ctl(who)) G.L.respawn(G.p[who]); G.p[who].out = false; };

const spot = (rnd = Math.random) => [r2((rnd() - 0.5) * 21), r2((rnd() - 0.5) * 13)];
const PLAY = {
  turf(P, dt) {
    for (const p of G.p) if (p.onG && !p.out) { const i = clamp(Math.floor(p.x / CS + CW / 2), 0, CW - 1), j = clamp(Math.floor(p.z / CS + CH / 2), 0, CH - 1); for (const [a, b] of p.dashT > 0 ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]]) if (i + a >= 0 && i + a < CW && j + b >= 0 && j + b < CH && P.cell[(j + b) * CW + i + a] !== p.id) ev('ptile', (j + b) * CW + i + a, p.id); }
    P.n -= dt; if (P.n <= 0 && !P.pot) { P.n = 6; ev('ppot', ...spot()); } if (P.pot) { const p = G.p.find(q => hyp(q.x - P.pot[0], q.z - P.pot[1]) < 1.3 && q.y < 1.6); if (p) { ev('psplat', p.id, ...P.pot); P.n = 5 + Math.random() * 3; } }
  },
  stars(P, dt) {
    P.n -= dt; if (P.n <= 0) { P.n = 0.62; const big = Math.random() < 0.13; ev('pstar', G.nid++, ...spot(), big ? 3 : 1); } P.b = (P.b ?? 4) - dt; if (P.b <= 0) { P.b = 2.6; const p = G.p[Math.random() < 0.5 ? 0 : 1]; lobAt(p.x, 11, p.z, clamp(p.x + p.vx * 0.4, -11, 11), 0, clamp(p.z + p.vz * 0.4, -7, 7), 1.25, { k: 'blot', r: 0.7, H: 0.1, drop: 1 }); }
    for (const s of [...P.it]) if (s.t > 0.85) { const p = G.p.filter(q => q.stun <= 0.1 && hyp(q.x - s.x, q.z - s.z) < 1.15 && q.y < 1.7).sort((a, b) => hyp(a.x - s.x, a.z - s.z) - hyp(b.x - s.x, b.z - s.z))[0]; if (p) ev('pgot', s.id, p.id); else if (s.t > 8) ev('pgot', s.id, -1); }
  },
  potato(P, dt) {
    if (P.who < 0) { P.fuse = 9 + Math.random() * 7; P.F = P.fuse; P.cd = 0.8; ev('ppass', P.rd ? P.last : Math.random() < 0.5 ? 0 : 1); return; }
    P.fuse -= dt; P.cd -= dt; P.tk = (P.tk || 0) - dt; if (P.tk <= 0) { P.tk = clamp(P.fuse / 11, 0.12, 0.9); ev('ptick', P.fuse < 3 ? 1 : 0); }
    const [a, b] = G.p; if (P.cd <= 0 && hyp(a.x - b.x, a.z - b.z) < 1.25 && Math.abs(a.y - b.y) < 1.5) { P.cd = 0.9; ev('ppass', other(P.who)); } if (P.fuse <= 0) { const w = P.who; P.last = w; ev('pboom', w); point(other(w)); }
  },
  crumble(P, dt) {
    last(P, dt); if (P.st !== 'go') return;
    for (const p of G.p) if (p.onG && !p.out) { const e = G.L.el[p.gid]; if (e && e.t === 'pad' && e.cr === undefined) ev('pcrack', e.i, r2(G.time)); }
    P.n += dt; if (P.n > 14) { P.n = 13.4; const l = G.L.el.filter(e => e.t === 'pad' && e.cr === undefined); if (l.length) ev('pcrack', l[Math.floor(Math.random() * l.length)].i, r2(G.time + 0.4)); }
  },
  hand: last, sumo: last,
  hockey(P, dt) {
    const k = P.pk; k.x += k.vx * dt; k.z += k.vz * dt; const f = Math.exp(-dt * 0.55); k.vx *= f; k.vz *= f;
    if (Math.abs(k.z) > RINK[1] - 0.6) { k.z = Math.sign(k.z) * (RINK[1] - 0.6); k.vz *= -0.88; sfx('tink'); } const gate = Math.abs(k.z) < GOAL - 0.3; if (!gate && Math.abs(k.x) > RINK[0] - 0.6) { k.x = Math.sign(k.x) * (RINK[0] - 0.6); k.vx *= -0.88; sfx('tink'); }
    if (Math.abs(k.x) > RINK[0] + 0.5) { point(k.x > 0 ? NIB : SMUDGE); return; }
    for (const p of Math.random() < 0.5 ? G.p : [G.p[1], G.p[0]]) { const dx = k.x - p.x, dz = k.z - p.z, d = hyp(dx, dz) || 0.01; if (d < 1.35 && p.y < 1) { const nx = dx / d, nz = dz / d, pow = p.dashT > 0 ? 17 : 4.5, along = Math.max(0, k.vx * nx + k.vz * nz); k.x = p.x + nx * 1.36; k.z = p.z + nz * 1.36; const v = Math.max(along, pow + Math.max(0, p.vx * nx + p.vz * nz) * (p.dashT > 0 ? 0.2 : 1.05)); k.vx = nx * v + k.vx * 0.15; k.vz = nz * v + k.vz * 0.15; if (!(p.hk > G.time)) { p.hk = G.time + 0.15; sfx(p.dashT > 0 ? 'hit' : 'crumb'); } } }
    const s = hyp(k.vx, k.vz); if (s > 25) { k.vx *= 25 / s; k.vz *= 25 / s; }
  }
};
const count = P => { P.sc = [0, 1].map(w => P.cell.filter(c => c === w).length); };
H.ptile = (i, w) => { const P = G.party; if (P && P.cell) { P.cell[i] = w; count(P); P.dirty = 1; } };
H.ppot = (x, z) => { if (G.party) G.party.pot = [x, z]; };
H.psplat = (w, x, z) => { const P = G.party; if (!P || !P.cell) return; P.pot = null; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (hyp((i - CW / 2 + 0.5) * CS - x, (j - CH / 2 + 0.5) * CS - z) < 3.7) P.cell[j * CW + i] = w; count(P); P.dirty = 1; VIEW.sfx(w ? 'plate' : 'splat'); VIEW.fx(w ? 'rub' : 'splat', x, 0.6, z); VIEW.pop('SPLAT!', x, 2, z, 'gold'); };
H.pstar = (id, x, z, v) => { if (G.party) G.party.it.push({ id, x, z, v, t: 0 }); };
H.pgot = (id, w) => { const P = G.party; if (!P) return; const s = P.it.find(q => q.id === id); P.it = P.it.filter(q => q.id !== id); if (s && w >= 0) { P.sc[w] += s.v; VIEW.sfx('coin'); VIEW.fx('star', s.x, 1, s.z); if (s.v > 1) VIEW.pop('+' + s.v, s.x, 2.4, s.z, 'gold'); } };
function drop(v, n) { const P = G.party, p = G.p[v], m = Math.min(n, P.sc[v]); if (!m || p.dr > G.time) return; p.dr = G.time + 1; ev('pdrop', v, m); for (let i = 0; i < m; i++) { const a = Math.random() * 6.28; ev('pstar', G.nid++, r2(clamp(p.x + Math.sin(a) * 3.4, -11, 11)), r2(clamp(p.z + Math.cos(a) * 3.4, -7, 7)), 1); } }
H.pdrop = (v, n) => { const P = G.party; if (P) { P.sc[v] = Math.max(0, P.sc[v] - n); VIEW.sfx('oops'); } };
H.ppass = w => { const P = G.party; if (!P) return; P.who = w; VIEW.sfx('click'); VIEW.pop((w ? 'SMUDGE' : 'NIB') + ' HAS IT!', G.p[w].x, 3.6, G.p[w].z, 'red'); }; H.ptick = hot => { const P = G.party; if (P) { P.puls = 1; P.hot = hot; VIEW.sfx('tick'); } };
H.pboom = w => { const p = G.p[w], P = G.party; if (P) P.who = -1; VIEW.sfx('ko'); VIEW.shake(0.9); VIEW.fx('boom', p.x, 1, p.z); if (ctl(w)) { p.vy = 12; p.stun = 1.2; p.onG = false; } };
H.pcrack = (i, t) => { const e = G.L && G.L.el[i]; if (e && e.cr === undefined) { e.cr = t; VIEW.sfx('crumb'); } };
// ---------- The other phone ----------
export const snapParty = () => { const P = G.party, k = P.pk; return [P.st, r2(P.T), k ? [r2(k.x), r2(k.z), r2(k.vx), r2(k.vz)] : 0]; };
export function applyParty(a) { const P = G.party; if (!P) return; if (Math.abs(P.T - a[1]) > 0.4) P.T = a[1]; if (a[2] && P.pk) { const k = P.pk; [k.nx, k.nz, k.vx, k.vz] = a[2]; } }
export const saveParty = () => { const P = G.party; return { st: P.st, t: P.t, T: P.T, sc: P.sc, rd: P.rd, cell: P.cell, who: P.who, el: G.time - (P.t0 ?? G.time), pot: P.pot, it: P.it, cr: G.L.el.filter(e => e.cr !== undefined).map(e => [e.i, e.cr]), extra: P.extra }; };
export function resumeParty(o) { const P = G.party; Object.assign(P, { st: o.st, t: o.t, T: o.T, sc: o.sc, rd: o.rd, cell: o.cell, who: o.who, pot: o.pot, it: o.it || [], extra: o.extra, dirty: 1, t0: G.time - o.el }); o.cr.forEach(([i, t]) => { G.L.el[i].cr = t; }); }

// ---------- The computer as an opponent ----------
export function botParty(p, dt) {
  const P = G.party, q = G.p[other(p.id)], inp = { x: 0, z: 0, j: true }, s = [0.62, 0.8, 1][G.diff], go = (x, z, k = 1) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || 1, m = Math.min(1, d / 0.7) * k; inp.x = dx / d * m; inp.z = dz / d * m; return d; };
  if (P.st !== 'go' || p.out) return inp; p.bt = (p.bt || 0) - dt; const d = hyp(q.x - p.x, q.z - p.z), near = d < 2.6 && Math.abs(q.y - p.y) < 1.4, dash = r => { if (near && Math.random() < dt * r * s && Math.sin(p.face) * (q.x - p.x) + Math.cos(p.face) * (q.z - p.z) > d * 0.8) inp.sk = true; };
  if (P.k === 'turf') {
    if (p.bt <= 0 || !p.bg || hyp(p.bg[0] - p.x, p.bg[1] - p.z) < 0.5) { p.bt = 1.4; let best = -1e9; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (i - CW / 2 + 0.5) * CS, z = (j - CH / 2 + 0.5) * CS, c = P.cell[j * CW + i]; if (c === p.id) continue; const v = (c < 0 ? 1.6 : 2.4) - hyp(x - p.x, z - p.z) * 0.55 + Math.random() * 1.5; if (v > best) { best = v; p.bg = [x, z]; } } if (P.pot && hyp(P.pot[0] - p.x, P.pot[1] - p.z) < 5 + 8 * s) p.bg = P.pot; }
    go(...p.bg, 0.72 + 0.28 * s); if (Math.random() < dt * 0.5 * s) inp.sk = true;
  } else if (P.k === 'stars') {
    let best = null, bv = -1e9; for (const t of P.it) { const e = hyp(t.x - p.x, t.z - p.z), v = t.v * 3 - e - (hyp(t.x - q.x, t.z - q.z) < e - 1 ? 3 : 0); if (v > bv) { bv = v; best = t; } } if (best) go(best.x, best.z, 0.7 + 0.3 * s); else go(0, 0, 0.5); for (const b of G.bul) if (b.lob) { const e = hyp(b.tx - p.x, b.tz - p.z); if (e < 2 && Math.random() < s) { inp.x = (p.x - b.tx) / (e || 1); inp.z = (p.z - b.tz) / (e || 1) || 1; } } if (P.sc[other(p.id)] > 2) dash(2.4);
  } else if (P.k === 'potato') {
    if (P.who === p.id) { go(q.x + q.vx * 0.25, q.z + q.vz * 0.25, 0.8 + 0.2 * s); dash(5); } else if (P.who >= 0) { let bx = 0, bz = 0, b = -1e9; for (let a = 0; a < 6.28; a += 0.52) { const x = clamp(p.x + Math.sin(a) * 3.5, -11, 11), z = clamp(p.z + Math.cos(a) * 3.5, -7, 7), v = hyp(x - q.x, z - q.z) - hyp(x, z * 1.3) * 0.22; if (v > b) { b = v; bx = x; bz = z; } } go(bx, bz, 0.78 + 0.22 * s); if (d < 2 && Math.random() < dt * 2 * s) inp.jp = true; }
  } else if (P.k === 'crumble') {
    const T = G.L.el.filter(e => e.t === 'pad' && e.on && (e.cr === undefined || e.i === p.gid)), free = T.filter(e => e.cr === undefined), nb = e => free.filter(o => o !== e && hyp(o.x - e.x, o.z - e.z) < 3).length; if (p.onG || !p.bg) { let best = null, bv = -1e9; for (const e of free) { const l = hyp(e.x - p.x, e.z - p.z); if (l > 5.6) continue; const v = nb(e) * (0.5 + 0.5 * s) - l * 0.8 + Math.random() * (1.6 - s); if (v > bv) { bv = v; best = e; } } p.bg = best ? [best.x, best.z] : null; }
    if (p.bg) { const l = go(...p.bg), ux = (p.bg[0] - p.x) / (l || 1), uz = (p.bg[1] - p.z) / (l || 1); if (p.onG && !T.some(e => Math.abs(p.x + ux * 0.9 - e.x) < 1.3 && Math.abs(p.z + uz * 0.9 - e.z) < 1.3)) inp.jp = true; } else if (p.onG) inp.jp = true;
  } else if (P.k === 'hockey') {
    const k = P.pk, g = p.id ? -1 : 1, kx = k.x + k.vx * 0.18, kz = k.z + k.vz * 0.18, tx = g * (RINK[0] + 1), a = Math.atan2(tx - kx, -kz * 0.7), bx = kx - Math.sin(a) * 1.7, bz = kz - Math.cos(a) * 1.7, behind = (p.x - k.x) * g < -0.4;
    if (!behind) go(clamp(kx - g * 3, -11, 11), clamp(kz + (p.z > kz ? 2 : -2), -7, 7), 0.75 + 0.25 * s); else { const l = go(bx, bz, 0.75 + 0.25 * s); if (l < 0.9) go(kx, kz); if (hyp(k.x - p.x, k.z - p.z) < 2.3 && Math.random() < dt * 6 * s) { const f = Math.atan2(k.x - p.x, k.z - p.z), e = Math.atan2(Math.sin(f - p.face), Math.cos(f - p.face)); if (Math.abs(e) < 0.5) inp.sk = true; } } if (k.vx * -g > 9 && Math.random() < s) go(-g * (RINK[0] - 1.4), clamp(k.z + k.vz * 0.5, -GOAL, GOAL));
  } else if (P.k === 'hand') {
    go((p.id ? 1 : -1) * 6.5, 0, 0.6); for (let i = 0; i < handsOn(P); i++) { const w = handW(P, i), at = Math.atan2(p.x, p.z), T = Math.PI * 2, gap = ((at - handAt(P, i)) * Math.sign(w) % T + T) % T, r = hyp(p.x, p.z), lead = 0.18 + 0.55 / r / Math.abs(w); p.jw = p.jw || 0; if (gap / Math.abs(w) < Math.max(0.07, lead + p.jw) && p.onG) { inp.jp = true; p.jw = (Math.random() - 0.5) * (0.36 - 0.2 * s) * Math.min(2.2, Math.abs(w) / 1.5); } }
  } else if (P.k === 'sumo') {
    const R0 = G.L.el[0].hw, me = hyp(p.x, p.z), it = hyp(q.x, q.z); if (me > R0 - 1.5) go(0, 0); else if (d > 2.2) go(q.x * 0.85, q.z * 0.85, 0.7 + 0.3 * s); else { go(q.x, q.z); dash(it > me - 0.6 ? 5.5 : 1.6); } if (q.dashT > 0 && d < 2.6 && Math.random() < dt * 9 * s) inp.jp = true;
  }
  return inp;
}
export function cupList(seed) { const r = rng(seed), a = GAMES.map((_, i) => i), o = []; while (o.length < 5) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; }
