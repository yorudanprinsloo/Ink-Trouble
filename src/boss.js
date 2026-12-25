// The boss fights. Rules run on the host. The three later bosses are in boss2.js.
import { G, H, R, HITS, NETX, VIEW, ev, req, clamp, approach, hyp, sfx, fx, pop, hurtMe, DIFF, NIB, SMUDGE } from './core.js';
import { shoot, lobAt } from './bullets.js';
import { spawnFoe } from './foes.js';
import { BARON, JACK, BLANK, stepStrips } from './boss2.js';

export const BZ = -12;
export const at = (t, pt, x) => pt < x && t >= x;
export const rand = (a, b) => a + Math.random() * (b - a);
export const tgt = () => { const a = G.p.filter(p => !p.down); return a.length ? a[Math.floor(Math.random() * a.length)] : G.p[0]; };
const REG = { x0: -13, x1: 13, z0: -8, z1: 8.5 };
export const minions = (b, list) => { if (G.foes.length > 3) return; list.forEach((k, i) => spawnFoe(k, (i - (list.length - 1) / 2) * 7 + rand(-1, 1), 0, -5 + rand(-1, 2), REG)); };
export const ring = (x, z, spd) => shoot({ k: 'ring', x, y: 0, z, spd, r: 0, life: 26 / spd });

