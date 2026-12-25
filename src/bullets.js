// Enemy bullets. The host announces each one once, then both phones move it by the same
// formula, and each phone checks hits only for its own player.
import { G, H, R, HITS, VIEW, ev, req, hyp, clamp, hurtMe, SMUDGE } from './core.js';
const r2 = v => Math.round(v * 100) / 100;
export function shoot(b) { b.id = G.nid++; for (const k in b) if (typeof b[k] === 'number') b[k] = r2(b[k]); ev('bul', b); }
// Throw something high that lands at a marked spot after T seconds.
export function lobAt(x, y, z, tx, ty, tz, T, o) { shoot({ lob: 1, x, y, z, tx, ty, tz, T, life: T, ...o }); }
H.bul = b => { const q = { ...b, t: 0, sx: b.x, sy: b.y, sz: b.z }; G.bul.push(q); };
H.gone = (id, who) => { const i = G.bul.findIndex(b => b.id === id); if (i >= 0) { const b = G.bul[i]; VIEW.fx('rub', b.x, b.y, b.z); VIEW.sfx('erase'); G.bul.splice(i, 1); } };
R.kb = (who, id) => { if (G.bul.some(b => b.id === id)) { G.sup = Math.min(100, G.sup + 2.5); ev('gone', id, who); } };
H.pud = (x, y, z) => { G.puds.push({ x, y, z, t: 0 }); VIEW.fx('splash', x, y, z); };
R.wipe = (who, x, z) => ev('wiped', x, z);
H.wiped = (x, z) => { const i = G.puds.findIndex(u => hyp(u.x - x, u.z - z) < 0.3); if (i >= 0) { G.puds.splice(i, 1); VIEW.fx('rub', x, 0.3, z); } };
// The later bosses' things. step moves one, hit says whether it touches a player.
const fold = (v, a) => { const q = ((v + a) % (4 * a) + 4 * a) % (4 * a); return q < 2 * a ? q - a : 3 * a - q; }; // bounce between -a and a
const beam = (p, b, w, len) => { const dx = p.x - b.x, dz = p.z - b.z, c = Math.sin(b.ang), s = Math.cos(b.ang), al = dx * c + dz * s; return Math.abs(dx * s - dz * c) < w && al > 1 && al < len; };
export const BK = {
  lid: { step(b, t) { const a = t / b.life * Math.PI * 2; b.x = b.sx + Math.sin(a) * b.A * b.dir; b.z = b.sz + (1 - Math.cos(a)) / 2 * b.B; }, hit: (p, b) => b.t > 0.15 && hyp(p.x - b.x, p.z - b.z) < b.r + 0.25 && p.y < 1.25 },
  flame: { step() { }, hit: (p, b) => b.t > b.T0 && b.t < b.life - 0.25 && Math.abs(p.x - b.x) < b.r && Math.abs(p.z - b.z) < b.r && p.y < 1.7 },
  tea: { step(b, t) { b.ang = b.a0 + b.w * Math.max(0, t - 1); }, hit: (p, b) => b.t > 1 && b.t < b.life - 0.1 && p.y < 0.6 && beam(p, b, 0.7, 27) },
  marble: { step(b, t) { b.x = fold(b.sx + b.vx * t, 13.3); b.z = b.sz + b.vz * t; b.y = b.sy + Math.abs(Math.sin(t * 3.6)) * b.hop; }, hit: (p, b) => Math.hypot(p.x - b.x, p.y + 0.75 - b.y, p.z - b.z) < b.r + 0.5 },
  punch: { step(b, t) { const k = t - b.T0; b.e = k < 0 ? 0 : k < 0.22 ? k / 0.22 : k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.5); }, hit: (p, b) => b.e > 0.05 && Math.abs(p.x - b.x) < 1.35 && p.z < b.z + b.e * 21 + 0.7 && p.y < 2.1 },
  sweep: { step(b, t) { b.z = b.sz + b.vz * Math.max(0, t - b.T0); }, hit: (p, b) => b.t > b.T0 && Math.abs(p.z - b.z) < 0.6 && p.y < 0.95 }
};
export function stepBul(dt) {
  for (let i = G.bul.length - 1; i >= 0; i--) {
    const b = G.bul[i]; b.t += dt; const t = b.t;
    if (b.lob) {
      const k = t / b.T, up = (b.H || 6); b.x = b.sx + (b.tx - b.sx) * k; b.z = b.sz + (b.tz - b.sz) * k; b.y = b.sy + (b.ty - b.sy) * k + up * 4 * k * (1 - k);
      if (k >= 1) { G.bul.splice(i, 1); const dry = b.k === 'gear' || b.k === 'slice' || b.k === 'marble'; VIEW.fx(dry ? 'hit' : 'splash', b.tx, b.ty, b.tz); VIEW.sfx(dry ? 'tink' : 'splat'); if (b.pud) G.puds.push({ x: b.tx, y: b.ty, z: b.tz, t: 0 }); for (const p of G.p) if (p.own && hyp(p.x - b.tx, p.z - b.tz) < b.r + 0.75 && p.y < b.ty + 1.2) hurtMe(p, 0, 0.5); continue; }
    } else if (BK[b.k]) BK[b.k].step(b, t);
    else if (b.k === 'ring') { b.rad = b.spd * t + 1; }
    else if (b.k === 'bar') { b.ang = b.a0 + b.w * t * Math.min(1, t / 1.5); }
    else if (b.k === 'pend') { b.x = Math.sin(t * b.w + b.ph) * 13; }
    else { const s = b.amp ? Math.sin(t * b.fr + b.ph) * b.amp : 0, l = hyp(b.vx, b.vz) || 1; b.x = b.sx + b.vx * t + b.vz / l * s; b.z = b.sz + b.vz * t - b.vx / l * s; if (b.hop) b.y = b.sy + Math.abs(Math.sin(t * 4.5)) * b.hop; else if (b.y0 !== undefined) b.y = b.sy + (b.y0 - b.sy) * Math.min(1, t / 0.6); }
    if (t > b.life) G.bul.splice(i, 1);
  }
  for (let i = G.puds.length - 1; i >= 0; i--) { const u = G.puds[i]; u.t += dt; if (u.t > 5) G.puds.splice(i, 1); }
}
export function bulTouch(p) {
  if (p.down || G.st !== 'play') return;
  if (p.id === SMUDGE && p.dashT > 0) {
    for (const b of G.bul) if (b.pink && !b.dead && hyp(b.x - p.x, b.z - p.z) < b.r + 1.6 && Math.abs(b.y - p.y - 0.8) < 2) { b.dead = 1; req(p.id, 'kb', b.id); }
    for (const u of G.puds) if (!u.w && hyp(u.x - p.x, u.z - p.z) < 2) { u.w = 1; req(p.id, 'wipe', u.x, u.z); }
  }
  for (const b of G.bul) {
    let hit = false;
    if (b.lob) hit = Math.hypot(p.x - b.x, p.y + 0.75 - b.y, p.z - b.z) < b.r + 0.45;
    else if (BK[b.k]) hit = BK[b.k].hit(p, b);
    else if (b.k === 'ring') { const d = hyp(p.x - b.x, p.z - b.z); hit = Math.abs(d - b.rad) < 0.45 && p.y < b.y + 0.7 && b.t > 0.1; }
    else if (b.k === 'bar') { const dx = p.x - b.x, dz = p.z - b.z, c = Math.sin(b.ang), s = Math.cos(b.ang), al = dx * c + dz * s, pe = Math.abs(dx * s - dz * c); hit = b.t > 1 && pe < 0.6 && (b.dbl ? Math.abs(al) : al) > 1 && p.y < b.y + 0.55; }
    else if (b.k === 'pend') hit = b.t > 0.7 && hyp(p.x - b.x, (p.z - b.z) * 0.8) < 1.9 && p.y < b.y + 1.5;
    else hit = hyp(p.x - b.x, p.z - b.z) < b.r + 0.32 && p.y < b.y + b.r * 0.8 && p.y + 1.35 > b.y - b.r * 0.8;
    if (hit) hurtMe(p, 0, 0.6);
  }
  if (p.onG) for (const u of G.puds) if (u.t > 0.4 && Math.abs(p.y - u.y) < 0.3 && hyp(p.x - u.x, p.z - u.z) < 1.25) hurtMe(p, 0, 0.6);
}
HITS.bul = { pos: t => { const b = G.bul.find(q => q.id === t.id); return b && [b.x, b.y, b.z]; }, hit: (who, t) => req(who, 'kb', t.id) };
export function bulTarget(p, range) {
  if (p.id !== SMUDGE) return null; let best = null, bd = range; const o = G.p[0];
  for (const b of G.bul) if (b.pink) { const d = Math.min(hyp(b.x - p.x, b.z - p.z), hyp(b.x - o.x, b.z - o.z) + 1); if (d < bd) { bd = d; best = b; } }
  return best && { k: 'bul', id: best.id };
}
