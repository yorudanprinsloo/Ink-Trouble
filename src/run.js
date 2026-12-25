// Escape runs: a three-lane sprint with the world's boss right behind you. The road splits
// in places, and then what you grab on your side opens the gates on your partner's side.
import { G, H, R, HITS, VIEW, ev, req, ctl, clamp, approach, rng, sfx, pop, perk, runHp, lostHeart, DIFF, NIB, SMUDGE, NETX } from './core.js';

// Rows are three lanes. B crate (dodge), R hurdle (jump), P pink blob (dodge, or Smudge rubs
// it out), * star, ^ high star, . nothing. WALL = Smudge rubs, GAP = Nib bridges, BOSS = he
// jumps in front: tap your button to drive him back. LOOK = the camera turns round.
// After SPLIT rows are "nib|smudge": K is a key, G the gate your partner's key opens.
// T spring (throws you over everything), ! star you can only reach from a spring, D duet pads (one friend
// on each at the same moment: a heart), M crate that slides over, O lamp (stay on your feet), F falling
// pan (watch its shadow), n and s a wall with one door for each friend, ROLL a rolling pin (jump).
// A row that starts with + shares its place with the row before it.
const T1 = ['...', '.*.', '...', 'B..', '..B', '.B.', '*.*', 'B.B', '.*.', 'R..', '..R', 'RRR', '.^.', '...', 'WALL', '...', '*.*', 'B.B', 'GAP', '...', '.*.', 'LOOK', '*..', '.*.', '..*', 'SPLIT', '...|...', '.K.|...', '...|.*.', '...|GGG', '...|.K.', '.*.|...', 'GGG|B.B', '...|...', 'K..|..K', 'B.B|B.B', 'GGG|GGG', '...|...', 'JOIN', '...', 'BOSS', 'P..', '...', '..P', '...', '.P.', '...', 'P.P', '...', '...', 'B*B', 'WALL', '.^.', 'RRR', 'BB.', '.BB', '*R*', 'GAP', '...', 'B.R', 'R.B', 'WALL', '...', 'GAP', '*.*', 'SPLIT', '...|...', 'K..|B.B', 'B.B|..K', 'GGG|GGG', '.R.|.*.', '.*.|.R.', '.K.|.K.', 'GGG|GGG', '...|...', 'JOIN', '...', 'B.B', '*R*', 'WALL', 'RRR', 'GAP', 'BB.', '.BB', '***', '***'];
const T2 = ['...', '.*.', 'P..', '..P', '*P*', 'B.P', 'P.B', 'RRR', '.^.', 'WALL', 'P.P', 'GAP', 'R.R', '.^.', 'LOOK', '*..', '.*.', '..*', 'SPLIT', '...|...', 'K..|...', 'B.B|.*.', '...|GGG', '.R.|..K', '.*.|...', 'GGG|RRR', '...|...', '..K|K..', 'RRR|RRR', 'GGG|GGG', '.K.|.K.', 'B.B|B.B', 'GGG|GGG', '...|...', 'JOIN', '...', 'BOSS', 'P.P', '...', '.P.', '...', 'PP.', '...', '.PP', '...', 'P.P', '...', '...', 'WALL', 'GAP', 'BBP', 'PBB', 'RRR', 'P^P', 'B.R', 'SPLIT', '...|...', 'K.B|B..', 'B..|.K.', 'GGG|GGG', '...|...', 'JOIN', '...', 'WALL', 'RRR', 'GAP', 'B*B', '*R*', 'WALL', 'BOSS', 'P.P', '.P.', '...', 'PP.', '...', '.PP', '...', 'P.P', '...', '...', 'GAP', 'B.B', 'RRR', 'WALL', '***', '***'];
const T3 = ['...', '.*.', 'B.P', 'P.B', 'RRR', '.^.', 'WALL', 'GAP', '.*.', 'BB.', '.BB', 'LOOK', '*..', '.*.', '..*', 'BOSS', 'P..', '..P', '.P.', '...', 'P.P', '.P.', 'PP.', '.PP', '...', 'WALL', 'GAP', 'RRR', 'SPLIT', '...|...', 'K.B|B.K', 'B..|..B', 'GGG|GGG', 'R.K|K.R', '.B.|.B.', 'GGG|GGG', '.K.|RRR', 'RRR|...', 'B.B|GGG', '...|.K.', '.*.|B.B', 'GGG|.*.', '...|...', 'JOIN', '...', 'GAP', 'WALL', 'GAP', '.^.', 'BPB', 'RRR', 'PB.', '.BP', 'LOOK', '.*.', '*.*', '.*.', 'BOSS', 'P.P', '.P.', 'P.P', '...', 'PP.', '.PP', '.P.', '...', '...', 'WALL', 'RRR', 'GAP', 'B*B', 'WALL', 'GAP', 'RRR', 'WALL', '***', '***'];
const T4 = ['...', '.*.', 'D.D', '...', 'B.B', '.*.', 'O.O', '*.*', 'TTT', 'BBB', '+!!!', '...', '.*.', 'n.s', '...', 's.n', '.*.', 'ROLL', '...', 'M..', '..M', 'GAP', '.*.', 'D.D', '...', 'ROLL', 'RRR', 'WALL', '...', 'F.F', '.F.', '*.*', 'SPLIT', '...|...', 'K..|.*.', '.O.|B.B', '...|GGG', 'T.T|..K', 'B.B|...', '+!.!|...', 'GGG|R.R', '...|...', 'D..|..D', '...|...', '.K.|.K.', 'M.M|M.M', 'GGG|GGG', '...|...', 'JOIN', '...', 'BOSS', 'P..', '..P', '...', '.F.', '...', 'P.P', '...', 'F.F', '...', '...', 'sn.', '...', '.ns', '...', 'ROLL', 'O.O', 'ROLL', 'WALL', 'TTT', 'BBB', '+*!*', '...', 'GAP', 'M.M', 'LOOK', '*..', '.*.', '..*', 'D.D', '...', 'F..', '.F.', '..F', 'n.s', '...', 's.n', 'WALL', 'GAP', 'ROLL', 'RRR', '.^.', 'BOSS', 'P.P', '...', 'F..', '..F', '...', '.P.', '...', '...', '...', 'D.D', 'WALL', 'ROLL', 'GAP', 'TTT', 'BBB', '+!!!', '...', '***', '***'];
const T6 = ['...', '.*.', 'B.F', 'F.B', 'RRR', 'GAP', 'n.s', '...', 's.n', 'WALL', 'D.D', '...', 'TTT', 'BBB', '+!!!', '...', 'ROLL', 'M.M', '.*.', 'BOSS', 'F..', '..F', '...', 'P.P', '...', '.F.', '...', 'PP.', '...', '...', 'GAP', 'O.O', 'WALL', 'ROLL', 'RRR', '...', 'SPLIT', '...|...', 'K.B|B.K', 'F..|..F', 'GGG|GGG', '...|...', 'D..|..D', '...|...', 'T.T|K..', 'B.B|...', '+!.!|...', '...|.O.', '.K.|GGG', '...|...', 'GGG|R.R', '...|...', 'JOIN', '...', 'ns.', '...', '.sn', '...', 'WALL', 'GAP', 'ROLL', 'F.F', '.M.', 'LOOK', '.*.', '*.*', '.*.', 'D.D', 'ROLL', 'O.O', 'ROLL', 'BPB', 'WALL', 'BOSS', 'P.P', '.F.', '...', 'F.F', '...', '.PP', '...', 'F..', '...', '...', 'TTT', 'BBB', '+!!!', '...', 's.n', '...', 'n.s', 'GAP', 'WALL', 'GAP', 'M.M', 'RRR', 'ROLL', 'D.D', 'B*B', 'WALL', '***', '***'];
export const RUNS = [
  { name: "ESCAPE FROM OL' BLOTTO", sp: [12.5, 17], c: T1 }, { name: 'ESCAPE FROM CRANKWORTH', sp: [13.5, 19], c: T2 }, { name: 'ESCAPE FROM OLD TICK-TOCK', sp: [14.5, 21], c: T3 },
  { name: 'ESCAPE FROM VON BOIL', sp: [14, 20], c: T4 }, null, { name: 'ESCAPE FROM NOTHING', sp: [15, 22], c: T6 }];