export const BOSSES = [
  { key: 'blotto', name: "OL' BLOTTO", sub: 'the bad-tempered ink bottle', hp: 290, plate: 9, bare: 6, tune: 'boss1', core: [0, 3, 2.6], w: 3,
    arm: [[-1.2, 4.1, 2.5], [1.2, 4.1, 2.5], [0, 2.2, 2.7]], rng: 6,
    atk: [['spit', 'spray', 'slam'], ['spit', 'spray', 'flood', 'slam', 'crew'], ['rain', 'flood', 'slam', 'spray', 'crew']],
    a: {
      spit: { tele: 0.6, dur: 1.9, run(b, t, pt) { [0, 0.5, 1, 1.5].forEach((k, i) => { if (at(t, pt, k)) { const p = tgt(); lobAt(b.x, 6.5, BZ, clamp(p.x + rand(-1, 1) + p.vx * 0.4, -13, 13), 0, clamp(p.z + rand(-1, 1) + p.vz * 0.4, -8, 8.5), 1.15, { k: 'blot', r: 0.6, pud: 1 }); b.act = 0.3; sfx('splat'); } }); } },
      spray: { tele: 0.55, dur: 2, run(b, t, pt) { (b.ph > 0 ? [0, 0.6, 1.2] : [0, 0.8]).forEach((k, w) => { if (at(t, pt, k)) { const p = tgt(), a0 = Math.atan2(p.x - b.x, p.z - BZ); for (let i = 0; i < 9; i++) { const a = a0 + (i - 4) * 0.19 + (w % 2) * 0.09; shoot({ k: 'drop', pink: i % 3 !== 1 ? 1 : 0, x: b.x, y: 0.9, z: BZ + 2.6, vx: Math.sin(a) * (7 + b.ph), vz: Math.cos(a) * (7 + b.ph), r: 0.36, life: 4 }); } b.act = 0.3; sfx('splat'); } }); } },
      slam: { tele: 0.7, dur: 2.4, run(b, t, pt) { (b.ph > 1 ? [0.3, 0.95, 1.6] : b.ph ? [0.3, 1.2] : [0.3]).forEach(k => { if (at(t, pt, k - 0.3)) b.hopT = 0.6; if (at(t, pt, k)) { ring(b.x, BZ + 1, 9); ev('shake', 0.5); sfx('slam'); } }); } },
      crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, b.ph > 1 ? ['bomb', 'sketch', 'crab'] : ['sketch', 'crab']); } },
      flood: { tele: 0.4, dur: 7.2, run(b, t, pt) { if (at(t, pt, 0)) { b.fl = { st: 'warn', t: 0 }; ev('banner', 'FLOOD! NIB, INK THE PADS! BOTH JUMP ON!', 2.6); sfx('tele'); } if (at(t, pt, 3)) { b.fl = { st: 'on', t: 0 }; sfx('splat'); } if (at(t, pt, 6.6)) b.fl = null; if (t > 3.6 && t < 6 && at(t % 1.2, pt % 1.2, 0.6)) { const p = tgt(); shoot({ k: 'drop', pink: 1, x: b.x, y: 2.4, z: BZ + 2.6, vx: (p.x - b.x) / 2.2, vz: (p.z - BZ - 2.6) / 2.2, r: 0.4, life: 4 }); } } },
      rain: { tele: 0.6, dur: 3.2, run(b, t, pt) { for (let i = 0; i < 14; i++) if (at(t, pt, i * 0.2)) { const p = tgt(), n = i % 3 === 0; lobAt(n ? p.x : rand(-12, 12), 9, n ? p.z : rand(-8, 8), n ? p.x : 0, 0, n ? p.z : 0, 1.2, { k: 'blot', r: 0.55, H: 0.1, drop: 1 }); } } }
    } },
  { key: 'crank', name: 'MAESTRO CRANKWORTH', sub: 'the gramophone with a grudge', hp: 330, plate: 9, bare: 5.5, tune: 'boss2', core: [0, 1.8, 2.3], w: 3,
    arm: [[-1.1, 2.3, 2.2], [1.1, 2.3, 2.2], [0, 1, 2.3]], rng: 7,
    atk: [['notes', 'records', 'burst'], ['notes', 'records', 'blare', 'burst', 'crew'], ['notes', 'needle', 'blare', 'records', 'crew']],
    a: {
      notes: { tele: 0.5, dur: 3, run(b, t, pt) { for (let i = 0; i < 12; i++) if (at(t, pt, i * 0.22)) { const p = tgt(), a = Math.atan2(p.x - b.x, p.z - BZ) + rand(-0.35, 0.35); shoot({ k: 'note', pink: i % 3 === 2 ? 1 : 0, x: b.x, y: 5.5, y0: 0.85, z: BZ + 2.5, vx: Math.sin(a) * 6.4, vz: Math.cos(a) * 6.4, amp: 1.4, fr: 4, ph: i, r: 0.4, life: 4 }); b.act = 0.15; sfx('note'); } } },
      records: { tele: 0.6, dur: 2.2, run(b, t, pt) { (b.ph ? [0, 0.6, 1.2, 1.8] : [0, 0.8, 1.6]).forEach(k => { if (at(t, pt, k)) { const p = tgt(), a = Math.atan2(p.x + p.vx * 0.5 - b.x, p.z - BZ); shoot({ k: 'record', x: b.x, y: 1, z: BZ + 2.5, vx: Math.sin(a) * 10, vz: Math.cos(a) * 10, r: 0.95, hop: b.ph ? 2.6 : 0, life: 2.8 }); sfx('tink'); } }); } },
      burst: { tele: 0.55, dur: 1.6, run(b, t, pt) { [0, 0.7].forEach((k, w) => { if (at(t, pt, k)) { for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.2 + w * 0.1; shoot({ k: 'note', pink: i % 2, x: b.x, y: 0.85, z: BZ + 2.5, vx: Math.sin(a) * 7.5, vz: Math.cos(a) * 7.5, r: 0.38, life: 3.6 }); } b.act = 0.3; sfx('note'); } }); } },
      blare: { tele: 0.8, dur: 2.4, run(b, t, pt) { (b.ph > 1 ? [0, 0.7, 1.4] : [0, 1]).forEach(k => { if (at(t, pt, k)) { ring(b.x, BZ + 1, 10); b.act = 0.4; ev('shake', 0.5); sfx('blare'); } }); } },
      needle: { tele: 0.6, dur: 6.5, run(b, t, pt) { if (at(t, pt, 0)) { shoot({ k: 'bar', dbl: 1, x: 0, y: 0, z: 0, a0: 1.57, w: 1.5, r: 0, life: 6.2 }); ev('banner', 'RECORD SCRATCH! JUMP THE NEEDLE!', 2); sfx('tele'); } } },
      crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, b.ph > 1 ? ['horn', 'plane', 'clip'] : ['plane', 'crab', 'plane']); } }
    } },
  { key: 'tock', name: 'OLD TICK-TOCK', sub: 'the clock that hates bedtime', hp: 370, plate: 8, bare: 5.5, tune: 'boss3', core: [0, 6.2, 1.8], w: 3,
    arm: [[-0.9, 7.1, 1.7], [0.9, 7.1, 1.7], [-0.9, 5.3, 1.7], [0.9, 5.3, 1.7]], rng: 5,
    atk: [['gears', 'cuckoo', 'hands'], ['gears', 'pendulum', 'alarm', 'cuckoo', 'hands'], ['gears', 'midnight', 'alarm', 'pendulum', 'crew']],
    a: {
      gears: { tele: 0.5, dur: 2.6, run(b, t, pt) { const n = b.ph ? 13 : 9; for (let i = 0; i < n; i++) if (at(t, pt, i * 0.19)) { const p = tgt(), h = i % 2 === 0, x = clamp(h ? p.x + p.vx * 0.3 : rand(-12, 12), -13, 13), z = clamp(h ? p.z + p.vz * 0.3 : rand(-8, 8), -8, 8.5); lobAt(x, 12, z, x, 0, z, 1.15, { k: 'gear', r: 0.75, H: 0.1, drop: 1, pink: i % 3 === 0 ? 1 : 0 }); } } },
      cuckoo: { tele: 0.4, dur: 1.2, run(b, t, pt) { (b.ph ? [0, 0.4, 0.8] : [0, 0.5]).forEach(k => { if (at(t, pt, k) && G.foes.length < 5) { spawnFoe('plane', b.x, 0, BZ + 3); b.act = 0.5; sfx('cuckoo'); } }); } },
      hands: { tele: 0.7, dur: 6, run(b, t, pt) { if (at(t, pt, 0)) { shoot({ k: 'bar', dbl: b.ph ? 1 : 0, x: 0, y: 0, z: 0, a0: 3.14, w: b.ph ? 1.45 : 1.7, r: 0, life: 5.8 }); ev('banner', 'TICK! JUMP OVER THE CLOCK HAND!', 2); sfx('tick'); } } },
      pendulum: { tele: 0.8, dur: 6, run(b, t, pt) { if (at(t, pt, 0)) { shoot({ k: 'pend', x: 0, y: 0, z: 3.5, w: 1.6, ph: 0, r: 0, life: 5.8 }); shoot({ k: 'pend', x: 0, y: 0, z: -3.5, w: 1.6, ph: 3.14, r: 0, life: 5.8 }); ev('banner', 'PENDULUMS! TIME YOUR RUN!', 2); sfx('tele'); } } },
      alarm: { tele: 0.8, dur: 2.6, run(b, t, pt) { [0, 0.75, 1.5].forEach(k => { if (at(t, pt, k)) { ring(b.x, BZ + 1, 10.5); sfx('bell'); ev('shake', 0.4); } }); } },
      midnight: { tele: 0.9, dur: 5, run(b, t, pt) { if (at(t, pt, 0)) { ev('banner', 'MIDNIGHT!', 1.6); sfx('bell'); } for (let i = 0; i < 12; i++) if (at(t, pt, i * 0.38)) { for (let j = 0; j < 3; j++) { const a = -1.1 + ((i * 0.24 + j * 0.75) % 2.2); shoot({ k: 'drop', pink: (i + j) % 2, x: b.x, y: 0.9, z: BZ + 2.5, vx: Math.sin(a) * 7.5, vz: Math.cos(a) * 7.5, r: 0.38, life: 3.6 }); } sfx('tick'); } } },
      crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, ['shield', 'clip']); } }
    } }
];
BOSSES.push(BARON, JACK, BLANK);
export const bdef = () => BOSSES[G.boss.i];
export function startBoss(i) {
  const d = BOSSES[i], hp = Math.round(d.hp * DIFF[G.diff].boss);
  G.boss = { i, x: 0, tx: 0, y: 0, hp, max: hp, ph: 0, arm: d.arm.map(() => d.plate), bare: 0, cur: '', ct: 0, wait: 2, last: '', act: 0, fl: null, sp: null, hopT: 0, tele: 0, hit: 0, anim: 0, dead: 0, rage: 0 };
}
export function hostBoss(dt) {
  const b = G.boss, d = bdef(), rate = DIFF[G.diff].rate;
  if (b.fl) b.fl.t += dt; if (b.sp) b.sp.t += dt; if (b.dead) return;
  if (b.fin) { b.sup = (b.sup || 0) - dt; if (b.sup <= 0) { b.sup = 3.4; ring(b.x, BZ + 1, 8); ev('banner', 'DRAW THE ENDING! BOTH PRESS SUPER!', 2.6); } G.sup = 100; return; }
  if (b.bare > 0) { b.bare -= dt; if (b.bare <= 0) { b.arm = d.arm.map(() => d.plate); sfx('ledge'); fx('scrib', b.x, d.core[1], BZ + 2.5); } }
  b.x = approach(b.x, b.tx, (2.5 + b.ph) * dt);
  if (b.rage > 0) { b.rage -= dt; return; }
  if (b.cur) {
    const A = d.a[b.cur]; const pt = b.ct; b.ct += dt; b.tele = b.ct < 0 ? 1 : 0; if (b.ct < 0) return;
    A.run(b, b.ct, pt < 0 ? -1 : pt);
    if (b.ct >= A.dur) { b.cur = ''; b.wait = (b.ph === 2 ? 0.7 : b.ph ? 1 : 1.5) * rate + Math.random() * 0.5; b.tx = rand(-d.rng, d.rng); }
  } else {
    b.wait -= dt; if (b.wait > 0) return;
    const list = d.atk[b.ph].filter(a => a !== b.last && !(a === 'crew' && G.foes.length > 2)); b.cur = b.last = list[Math.floor(Math.random() * list.length)]; b.ct = -d.a[b.cur].tele * Math.max(0.8, rate); sfx('tele');
  }
}
export function cosBoss(dt) { // looks only, both phones
  const b = G.boss; stepStrips(); if (b.sp && NETX.role === 'client') b.sp.t += dt; b.anim += dt; b.act = Math.max(0, b.act - dt); b.hit = Math.max(0, b.hit - dt); b.hopT = Math.max(0, b.hopT - dt); b.y = b.hopT > 0 ? Math.sin((0.6 - b.hopT) / 0.6 * Math.PI) * 2 : 0; if (b.dead) b.dead += dt;
}
export function floodTouch(p) { const f = G.boss && G.boss.fl; if (f && f.st === 'on' && f.t > 0.25 && p.y < 1 && !p.down) hurtMe(p, 0, 0); }
// Something stunned him: armour off, and he just sits there
export function dazed(b, txt) { b.sp = null; b.cur = ''; b.wait = 1; b.rage = 2.2; b.arm = b.arm.map(() => 0); b.bare = bdef().bare + 2; b.hit = 0.05; ev('banner', txt, 2); ev('clearbul'); ev('shake', 0.6); sfx('exposed'); pop('BARE! INK HIM!', b.x, bdef().core[1] + 3, BZ + 3, 'gold'); }
function dmg(n, sup) {
  const b = G.boss, d = bdef(); if (b.dead || G.st !== 'play' || b.fin && !sup || b.sp && b.sp.k === 'cups' && !sup) return; b.hp -= n;
  if (d.fin && b.hp <= 0 && !sup && !b.fin) { b.hp = 1; b.fin = 1; b.cur = ''; b.sp = null; b.sup = 0; b.hit = 0.08; ev('clearbul'); G.foes = []; ev('shake', 1); sfx('slam'); return; } if (b.fin) b.hp = 0; b.hit = 0.08; G.sup = Math.min(100, G.sup + n * 0.22);
  if (b.hp <= 0) { b.hp = 0; b.dead = 0.01; b.fl = b.sp = null; b.cur = ''; ev('ko'); return; }
  const ph = b.hp < b.max * 0.34 ? 2 : b.hp < b.max * 0.68 ? 1 : 0;
  if (ph > b.ph) { b.ph = ph; b.rage = 1.6; b.cur = ''; b.fl = b.sp = null; b.wait = 0.6; ev('clearbul'); ev('banner', d.name + (ph > 1 ? ' IS BOILING OVER!' : ' IS FURIOUS!'), 2); ev('shake', 0.8); sfx('slam'); }
}
H.clearbul = () => { G.bul.forEach(b => VIEW.fx('dust', b.x, b.y, b.z)); G.bul = []; };
H.ko = () => { H.clearbul(); G.foes = []; G.st = 'ko'; G.stT = 0; if (G.boss) G.boss.dead = 0.01; VIEW.sfx('ko'); VIEW.shake(1); };
R.dp = (who, k) => {
  const b = G.boss, d = b && bdef(); if (!b || b.bare > 0 || b.dead || b.arm[k] <= 0) return; b.arm[k]--; b.hit = 0.05; sfx('crumb');
  if (b.arm[k] <= 0) { fx('rub', b.x + d.arm[k][0], d.arm[k][1], BZ + d.arm[k][2]); sfx('plate'); if (b.arm.every(v => v <= 0)) { b.bare = d.bare; sfx('exposed'); pop('BARE! INK IT!', b.x, d.core[1] + 3, BZ + 3, 'gold'); } }
};
R.db = who => { const b = G.boss; if (b) dmg(who === NIB ? (b.bare > 0 ? 1 : 0.18) : (b.bare > 0 ? 0.35 : 0)); };
const wp = o => { const b = G.boss; return [b.x + o[0], b.y + o[1], BZ + o[2]]; };
const away = () => G.boss.sp && G.boss.sp.k === 'cups' || G.boss.fin; // hiding, or past hurting
HITS.plate = { pos: t => G.boss && !G.boss.dead && !away() && G.boss.arm[t.j] > 0 ? wp(bdef().arm[t.j]) : null, hit: (who, t) => req(who, 'dp', t.j) };
HITS.core = { pos: () => G.boss && !G.boss.dead && !away() ? wp(bdef().core) : null, hit: who => req(who, 'db') };
export function bossTarget(p) {
  const b = G.boss; if (!b || b.dead || away()) return null;
  if (p.id === SMUDGE && b.bare <= 0) { const j = b.arm.findIndex(v => v > 0); return j < 0 ? null : { k: 'plate', j }; }
  return { k: 'core' };
}
// Team move: both friends press SUPER within a couple of seconds.
R.super = who => {
  if (G.sup < 100 || G.st !== 'play') return; G.supP[who] = G.time; const o = 1 - who;
  if (G.time - G.supP[o] < 2.5) { G.sup = 0; G.supP = [-9, -9]; ev('boom'); if (G.boss) dmg(G.boss.max * 0.1, 1); for (const f of [...G.foes]) { if (f.grab >= 0) ev('free', f.grab, 1 - f.grab); f.hp = 0; } if (G.rush) G.rush.score += G.foes.length * 10; G.foes = []; for (const p of G.p) if (!p.down) ev('heal', p.id, Math.min(DIFF[G.diff].hp, p.hp + 1)); }
  else ev('banner', (who ? 'NIB' : 'SMUDGE') + ', HIT SUPER NOW!', 2.2);
};
H.boom = () => { H.clearbul(); VIEW.shake(1.2); VIEW.sfx('ko'); VIEW.fx('boom', 0, 1, G.boss ? -6 : 0); G.banner = { t: 'TEAM SUPER!', until: G.time + 1.8 }; };
H.heal = (who, hp) => { G.p[who].hp = hp; VIEW.fx('star', G.p[who].x, G.p[who].y + 1.5, G.p[who].z); };

