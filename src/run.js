// Escape runs: a three-lane sprint with the world's boss right behind you. The road splits
// in places, and then what you grab on your side opens the gates on your partner's side.
import { G, H, R, HITS, VIEW, ev, req, ctl, clamp, approach, sfx, pop, DIFF, NIB, SMUDGE, NETX } from './core.js';

// Rows are three lanes. B crate (dodge), R hurdle (jump), P pink blob (dodge, or Smudge rubs
// it out), * star, ^ high star, . nothing. WALL = Smudge rubs, GAP = Nib bridges, BOSS = he
// jumps in front: tap your button to drive him back. LOOK = the camera turns round.
// After SPLIT rows are "nib|smudge": K is a key, G the gate your partner's key opens.
const T1 = ['...', '.*.', '...', 'B..', '..B', '.B.', '*.*', 'B.B', '.*.', 'R..', '..R', 'RRR', '.^.', '...', 'WALL', '...', '*.*', 'B.B', 'GAP', '...', '.*.', 'LOOK', '*..', '.*.', '..*', 'SPLIT', '...|...', '.K.|...', '...|.*.', '...|GGG', '...|.K.', '.*.|...', 'GGG|B.B', '...|...', 'K..|..K', 'B.B|B.B', 'GGG|GGG', '...|...', 'JOIN', '...', 'BOSS', 'P..', '...', '..P', '...', '.P.', '...', 'P.P', '...', '...', 'B*B', 'WALL', '.^.', 'RRR', 'BB.', '.BB', '*R*', 'GAP', '...', 'B.R', 'R.B', 'WALL', '...', 'GAP', '*.*', 'SPLIT', '...|...', 'K..|B.B', 'B.B|..K', 'GGG|GGG', '.R.|.*.', '.*.|.R.', '.K.|.K.', 'GGG|GGG', '...|...', 'JOIN', '...', 'B.B', '*R*', 'WALL', 'RRR', 'GAP', 'BB.', '.BB', '***', '***'];
const T2 = ['...', '.*.', 'P..', '..P', '*P*', 'B.P', 'P.B', 'RRR', '.^.', 'WALL', 'P.P', 'GAP', 'R.R', '.^.', 'LOOK', '*..', '.*.', '..*', 'SPLIT', '...|...', 'K..|...', 'B.B|.*.', '...|GGG', '.R.|..K', '.*.|...', 'GGG|RRR', '...|...', '..K|K..', 'RRR|RRR', 'GGG|GGG', '.K.|.K.', 'B.B|B.B', 'GGG|GGG', '...|...', 'JOIN', '...', 'BOSS', 'P.P', '...', '.P.', '...', 'PP.', '...', '.PP', '...', 'P.P', '...', '...', 'WALL', 'GAP', 'BBP', 'PBB', 'RRR', 'P^P', 'B.R', 'SPLIT', '...|...', 'K.B|B..', 'B..|.K.', 'GGG|GGG', '...|...', 'JOIN', '...', 'WALL', 'RRR', 'GAP', 'B*B', '*R*', 'WALL', 'BOSS', 'P.P', '.P.', '...', 'PP.', '...', '.PP', '...', 'P.P', '...', '...', 'GAP', 'B.B', 'RRR', 'WALL', '***', '***'];
const T3 = ['...', '.*.', 'B.P', 'P.B', 'RRR', '.^.', 'WALL', 'GAP', '.*.', 'BB.', '.BB', 'LOOK', '*..', '.*.', '..*', 'BOSS', 'P..', '..P', '.P.', '...', 'P.P', '.P.', 'PP.', '.PP', '...', 'WALL', 'GAP', 'RRR', 'SPLIT', '...|...', 'K.B|B.K', 'B..|..B', 'GGG|GGG', 'R.K|K.R', '.B.|.B.', 'GGG|GGG', '.K.|RRR', 'RRR|...', 'B.B|GGG', '...|.K.', '.*.|B.B', 'GGG|.*.', '...|...', 'JOIN', '...', 'GAP', 'WALL', 'GAP', '.^.', 'BPB', 'RRR', 'PB.', '.BP', 'LOOK', '.*.', '*.*', '.*.', 'BOSS', 'P.P', '.P.', 'P.P', '...', 'PP.', '.PP', '.P.', '...', '...', 'WALL', 'RRR', 'GAP', 'B*B', 'WALL', 'GAP', 'RRR', 'WALL', '***', '***'];
export const RUNS = [
  { name: "ESCAPE FROM OL' BLOTTO", sp: [12.5, 17], c: T1 }, { name: 'ESCAPE FROM CRANKWORTH', sp: [13.5, 19], c: T2 }, { name: 'ESCAPE FROM OLD TICK-TOCK', sp: [14.5, 21], c: T3 }];
