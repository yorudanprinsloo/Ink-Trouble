// Doodle enemies. The host thinks for them; each phone checks if they touch its own player.
import { G, H, R, HITS, VIEW, ev, req, ctl, clamp, approach, hyp, hurtMe, gainSup, perk, sfx, fx, pop, NIB, SMUDGE, DIFF } from './core.js';
import { shoot, lobAt } from './bullets.js';

// who: which friend can hurt it (-1 both). Shield doodles need Smudge first, then Nib.
export const FOES = {
  sketch: { who: SMUDGE, hp: 5, sp: 2.6, r: 0.65, h: 1.3, pts: 10 },
  crab: { who: NIB, hp: 5, sp: 3.2, r: 0.75, h: 1.0, pts: 10 },
  plane: { who: -1, hp: 4, sp: 5, r: 0.6, h: 0.8, fly: 3.4, pts: 15 },
  bomb: { who: -1, hp: 8, sp: 2, r: 0.85, h: 1.3, pts: 20 },
  clip: { who: -1, hp: 7, sp: 3, r: 0.6, h: 1.6, pts: 25 },
  horn: { who: -1, hp: 10, sp: 0, r: 0.8, h: 1.6, pts: 25 },
  shield: { who: NIB, hp: 14, sh: 12, sp: 1.7, r: 1.1, h: 2.2, pts: 40 },
  toast: { who: NIB, hp: 5, sp: 2.4, r: 0.7, h: 1.3, pts: 12 },
  pepper: { who: SMUDGE, hp: 5, sp: 1.8, r: 0.6, h: 1.5, pts: 12 },
  mouse: { who: SMUDGE, hp: 3, sp: 6.6, r: 0.6, h: 0.8, pts: 12 },
  soldier: { who: NIB, hp: 6, sp: 1.9, r: 0.6, h: 1.8, pts: 14 },
  ghost: { who: -1, hp: 8, sp: 2.5, r: 0.7, h: 1.6, fly: 0.5, pts: 22 }, // its colour says who can hurt it
  twin: { who: -1, hp: 6, sp: 3.1, r: 0.6, h: 1.3, pts: 18 } // one each: pop both at the same time
};
// Which friend can hurt this one right now (-1 both)
export const whoOf = f => f.k === 'ghost' || f.k === 'twin' ? f.v : FOES[f.k].who;
export const KINDS = Object.keys(FOES);
export function spawnFoe(k, x, y, z, reg, ar) {
  const d = FOES[k], f = { id: G.nid++, k, x, y, z, y0: y, hp: d.hp, sh: d.sh || 0, st: 'in', t: 0, face: 0, vx: 0, vz: 0, vy: 0, reg, ar, tg: 0, n: 0, fl: 0, v: 0, sd: Math.random() * 6 };
  G.foes.push(f); fx('scrib', x, y + 0.8, z); sfx('spawn');
  if (k === 'twin' && !reg?.mate) { f.x -= 1; const o = spawnFoe('twin', x + 1, y, z, { ...reg, mate: f.id }, ar); o.v = 1; o.mate = f.id; f.mate = o.id; } return f;
}
function target(f) { let b = null, bd = 1e9; for (const p of G.p) { if (p.down) continue; const d = hyp(p.x - f.x, p.z - f.z); if (d < bd) { bd = d; b = p; } } return b; }
export function hostFoes(dt) {
  for (let i = G.foes.length - 1; i >= 0; i--) {
    const f = G.foes[i], d = FOES[f.k]; f.t += dt; f.fl = Math.max(0, f.fl - dt);
    const car = f.reg && f.reg.on !== undefined && G.L.el[f.reg.on]; if (car) { f.x += car.dx; f.z += car.dz; } // riding along
    if (f.st === 'in') { if (f.t > 0.9) { f.st = 'go'; f.t = 0; } continue; }
    if (f.k === 'twin') { const m = G.foes.find(o => o.id === f.mate); if (f.st === 'pop') { if (f.t > 3.2 && m) { f.st = 'go'; f.hp = d.hp; f.t = 0; sfx('ledge'); } continue; } }
    if (f.k === 'ghost') { f.n += dt; if (f.n > 2.8) { f.n = 0; f.v = 1 - f.v; sfx('tick'); } }
    const p = target(f); if (!p) { f.vx = f.vz = 0; continue; }
    const dx = p.x - f.x, dz = p.z - f.z, L = hyp(dx, dz) || 1, ux = dx / L, uz = dz / L; let sp = d.sp, mvx = ux, mvz = uz;
    if (f.k !== 'plane') f.face = Math.atan2(dx, dz);
    switch (f.k) {
      case 'sketch': sp *= 1 + 0.35 * Math.sin(f.t * 5 + f.sd); break;
      case 'crab': { const s = Math.sin(f.t * 1.4 + f.sd) > 0 ? 1 : -1; mvx = uz * s * 0.8 + ux * 0.55; mvz = -ux * s * 0.8 + uz * 0.55; if (f.y <= f.y0 && L < 4 && Math.sin(f.t * 2.1 + f.sd) > 0.93) { f.vy = 8; } break; }
      case 'plane': {
        if (f.st === 'go') { const a = f.t * 0.9 + f.sd, tx = p.x + Math.cos(a) * 5, tz = p.z + Math.sin(a) * 5; mvx = clamp((tx - f.x) / 2, -1, 1); mvz = clamp((tz - f.z) / 2, -1, 1); f.y = approach(f.y, f.y0 + d.fly, 4 * dt); if (f.t > 3 + f.sd % 2) { f.st = 'aim'; f.t = 0; sfx('tele'); } }
        else if (f.st === 'aim') { sp = 0; f.face = Math.atan2(dx, dz); if (f.t > 0.55) { f.st = 'dive'; f.t = 0; const T = Math.max(0.45, L / 12); f.vx = dx / T; f.vz = dz / T; f.dvy = -(f.y - f.y0 - 0.5) / T; f.T = T; } }
        else { sp = 0; f.x += f.vx * dt; f.z += f.vz * dt; f.y += (f.t < f.T ? f.dvy : 6) * dt; f.face = Math.atan2(f.vx, f.vz); if (f.t > f.T + 0.6) { f.st = 'go'; f.t = 0; } }
        if (f.st === 'go') f.face = Math.atan2(mvx, mvz); break; }
      case 'bomb': { if (f.y > f.y0) { sp = 5; } else { sp = 0; if (f.t > 1.1) { f.t = 0; f.vy = 9.5; f.n++; if (f.n % 3 === 0) { lobAt(f.x, f.y + 1, f.z, p.x, f.y0, p.z, 1.0, { k: 'blot', r: 0.45, pud: 1 }); sfx('splat'); } } } break; }
      case 'clip': {
        if (f.grab >= 0) { const q = G.p[f.grab]; sp = 0; f.x = q.x; f.z = q.z; f.y = q.y + 0.2; if (q.down) f.grab = -1; break; }
        if (f.st === 'leap') { sp = 9; if (f.y <= f.y0 && f.t > 0.2) { f.st = 'go'; f.t = 0; } } else if (f.t > 2 && L < 6) { f.st = 'leap'; f.t = 0; f.vy = 8; sfx('boing'); } break; }
      case 'toast': { if (f.y <= f.y0) { sp = 0; if (f.t > 0.85) { f.t = 0; f.vy = 9.5; sfx('boing'); } } else sp = 5.4; break; }
      case 'pepper': { if (L < 5) { mvx = -ux; mvz = -uz; } else if (L < 7) sp = 0; if (f.t > 2.5 * DIFF[G.diff].rate) { f.t = 0; for (const o of [-0.3, 0, 0.3]) { const a = f.face + o; shoot({ k: 'puff', x: f.x, y: f.y + 0.9, z: f.z, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, r: 0.4, pink: 1, life: 1.8 }); } sfx('splat'); } break; }
      case 'mouse': { if (f.t > 1.5) { f.t = 0; f.dx = ux; f.dz = uz; } if (f.t < 0.55) { sp = 0; f.dx = ux; f.dz = uz; } else { mvx = f.dx ?? ux; mvz = f.dz ?? uz; f.face = Math.atan2(mvx, mvz); } break; }
      case 'soldier': { if (L < 6) sp = 0; if (f.t > 2.1 * DIFF[G.diff].rate) { f.t = 0; const a = Math.atan2(dx + p.vx * 0.3, dz + p.vz * 0.3); shoot({ k: 'drop', x: f.x, y: f.y + 1, z: f.z, vx: Math.sin(a) * 8.5, vz: Math.cos(a) * 8.5, r: 0.32, life: 2.4 }); sfx('hit'); } break; }
      case 'ghost': { f.y = f.y0 + 0.5 + Math.sin(f.t * 2 + f.sd) * 0.35; if (Math.sin(f.t * 0.9 + f.sd) < -0.4) sp = 0.6; break; }
      case 'twin': { const m = G.foes.find(o => o.id === f.mate); if (m && hyp(m.x - f.x, m.z - f.z) > 5) { mvx = (m.x - f.x) / 5; mvz = (m.z - f.z) / 5; } sp *= 0.7 + 0.5 * Math.sin(f.t * 4 + f.sd); break; }
      case 'horn': { sp = 0; if (f.t > 2.6 * DIFF[G.diff].rate) { f.t = 0; f.n++; const a0 = Math.atan2(dx, dz), n = 5; for (let j = 0; j < n; j++) { const a = a0 + (j - 2) * 0.3; shoot({ k: 'note', x: f.x, y: f.y + 0.9, z: f.z, vx: Math.sin(a) * 5.5, vz: Math.cos(a) * 5.5, r: 0.36, pink: j % 2 ? 1 : 0, life: 3.2 }); } sfx('note'); } break; }
      case 'shield': { if (f.t > 3.2 * DIFF[G.diff].rate) { f.t = 0; for (const o of [-0.22, 0, 0.22]) { const a = f.face + o; shoot({ k: 'drop', x: f.x, y: f.y + 0.9, z: f.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, r: 0.36, pink: 1, life: 3 }); } sfx('splat'); } if (L < 2) sp = 0; break; }
    }
    if (!(f.grab >= 0)) {
      f.x += mvx * sp * (f.hot || 1) * dt; f.z += mvz * sp * (f.hot || 1) * dt;
      for (const o of G.foes) if (o !== f && o.y - f.y < 1.5) { const ox = f.x - o.x, oz = f.z - o.z, od = hyp(ox, oz), m = d.r + FOES[o.k].r; if (od < m && od > 0.01) { f.x += ox / od * (m - od) * 0.3; f.z += oz / od * (m - od) * 0.3; } }
    }
    if (!d.fly && !(f.grab >= 0)) { f.y += f.vy * dt; f.vy -= 24 * dt; if (f.y <= f.y0) { f.y = f.y0; f.vy = 0; } }
    if (f.reg && !d.fly) { const ox = car ? car.cx : 0, oz = car ? car.cz : 0; f.x = clamp(f.x, ox + f.reg.x0 + d.r, ox + f.reg.x1 - d.r); f.z = clamp(f.z, oz + f.reg.z0 + d.r, oz + f.reg.z1 - d.r); }
  }
}
// My player against the enemies I see on my phone.
export function foeTouch(p) {
  if (p.down || G.st !== 'play') return;
  for (const f of G.foes) {
    if (f.st === 'in' || f.st === 'pop' || f.grab >= 0) continue; const d = FOES[f.k];
    if (hyp(p.x - f.x, p.z - f.z) > d.r + 0.38 || p.y > f.y + d.h || p.y + 1.4 < f.y) continue;
    if (f.k === 'clip') { if (f.st === 'leap' && p.inv <= 0 && p.held <= 0 && p.dashT <= 0) { p.held = 3.2; f.grab = p.id; req(p.id, 'clip', f.id); } continue; }
    if (p.vy < -3 && p.y > f.y + d.h * 0.45) { p.vy = 10; p.onG = false; p.inv = Math.max(p.inv, 0.25); VIEW.sfx('boing'); req(p.id, 'df', f.id, 3, 1); if (G.goal) G.goal.stomp++; continue; }
    const l = hyp(p.x - f.x, p.z - f.z) || 1; hurtMe(p, (p.x - f.x) / l, (p.z - f.z) / l);
  }
}
const find = id => G.foes.find(f => f.id === id);
R.clip = (who, id) => { const f = find(id); if (!f || G.foes.some(o => o.grab === who)) return; f.grab = who; pop('GOTCHA!', f.x, f.y + 2, f.z, 'red'); sfx('oops'); ev('banner', (who ? 'NIB, SHOOT IT OFF SMUDGE!' : 'SMUDGE, RUB IT OFF NIB!')); };
R.unclip = who => { const f = G.foes.find(o => o.grab === who); if (f) { f.grab = -1; f.st = 'go'; f.t = 0; } };
R.df = (who, id, n, stomp) => {
  const f = find(id); if (!f || f.st === 'in' || f.st === 'pop') return; const d = FOES[f.k], w = whoOf(f);
  if (f.sh > 0) { if (who === SMUDGE) { f.sh -= n; f.fl = 0.1; if (f.sh <= 0) { f.sh = 0; fx('rub', f.x, f.y + 1, f.z); sfx('plate'); pop('BARE! INK IT!', f.x, f.y + 3, f.z, 'gold'); } } else sfx('tink'); return; }
  if (w >= 0 && w !== who && !(stomp && f.k !== 'twin')) { sfx('tink'); return; }
  if (f.grab === who) return;
  f.hp -= n; f.fl = 0.1;
  if (f.hp <= 0) {
    if (f.k === 'twin') { const m = find(f.mate); if (m && m.st !== 'pop') { f.st = 'pop'; f.t = 0; sfx('poof'); pop((f.v ? 'NIB' : 'SMUDGE') + ', QUICK!', f.x, f.y + 2.4, f.z, 'gold'); return; } if (m) { G.foes.splice(G.foes.indexOf(m), 1); fx('star', m.x, m.y + 0.7, m.z); G.kills = (G.kills || 0) + 1; } }
    G.kills = (G.kills || 0) + 1; onKill.fn(f, who);
    G.foes.splice(G.foes.indexOf(f), 1); fx(who ? 'rub' : 'splat', f.x, f.y + 0.7, f.z); sfx('poof'); gainSup(d.pts * 0.35); if (G.rush) G.rush.score += d.pts * (1 + Math.floor(G.rush.wave / 3)) * (1 + perk(who, 'lucky'));
    if (f.grab >= 0) ev('free', f.grab, who);
    if (f.k === 'bomb' && G.puds.length < 6) ev('pud', f.x, f.y0, f.z);
  }
};
export const onKill = { fn() { } }; // power-up cards listen here
H.free = (who, by) => { G.p[who].held = 0; if (by !== who) VIEW.pop('SAVED!', G.p[who].x, G.p[who].y + 2, G.p[who].z, 'gold'); };
HITS.foe = { pos: t => { const f = find(t.id); return f && [f.x, f.y + FOES[f.k].h * 0.55, f.z]; }, hit: (who, t, n) => req(who, 'df', t.id, n || 1) };
export function foeTarget(p, range) {
  let best = null, bd = range;
  for (const f of G.foes) {
    if (f.st === 'in' || f.st === 'pop' || f.grab === p.id) continue; const w = whoOf(f);
    if (f.sh > 0 ? p.id !== SMUDGE : w >= 0 && w !== p.id) continue;
    let dd = hyp(p.x - f.x, p.z - f.z); if (Math.abs(p.y - f.y) > 7) continue; if (f.grab >= 0) dd -= 20;
    if (dd < bd) { bd = dd; best = f; }
  }
  return best && { k: 'foe', id: best.id };
}
const r1 = v => Math.round(v * 100) / 100;
export const snapFoes = () => G.foes.map(f => [f.id, KINDS.indexOf(f.k), r1(f.x), r1(f.y), r1(f.z), r1(f.face), f.st, f.hp, f.sh, f.fl > 0 ? 1 : 0, f.grab >= 0 ? f.grab : -1, f.ar === undefined ? 0 : 1, f.v]);
export function applyFoes(a) {
  G.foes = a.map(q => { const o = find(q[0]) || { id: q[0], k: KINDS[q[1]], x: q[2], y: q[3], z: q[4], face: q[5], sd: q[0], t: 0 }; o.nx = q[2]; o.ny = q[3]; o.nz = q[4]; o.nf = q[5]; o.st = q[6]; o.hp = q[7]; o.sh = q[8]; o.fl = q[9] ? 0.1 : 0; o.grab = q[10]; o.ar = q[11] ? 1 : undefined; o.v = q[12]; return o; });
}
export function clientFoes(dt) { for (const f of G.foes) { f.t += dt; const k = Math.min(1, dt * 14); f.x += (f.nx - f.x) * k; f.y += (f.ny - f.y) * k; f.z += (f.nz - f.z) * k; f.face += Math.atan2(Math.sin(f.nf - f.face), Math.cos(f.nf - f.face)) * k; } }