const r1 = v => Math.round(v * 100) / 100;
export function snapBoss() { const b = G.boss; return b && [b.i, r1(b.x), r1(b.hp), b.max, b.ph, b.arm, r1(b.bare), b.tele, b.act > 0 ? 1 : 0, b.hopT > 0.5 ? 1 : 0, b.hit > 0 ? 1 : 0, b.fl && [b.fl.st, r1(b.fl.t)], b.cur, b.sp, b.fin ? 1 : 0]; }
export function applyBoss(a) {
  const b = G.boss; if (!a || !b) return; b.nx = a[1]; b.x += (a[1] - b.x) * 0.4; b.hp = a[2]; b.max = a[3]; b.ph = a[4]; b.arm = a[5]; b.bare = a[6]; b.tele = a[7]; if (a[8]) b.act = 0.2; if (a[9] && b.hopT <= 0) b.hopT = 0.6; if (a[10]) b.hit = 0.08; b.fl = a[11] && { st: a[11][0], t: a[11][1] }; b.cur = a[12]; b.fin = a[14]; const s = a[13]; if (!s) b.sp = null; else if (!b.sp || b.sp.k !== s.k) b.sp = { ...s }; else Object.assign(b.sp, s, { t: Math.abs(b.sp.t - s.t) > 0.3 ? s.t : b.sp.t, jab: b.sp.jab });
}