// Pieces for the endless escape, easy ones first. Each is safe to put after any other.
const EASY = [['.*.', 'B..', '..B', '*.*'], ['RRR', '.^.', '...'], ['.B.', '*.*', 'B.B', '.*.'], ['WALL', '.*.'], ['GAP', '.*.'], ['D.D', '...'], ['TTT', 'BBB', '+!!!', '...', '...'], ['R..', '..R', '*R*', '...'], ['O.O', '.*.', 'O.O']];
const MID = [['n.s', '...', 's.n', '...'], ['ROLL', '...', 'ROLL', '.*.'], ['M..', '..M', '.*.'], ['F.F', '.F.', '*.*'], ['WALL', 'GAP', '...'], ['P.P', '.*.', 'BB.', '.BB'], ['SPLIT', '...|...', 'K..|..K', 'B.B|B.B', 'GGG|GGG', '...|...', 'JOIN', '...'], ['SPLIT', '...|...', '.K.|*..', '...|GGG', '...|.K.', 'GGG|.*.', '...|...', 'JOIN', '...'], ['BOSS', 'P..', '...', '..P', '...', '.F.', '...', 'P.P', '...', '...', '...'], ['D.D', 'B.B', 'D.D', '...'], ['LOOK', '*..', '.*.', '..*', '...']];
const HARD = [['WALL', 'RRR', 'GAP', '...'], ['sn.', '...', '.ns', 'ROLL', '...'], ['F.F', 'M.M', '.F.', '*.*'], ['O.O', 'ROLL', 'O.O', 'RRR'], ['BB.', '.BB', 'B*B', 'WALL', '...'], ['GAP', 'WALL', 'GAP', '...'], ['TTT', 'BBB', '+*!*', '...', 'ROLL', '.*.'], ['SPLIT', '...|...', 'K.B|B.K', 'F..|..F', 'GGG|GGG', '...|...', 'JOIN', '...'], ['SPLIT', '...|...', '.K.|.K.', 'M.M|M.M', 'GGG|GGG', '...|...', 'D..|..D', '...|...', 'JOIN', '...'], ['BOSS', 'P.P', '.F.', '...', 'F.F', '...', 'PP.', '...', '...', '...', '...'], ['n.s', '...', 's.n', 'WALL', '...']];
export const LW = 2.2, ROW = 9.5, SIDE = 4.6, ZONE = 640;
const KIND = { B: 'crate', R: 'hurdle', P: 'blob', '*': 'star', '^': 'hstar', '!': 'sstar', K: 'key', T: 'spring', D: 'duet', M: 'slide', O: 'hang', F: 'fall' };
export const STARY = { star: 0, hstar: 1.7, sstar: 4.1 };
function lay(r, rows) { // put rows on the road, starting at r.z
  const ob = r.ob, put = o => { o.i = ob.length; ob.push(o); return o; }; let z = r.z, split = false, keys = [null, null];
  for (let row of rows) {
    if (row === 'WALL' || row === 'GAP' || row === 'ROLL') { put({ t: row === 'ROLL' ? 'roller' : row.toLowerCase(), z: z + 2, lane: 0, side: -1 }); z += ROW * (row === 'ROLL' ? 1.1 : 1.25); continue; }
    if (row === 'SPLIT') { split = true; r.splits.push([z, 1e9]); z += ROW; continue; } if (row === 'JOIN') { split = false; r.splits[r.splits.length - 1][1] = z; z += ROW; continue; }
    if (row === 'BOSS') { r.bosses.push({ z, z1: z + ROW * 9, hp: 0, st: 0 }); z += ROW * 0.5; continue; } if (row === 'LOOK') { r.looks.push([z - 4, z + ROW * 2.4]); continue; }
    if (row[0] === '+') { row = row.slice(1); z -= ROW; }
    (split ? row.split('|') : [row]).forEach((q, side) => {
      if (q === 'GGG') { const g = put({ t: 'gate', z, lane: 0, side, key: keys[1 - side] }); if (g.key !== null && ob[g.key]) ob[g.key].gate = g.i; return; }
      if (/[ns]/.test(q)) { put({ t: 'doors', z, lane: 0, side: -1, to: [q.indexOf('n') - 1, q.indexOf('s') - 1] }); return; }
      [...q].forEach((ch, l) => { const t = KIND[ch]; if (!t) return; const o = put({ t, z, lane: l - 1, side: split ? side : -1 }); if (t === 'key') keys[side] = o.i; });
    });
    z += ROW;
  }
  r.z = z;
}
export function loadRun(i, seed) { // with a seed: endless, made up as you go
  const end = seed !== undefined; G.L = null;
  const r = G.run = { i, d: 0, sp: 12, ob: [], splits: [], bosses: [], looks: [], z: 30, end: 0, lives: runHp() + (end ? -1 : 0), max: runHp(), close: 0, t: 0, i0: 0, endless: end, n: 0 };
  if (end) { r.end = Infinity; r.rnd = rng(seed); r.w0 = i; grow(r, 260); } else { lay(r, RUNS[i].c); r.end = r.z + 12; }
  G.p.forEach((p, k) => { p.lane = k ? 1 : -1; p.rx = p.lane * LW; p.ry = p.rvy = 0; p.cd = 0; });
}
// Both phones grow the road from the same seed, piece by piece, so they always agree.
export function grow(r, to) {
  while (r.z < to) { const k = r.n++, u = r.rnd(), hard = clamp((k - 6) / 30, 0, 0.62), mid = clamp((k - 2) / 12, 0, 1), L = u < hard ? HARD : u < hard + (1 - hard) * 0.7 * mid ? MID : EASY; let j = Math.floor(r.rnd() * L.length); if (L[j] === r.lastP) j = (j + 1) % L.length; r.lastP = L[j]; lay(r, L[j]); }
}
// The endless road passes through every world, one after the other.
export const worldAt = (r, z) => r.endless ? (r.w0 + Math.max(0, Math.floor(z / ZONE))) % 6 : r.i;
export const splitAt = d => { for (const s of G.run.splits) if (d > s[0] && d < s[1]) return clamp(Math.min((d - s[0]) / 8, (s[1] - d) / 8), 0, 1); return 0; };
export const roadX = (side, d) => side < 0 ? 0 : (side ? 1 : -1) * SIDE * splitAt(d);
export const bossOn = () => G.run.bosses.find(b => G.run.d > b.z - 6 && G.run.d < b.z1 && b.st === 0);
export const lookAt = d => { for (const s of G.run.looks) if (d > s[0] && d < s[1]) return clamp(Math.min((d - s[0]) / 7, (s[1] - d) / 7), 0, 1); return 0; };
// where a thing is right now, a units ahead: sliding crates drift over, rollers come to meet you
export const laneX = (o, a) => o.t === 'slide' && a > 0 ? clamp(o.lane * LW + Math.sin(a * 0.17 + (o.i % 2) * 3.14) * LW * 1.5 * Math.min(1, a / 9), -LW, LW) : o.lane * LW;
const NEED = 24;
export function stepRun(dt, inputs) {
  const r = G.run; r.t += dt; r.close = Math.max(0, r.close - dt * 0.4);
  if (r.endless) { r.sp = (12.5 + 11 * Math.min(1, r.d / 4200) + 6 * clamp((r.d - 4200) / 6000, 0, 1)) * DIFF[G.diff].runSp; grow(r, r.d + 240); while (r.i0 < r.ob.length && r.ob[r.i0].z < r.d - 30) r.i0++; }
  else { const def = RUNS[r.i], k = clamp(r.d / r.end, 0, 1); r.sp = (def.sp[0] + (def.sp[1] - def.sp[0]) * k) * DIFF[G.diff].runSp; }
  if (G.mut.fast) r.sp *= 1.2; const pd = r.d; r.d += r.sp * dt;
  if (r.nd !== undefined) { r.nd += r.sp * dt; r.d += clamp(r.nd - r.d, -3 * dt, 3 * dt); if (Math.abs(r.nd - r.d) > 4) r.d = r.nd; }
  for (const p of G.p) {
    p.anim += dt; p.inv = Math.max(0, p.inv - dt); p.act = Math.max(0, p.act - dt); p.dashT = Math.max(0, p.dashT - dt); p.emoT = Math.max(0, p.emoT - dt); p.shootT = Math.max(0, p.shootT - dt);
    if (ctl(p.id)) runner(p, inputs[p.id] || {}, dt, pd);
    else if (p.tx !== undefined) { p.rx += (p.tx - p.rx) * Math.min(1, dt * 14); p.ry += (p.ty - p.ry) * Math.min(1, dt * 14); }
    p.x = p.rx + roadX(p.id, r.d); p.y = p.ry; p.z = 0; p.face = Math.PI; p.vz = -r.sp; p.onG = p.ry <= 0.01; p.vx = 0;
  }
  if (NETX.role !== 'client') {
    for (const b of r.bosses) if (!b.st) { if (b.hp >= NEED) { b.st = 1; ev('rboss', r.bosses.indexOf(b), 1); } else if (r.d > b.z1) { b.st = 2; ev('rboss', r.bosses.indexOf(b), 2); } }
    if (r.d >= r.end && G.st === 'play') ev('clear');
  }
}
H.rboss = (i, st) => {
  const r = G.run, b = r.bosses[i]; b.st = st; if (st === 1) { VIEW.pop('AND STAY BACK!', 0, 4, -8, 'gold'); VIEW.sfx('ko'); r.lives = Math.min(r.max, r.lives + 1); VIEW.shake(0.5); } else { VIEW.pop('HE GOT A SWIPE IN!', 0, 3, -3, 'red'); r.lives = Math.max(1, r.lives - 1); VIEW.sfx('hurt'); VIEW.shake(0.8); }
};
R.rhit = who => { const b = bossOn(); if (b && G.run.d > b.z) { b.hp++; if (b.hp % 6 === 0) G.sup = Math.min(100, G.sup + 1); } };
function runner(p, inp, dt, pd) {
  const r = G.run; p.cd = Math.max(0, p.cd - dt);
  if (inp.lc) { const nl = clamp(p.lane + inp.lc, -1, 1); if (nl !== p.lane) { p.lane = nl; VIEW.sfx('dash'); } }
  p.rx = approach(p.rx, p.lane * LW, 17 * dt); p.jb = inp.jp ? 0.16 : (p.jb || 0) - dt;
  if (p.jb > 0 && p.ry <= 0.01) { p.rvy = 11.5; p.jb = 0; VIEW.sfx('jump', p.id); }
  p.rvy -= (G.mut.moon ? 19 : 30) * dt; p.ry = Math.max(0, p.ry + p.rvy * dt); if (p.ry <= 0) p.rvy = Math.max(0, p.rvy);
  if ((inp.sk || inp.at) && p.cd <= 0) {
    p.cd = 0.16; let did = false; const b = bossOn(), reach = r.sp * 1.05;
    for (let k = r.i0; k < r.ob.length; k++) {
      const o = r.ob[k], a = o.z - r.d; if (a > reach) break; if (o.done || a < -0.5) continue;
      if (p.id === SMUDGE && o.t === 'wall' || p.id === NIB && o.t === 'gap') { req(p.id, 'ro', o.i); mark(o, p); did = true; } else if (p.id === SMUDGE && o.t === 'blob' && o.lane === p.lane && a < 13) { req(p.id, 'ro', o.i); did = true; }
      if (did) break;
    }
    if (!did && b) { did = true; req(p.id, 'rhit'); VIEW.sfx('hit'); VIEW.fx('rshot', p.x, p.y + 1, 0, p.id); }
    if (!did) p.cd = 0.25; p.act = 0.25; p.shootT = 0.2; VIEW.sfx('shoot', p.id);
  }
  // what did I run into this step?
  for (let k = r.i0; k < r.ob.length; k++) {
    const o = r.ob[k], a0 = o.z - pd, a = o.z - r.d; if (a > 6) break; if (o.done || o.got && o.got[p.id] || a > 4 || a < -5) continue;
    if (o.side >= 0 && o.side !== p.id) continue;
    if (o.t === 'gap') { if (Math.abs(a) < 1.9 && p.ry < 0.1) { mark(o, p); crash(p, 'gap'); } continue; }
    if (!(a0 > 0.25 && a <= 0.25)) continue; const inLane = Math.abs(p.rx - o.lane * LW) < 1.15;
    if (o.t === 'wall' || o.t === 'gate') { mark(o, p); if (p.ry < 3.7) crash(p, o.t); }
    else if (o.t === 'doors') { mark(o, p); if (p.ry < 3.7 && Math.abs(p.rx - o.to[p.id] * LW) > 1.25) crash(p, 'doors'); else VIEW.sfx('click'); }
    else if (o.t === 'roller') { mark(o, p); if (p.ry < 0.75) crash(p, 'roller'); }
    else if (!inLane) continue;
    else if (o.t === 'spring') { if (p.ry < 0.5) { mark(o, p); p.rvy = 17; o.sq = 1; VIEW.sfx('boing'); VIEW.pop('BOING!', p.x, 2, -1, 'gold'); } }
    else if (o.t === 'duet') { if (p.ry < 0.6) { mark(o, p); o.sq = 1; VIEW.sfx('click'); req(p.id, 'rduet', o.i); } }
    else if (o.t === 'hang') { if (p.ry > 0.55 && p.ry < 3) { mark(o, p); crash(p, 'hang'); } }
    else if (STARY[o.t] !== undefined) { if (Math.abs(p.ry - STARY[o.t]) < 1.1 + (o.t === 'sstar' ? 0.8 : 0) + perk(p.id, 'magnet')) { mark(o, p); VIEW.sfx('coin'); VIEW.fx('star', p.x, p.ry + 1.2, 0); req(p.id, 'rstar', o.i); } }
    else if (o.t === 'key') { mark(o, p); VIEW.sfx('coin'); req(p.id, 'ro', o.gate); VIEW.pop('OPENED ' + (p.id ? 'NIB' : 'SMUDGE') + "'S GATE!", p.x, 3, -2, 'gold'); }
    else if (o.t === 'hurdle') { if (p.ry < 0.75) { mark(o, p); crash(p, 'hurdle'); } } else if (p.ry < 2.35) { mark(o, p); crash(p, o.t); }
  }
}
const mark = (o, p) => { (o.got = o.got || {})[p.id] = 1; };
const WHY = { wall: ['SMUDGE HAS TO RUB THAT OUT!', 'RUB WALLS OUT EARLY!'], gap: ['BRIDGE PITS EARLY!', 'NIB HAS TO BRIDGE THAT!'], gate: ['SMUDGE MISSED YOUR KEY!', 'NIB MISSED YOUR KEY!'], doors: ['GO THROUGH THE GOLD DOOR!', 'GO THROUGH THE PINK DOOR!'], hang: ['STAY LOW UNDER LAMPS!', 'STAY LOW UNDER LAMPS!'], roller: ['JUMP THE ROLLING PIN!', 'JUMP THE ROLLING PIN!'] };
function crash(p, why) { if (p.inv > 0 || G.st !== 'play') return; p.inv = 1.5 + 0.9 * perk(p.id, 'tough'); if (WHY[why]) VIEW.pop(WHY[why][p.id], p.x, 3.4, -2, 'cream'); req(p.id, 'rcrash'); }
R.rcrash = who => { if (G.st !== 'play') return; const r = G.run; if (r.lastC && G.time - r.lastC < 0.5) return; r.lastC = G.time; G.hits[who]++; ev('rouch', who, lostHeart(r.lives - 1)); if (r.lives <= 0) ev('lose'); };
H.rouch = (who, l) => { const r = G.run, p = G.p[who]; r.lives = l; r.close = 1; VIEW.sfx('hurt'); VIEW.shake(0.6); VIEW.buzz(who, 90); VIEW.pop('POW!', p.x, p.ry + 2, 0, 'red'); VIEW.fx('hit', p.x, p.ry + 1, 0); };
R.ro = (who, i) => { if (i === undefined || i === null) return; const o = G.run.ob[i]; if (o && !o.done) ev('rdone', i, who); };
// Both friends on a pair of pads in the same moment: a heart back, or stars when you have them all
R.rduet = (who, i) => { const r = G.run, o = r.ob[i]; o.by = who; const m = r.ob.find(q => q.t === 'duet' && q !== o && q.z === o.z && q.by === 1 - who); if (m && !o.paid) { o.paid = m.paid = 1; if (r.lives >= r.max) G.stars += 3; ev('rbonus', i, Math.min(r.max, r.lives + 1)); } };
H.rbonus = (i, l) => { if (G.goal) G.goal.duet++; const r = G.run, up = l > r.lives; r.lives = l; VIEW.sfx('duet'); VIEW.pop(up ? 'TOGETHER! +1 HEART' : 'TOGETHER! +3 STARS', 0, 3.4, -4, 'gold'); for (const p of G.p) VIEW.fx('star', p.x, p.ry + 1, 0); };
H.rdone = (i, who) => { const o = G.run.ob[i]; if (!o) return; o.done = 1; o.dt = 0; VIEW.sfx(o.t === 'gap' ? 'draw' : 'plate'); const a = -(o.z - G.run.d), x = roadX(o.side, o.z) + (o.t === 'blob' ? o.lane * LW : 0); VIEW.fx(o.t === 'gap' ? 'ink' : 'rub', x, 1.2, a); if (o.t === 'wall') VIEW.pop('RUBBED OUT!', x, 3.5, a, 'cream'); if (o.t === 'gap') VIEW.pop('INK BRIDGE!', x, 2.5, a, 'cream'); };
R.rstar = (who, i) => { const o = G.run.ob[i]; if (o && !o.sc) { o.sc = 1; G.stars++; } };
export const snapRun = () => [Math.round(G.run.d * 100) / 100, G.run.lives, (bossOn() || { hp: 0 }).hp];
export function applyRun(a) { const r = G.run; if (!r) return; r.nd = a[0] + r.sp * 0.05; const b = bossOn(); if (b) b.hp = a[2]; }