export const LW = 2.2, ROW = 9.5, SIDE = 4.6;
export function loadRun(i) {
  const c = RUNS[i].c, ob = [], z0 = 30; let split = false, z = z0; const splits = [], bosses = [], looks = []; let keys = [null, null];
  c.forEach(row => {
    if (row === 'WALL' || row === 'GAP') { ob.push({ t: row.toLowerCase(), z: z + 2, lane: 0, side: -1 }); z += ROW * 1.25; return; }
    if (row === 'SPLIT') { split = true; splits.push([z, 0]); z += ROW; return; } if (row === 'JOIN') { split = false; splits[splits.length - 1][1] = z; z += ROW; return; }
    if (row === 'BOSS') { bosses.push({ z, z1: z + ROW * 9, hp: 0, st: 0 }); z += ROW * 0.5; return; } if (row === 'LOOK') { looks.push([z - 4, z + ROW * 2.4]); return; }
    (split ? row.split('|') : [row]).forEach((r, side) => {
      if (r === 'GGG') { const g = { t: 'gate', z, lane: 0, side, key: keys[1 - side] }; ob.push(g); if (g.key !== null && ob[g.key]) ob[g.key].gate = ob.length - 1; return; }
      [...r].forEach((ch, l) => { const t = { B: 'crate', R: 'hurdle', P: 'blob', '*': 'star', '^': 'hstar', K: 'key' }[ch]; if (!t) return; ob.push({ t, z, lane: l - 1, side: split ? side : -1 }); if (t === 'key') keys[side] = ob.length - 1; });
    });
    z += ROW;
  });
  ob.forEach((o, k) => { o.i = k; });
  G.L = null; G.run = { i, d: 0, sp: RUNS[i].sp[0], ob, splits, bosses, looks, end: z + 12, lives: DIFF[G.diff].run, max: DIFF[G.diff].run, close: 0, t: 0, bz: -1 };
  G.p.forEach((p, k) => { p.lane = k ? 1 : -1; p.rx = p.lane * LW; p.ry = p.rvy = 0; p.cd = 0; });
}
export const splitAt = d => { for (const s of G.run.splits) if (d > s[0] && d < s[1]) return clamp(Math.min((d - s[0]) / 8, (s[1] - d) / 8), 0, 1); return 0; };
export const roadX = (side, d) => side < 0 ? 0 : (side ? 1 : -1) * SIDE * splitAt(d);
export const bossOn = () => G.run.bosses.find(b => G.run.d > b.z - 6 && G.run.d < b.z1 && b.st === 0);
export const lookAt = d => { for (const s of G.run.looks) if (d > s[0] && d < s[1]) return clamp(Math.min((d - s[0]) / 7, (s[1] - d) / 7), 0, 1); return 0; };
const NEED = 24;
export function stepRun(dt, inputs) {
  const r = G.run, def = RUNS[r.i], k = clamp(r.d / r.end, 0, 1); r.t += dt; r.close = Math.max(0, r.close - dt * 0.4);
  r.sp = (def.sp[0] + (def.sp[1] - def.sp[0]) * k) * DIFF[G.diff].runSp; const pd = r.d; r.d += r.sp * dt;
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
  p.rvy -= 30 * dt; p.ry = Math.max(0, p.ry + p.rvy * dt); if (p.ry <= 0) p.rvy = Math.max(0, p.rvy);
  if ((inp.sk || inp.at) && p.cd <= 0) {
    p.cd = 0.16; let did = false; const b = bossOn(), reach = r.sp * 1.05;
    for (const o of r.ob) {
      const a = o.z - r.d; if (o.done || a < -0.5 || a > reach) continue;
      if (p.id === SMUDGE && o.t === 'wall' || p.id === NIB && o.t === 'gap') { req(p.id, 'ro', o.i); mark(o, p); did = true; } else if (p.id === SMUDGE && o.t === 'blob' && o.lane === p.lane && a < 13) { req(p.id, 'ro', o.i); did = true; }
      if (did) break;
    }
    if (!did && b) { did = true; req(p.id, 'rhit'); VIEW.sfx('hit'); VIEW.fx('rshot', p.x, p.y + 1, 0, p.id); }
    if (!did) p.cd = 0.25; p.act = 0.25; p.shootT = 0.2; VIEW.sfx('shoot', p.id);
  }
  // what did I run into this step?
  for (const o of r.ob) {
    if (o.done || o.got && o.got[p.id]) continue; const a0 = o.z - pd, a = o.z - r.d; if (a > 4 || a < -5) continue;
    if (o.side >= 0 && o.side !== p.id) continue;
    if (o.t === 'gap') { if (Math.abs(a) < 1.9 && p.ry < 0.1) { mark(o, p); crash(p, 'gap'); } continue; }
    if (!(a0 > 0.25 && a <= 0.25)) continue; const inLane = Math.abs(p.rx - o.lane * LW) < 1.15;
    if (o.t === 'wall') { mark(o, p); crash(p, 'wall'); } else if (o.t === 'gate') { mark(o, p); crash(p, 'gate'); }
    else if (!inLane) continue;
    else if (o.t === 'star' || o.t === 'hstar') { if (Math.abs(p.ry - (o.t === 'star' ? 0 : 1.7)) < 1.1) { mark(o, p); VIEW.sfx('coin'); VIEW.fx('star', p.x, p.ry + 1.2, 0); req(p.id, 'rstar', o.i); } }
    else if (o.t === 'key') { mark(o, p); VIEW.sfx('coin'); req(p.id, 'ro', o.gate); VIEW.pop('OPENED ' + (p.id ? 'NIB' : 'SMUDGE') + "'S GATE!", p.x, 3, -2, 'gold'); }
    else if (o.t === 'hurdle') { if (p.ry < 0.75) { mark(o, p); crash(p, 'hurdle'); } } else { mark(o, p); crash(p, o.t); }
  }
}
const mark = (o, p) => { (o.got = o.got || {})[p.id] = 1; };
const WHY = { wall: ['SMUDGE HAS TO RUB THAT OUT!', 'RUB WALLS OUT EARLY!'], gap: ['BRIDGE PITS EARLY!', 'NIB HAS TO BRIDGE THAT!'], gate: ['SMUDGE MISSED YOUR KEY!', 'NIB MISSED YOUR KEY!'] };
function crash(p, why) { if (p.inv > 0 || G.st !== 'play') return; p.inv = 1.5; if (WHY[why]) VIEW.pop(WHY[why][p.id], p.x, 3.4, -2, 'cream'); req(p.id, 'rcrash'); }
R.rcrash = who => { if (G.st !== 'play') return; const r = G.run; if (r.lastC && G.time - r.lastC < 0.5) return; r.lastC = G.time; G.hits[who]++; ev('rouch', who, r.lives - 1); if (r.lives <= 0) ev('lose'); };
H.rouch = (who, l) => { const r = G.run, p = G.p[who]; r.lives = l; r.close = 1; VIEW.sfx('hurt'); VIEW.shake(0.6); VIEW.pop('POW!', p.x, p.ry + 2, 0, 'red'); VIEW.fx('hit', p.x, p.ry + 1, 0); };
R.ro = (who, i) => { if (i === undefined || i === null) return; const o = G.run.ob[i]; if (o && !o.done) ev('rdone', i, who); };
H.rdone = (i, who) => { const o = G.run.ob[i]; if (!o) return; o.done = 1; o.dt = 0; VIEW.sfx(o.t === 'gap' ? 'draw' : 'plate'); const a = -(o.z - G.run.d), x = roadX(o.side, o.z) + (o.t === 'blob' ? o.lane * LW : 0); VIEW.fx(o.t === 'gap' ? 'ink' : 'rub', x, 1.2, a); if (o.t === 'wall') VIEW.pop('RUBBED OUT!', x, 3.5, a, 'cream'); if (o.t === 'gap') VIEW.pop('INK BRIDGE!', x, 2.5, a, 'cream'); };
R.rstar = (who, i) => { const o = G.run.ob[i]; if (o && !o.sc) { o.sc = 1; G.stars++; } };
export const snapRun = () => [Math.round(G.run.d * 100) / 100, G.run.lives, (bossOn() || { hp: 0 }).hp];
export function applyRun(a) { const r = G.run; if (!r) return; r.nd = a[0] + r.sp * 0.05; const b = bossOn(); if (b) b.hp = a[2]; }