// ---------- Doodle Rush ----------
const COST = { sketch: 1, crab: 1, plane: 1.5, clip: 2.5, bomb: 2, horn: 2.5, shield: 4 };
export function startRush() { G.rush = { wave: 0, score: 0, wait: 2.5, q: [], best: 0 }; }
export function hostRush(dt) {
  const r = G.rush; if (r.wait > 0) {
    r.wait -= dt; if (r.wait > 0) return; r.wave++; ev('banner', 'WAVE ' + r.wave); sfx('tele');
    let m = 3 + r.wave * 1.7 * (2 - DIFF[G.diff].rate); const pool = ['sketch', 'crab']; if (r.wave > 1) pool.push('plane'); if (r.wave > 2) pool.push('clip'); if (r.wave > 3) pool.push('bomb'); if (r.wave > 4) pool.push('horn'); if (r.wave > 5) pool.push('shield');
    r.q = []; while (m > 0.9) { const k = pool[Math.floor(Math.random() * pool.length)]; if (COST[k] > m + 0.5) continue; m -= COST[k]; r.q.push(k); } r.t = 0; return;
  }
  r.t -= dt; if (r.q.length && r.t <= 0 && G.foes.length < Math.min(13, 6 + r.wave * 0.5)) { r.t = 0.5; spawnFoe(r.q.pop(), rand(-11, 11), 0, rand(-12, 6), { x0: -13, x1: 13, z0: -13.5, z1: 8.5 }, 'r'); }
  if (!r.q.length && !G.foes.length) { r.wait = 2.6; r.score += 25 * r.wave; sfx('solve'); ev('banner', 'WAVE CLEARED! +' + 25 * r.wave); for (const p of G.p) if (p.down) ev('rev', p.id, 2, 0); else if (r.wave % 2 === 0) ev('heal', p.id, Math.min(DIFF[G.diff].hp, p.hp + 1)); }
}
