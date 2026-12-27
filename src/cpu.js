// The computer-played partner for solo games. It plays either friend in every chapter.
// In puzzle levels it looks at where both players stand and what is switched on, and works
// out its next move from that each time it has its feet on the ground. It keeps no script, so
// it copes when you wander off, fall in, or swap friends halfway.
import { G, NETX, VIEW, req, clamp, hyp, groundAt, NIB, SMUDGE } from './core.js';
import { keyX, toyX, dotAt, VALVE } from './levels.js';
import { bossOn, LW } from './run.js';
import { BK } from './bullets.js';
import { botFly } from './fly.js';
import { botParty } from './party.js';
import { botCards } from './rush.js';
import { CUPX, SPOTZ } from './boss2.js';

const MEM = [{ id: -1, ep: -1 }, { id: -1, ep: -1 }]; let M = MEM[0]; // what each computer player remembers between steps
function reset(p) { Object.assign(M, { id: p.id, ep: G.epoch, t: 0, x: 0, z: 0, goal: null, best: -1e9, stuck: 0, rode: false, ab: false }); }

export function bot(p, dt) {
  M = MEM[p.id]; const q = G.p[1 - p.id]; if (G.st !== 'play') return { x: 0, z: 0, j: true };
  if (M.id !== p.id || M.ep !== G.epoch) reset(p);
  if (G.kind === 'run') return botRun(p, dt); if (G.kind === 'fly') return botFly(p, dt); if (G.party) return botParty(p, dt); if (G.rush && NETX.role !== 'client') botCards(p, dt);
  if (G.kind === 'adv') return botAdv(p, q, dt);
  return botFight(p, q, dt, 0, 12);
}

// ---------- Bosses, Doodle Rush and ambushes: keep moving, dodge, help a friend up ----------
function botFight(p, q, dt, zc, hw) {
  const inp = { x: 0, z: 0, j: true };
  if (G.supP[1 - p.id] > G.time - 2) req(p.id, 'super');
  M.t -= dt; if (M.t <= 0) { M.t = 0.8 + Math.random(); const s = p.id ? 1 : -1; M.x = clamp(q.x * 0.4 + s * (2 + Math.random() * 6), -hw, hw); M.z = zc + Math.random() * 9 - 3; }
  let gx = M.x - p.x, gz = M.z - p.z; const l = hyp(gx, gz); if (l > 1) { gx /= l; gz /= l; } else gx = gz = 0;
  if (q.down && !p.down) { gx = q.x - p.x; gz = q.z - p.z; const m = hyp(gx, gz) || 1; gx /= m; gz /= m; }
  const hd = G.rush && !q.down && p.hp < 3 && G.rush.hearts[0]; if (hd) { gx = hd.x - p.x; gz = hd.z - p.z; const m = hyp(gx, gz); if (m > 1) { gx /= m; gz /= m; } }
  const fl = G.boss && G.boss.fl; if (fl) { const d = G.L.el.filter(e => e.hid && e.on).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0]; if (d) { gx = d.x - p.x; gz = d.z - p.z; const m = hyp(gx, gz); if (m > 1) { gx /= m; gz /= m; } if (p.onG && p.y < 1 && m < 4.5) inp.jp = true; } }
  let ax = 0, az = 0; const sp = G.boss && G.boss.sp, to = (x, z) => { gx = x - p.x; gz = z - p.z; const m = hyp(gx, gz); if (m > 1) { gx /= m; gz /= m; } };
  if (sp && sp.k === 'boil') to(p.id ? VALVE[0] : -VALVE[0], VALVE[1]); if (sp && sp.k === 'cups' && sp.who !== p.id) { if (sp.t > 5) to(CUPX[sp.at], SPOTZ); else to(CUPX[1], 5); }
  if (G.L.holes) { // keep to the sheets of floor that are still there
    const S = G.L.el.filter(e => e.strip !== undefined), ok = e => e && e.on && !(e.warn > G.time), i = S.reduce((a, e, j) => Math.abs(e.x - p.x) < Math.abs(S[a].x - p.x) ? j : a, 0); let a = i, b = i;
    if (!ok(S[i])) { const n = [i - 1, i + 1].filter(j => ok(S[j])).sort((j, k) => Math.abs(S[j].x - p.x) - Math.abs(S[k].x - p.x))[0]; if (n !== undefined) { to(S[n].x, p.z); if (!S[i].on && p.onG) inp.jp = true; } } else { while (ok(S[a - 1])) a--; while (ok(S[b + 1])) b++; const lo = S[a].x - 2.1, hi = S[b].x + 2.1; if (p.x + gx < lo) gx = Math.max(gx, (lo - p.x) * 1.5); if (p.x + gx > hi) gx = Math.min(gx, (hi - p.x) * 1.5); M.lo = lo; M.hi = hi; }
  }
  for (const b of G.bul) {
    if (BK[b.k]) {
      const away = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d < r) { ax += dx / (d + 0.1) * (r - d) * 1.2; az += dz / (d + 0.1) * (r - d) * 1.2; } };
      if (b.k === 'lid' || b.k === 'marble') { const f = { ...b }; BK[b.k].step(f, b.t + 0.3); away(f.x, f.z, 3); } else if (b.k === 'flame') { if (b.t < b.life - 0.2 && Math.max(Math.abs(p.x - b.x), Math.abs(p.z - b.z)) < b.r + 1) away(b.x, b.z, 4.4); }
      else if (b.k === 'punch') { if (b.t < b.T0 + 0.9 && Math.abs(p.x - b.x) < 2.1) ax += (p.x >= b.x && b.x < 10 || b.x < -10 ? 1 : -1) * 2; }
      else if (b.k === 'sweep') { const g = (p.z - b.z) * Math.sign(b.vz); if (b.t > b.T0 - 0.05 && g > -0.2 && g < Math.abs(b.vz) * 0.2 + 0.5) inp.jp = true; }
      else if (b.k === 'tea') { const a = Math.atan2(p.x - b.x, p.z - b.z), df = (a - b.ang) * Math.sign(b.w), sw = Math.abs(b.w) * 0.26 + 0.9 / Math.max(2, hyp(p.x - b.x, p.z - b.z)); if (b.t > 0.9 && df > -0.1 && df < sw) inp.jp = true; }
      continue;
    }
    if (b.k === 'ring') { const d = hyp(p.x - b.x, p.z - b.z) - b.rad; if (d > 0 && d < b.spd * 0.22) inp.jp = true; }
    else if (b.k === 'bar') { const a = Math.atan2(p.x - b.x, p.z - b.z), pr = b.dbl ? Math.PI : Math.PI * 2, df = (((a - b.ang) % pr) + pr) % pr; if (b.t > 0.8 && df < b.w * 0.24) inp.jp = true; }
    else { const x = b.lob ? b.tx : b.x + (b.vx || 0) * 0.3, z = b.lob ? b.tz : b.z + (b.vz || 0) * 0.3, dx = p.x - x, dz = p.z - z, d = hyp(dx, dz), r = b.k === 'pend' ? 4 : 2.2; if (d < r) { ax += dx / (d + 0.1) * (r - d); az += dz / (d + 0.1) * (r - d); if (d < 1.2 && b.pink && p.id === SMUDGE) inp.sk = true; } }
  }
  for (const u of G.puds) { const dx = p.x - u.x, dz = p.z - u.z, d = hyp(dx, dz); if (d < 2) { ax += dx * 1.2; az += dz * 1.2; } }
  for (const f of G.foes) { const dx = p.x - f.x, dz = p.z - f.z, d = hyp(dx, dz); if (d < 3 && f.grab !== q.id) { ax += dx / (d + 0.1) * 1.4; az += dz / (d + 0.1) * 1.4; } }
  if (hyp(p.x - (M.ax ?? 99), p.z - M.az) > 2.5) { M.ax = p.x; M.az = p.z; M.at = 0; } else M.at += dt; // penned in a corner by doodles only my friend can hurt: jump out and run to them
  if (G.foes.length && !sp && M.at > 3) { to(q.x, q.z); ax = az = 0; inp.jp = inp.sk = true; if (M.at > 4) M.at = 0; }
  if (G.L.holes && M.lo !== undefined) { if (p.x < M.lo && ax < 0 || p.x > M.hi && ax > 0) ax = 0; }
  if (sp && (sp.k === 'boil' || sp.k === 'cups')) { ax *= 0.4; az *= 0.4; } inp.x = gx + ax * 1.6; inp.z = gz + az * 1.6; return inp;
}

// ---------- Escapes ----------
function botRun(p, dt) {
  const r = G.run, inp = {}, q = G.p[1 - p.id], cost = [0, 0, 0], near = [99, 99, 99], low = Math.max(8.5, r.sp * 0.62); let go = null; // go: the next thing I want to run into, as lanes
  for (let k = r.i0; k < r.ob.length; k++) {
    const o = r.ob[k], a = o.z - r.d, L = o.lane + 1; if (a > r.sp * 1.1) break; if (a < -0.5 || o.done || o.side >= 0 && o.side !== p.id || o.got && o.got[p.id]) continue;
    if (['crate', 'blob', 'slide', 'fall'].includes(o.t)) { if (a < low) { cost[L] += 30 - a; near[L] = Math.min(near[L], a); } }
    else if (o.t === 'roller' || o.t === 'hurdle' && o.lane === p.lane) { if (a > 0 && a < r.sp * 0.2) inp.jp = true; }
    else if (o.t === 'wall' && p.id === SMUDGE || o.t === 'gap' && p.id === NIB) { if (a < r.sp * 0.7) inp.sk = true; if (o.t === 'gap' && a < 3) inp.jp = true; }
    else if (o.t === 'doors') { if (!go) go = { a, l: [o.to[p.id]] }; }
    else if (['key', 'spring', 'duet'].includes(o.t)) { if (!go) go = { a, z: o.z, d: o.t === 'duet', l: [o.lane] }; else if (go.z === o.z) go.l.push(o.lane); }
  }
  let want = p.lane; const dist = (a, b) => Math.abs(a - p.lane) - Math.abs(b - p.lane), ls = go ? go.l.filter(l => near[l + 1] > go.a) : [];
  if (ls.length) want = (go.d && ls.length > 1 ? ls.filter(l => l !== q.lane) : ls).sort(dist)[0]; else if (cost[p.lane + 1] > 0) want = [0, -1, 1].sort((a, b) => cost[a + 1] - cost[b + 1] || dist(a, b))[0];
  if (want !== p.lane && Math.abs(p.rx - p.lane * LW) < 0.4) inp.lc = Math.sign(want - p.lane); if (bossOn() && Math.random() < dt * 4) inp.sk = true; return inp;
}

// ---------- Reading a puzzle level. d is distance walked forward, so d = -z. ----------
const sig = s => !!G.sig[s], id = n => G.L.el[G.L.id[n]];
const D = d => G.L.el.find(e => e.t === 'draw' && Math.abs(-(e.z + e.hd) - d) < 0.1), W = d => G.L.el.find(e => e.t === 'wall' && Math.abs(-e.z - 0.6 - d) < 0.1);
const up = s => G.L.el.every(e => e.t !== 'mov' || e.when !== s || e.st === 'door' || e.v > 0.98); // bridges fully out
const shut = w => w.on || w.rem < 1.2; // solid, or about to grow back
const inked = e => e.on && e.rem > 2.6;
const plate = s => G.L.el.find(e => e.t === 'plate' && e.sig === s);
const lift = (s, x) => G.L.el.find(e => e.t === 'mov' && e.when === s && e.x === x);
const riding = (q, e) => q.onG && q.gid === e.i || Math.abs(-q.z + e.cz) < e.hd - 0.1 && Math.abs(q.x - e.cx) < e.hw && q.y > e.top - 0.6 && q.y < e.top + 2.5;

// Two-player pieces that need timing
function stomp(p, q, s, x, d) { // spring the catapult once my friend is standing on it
  const P = plate(s), on = q.onG && hyp(q.x - x, q.z + d) < 1.2, go = on && G.time % 3 < 1.6; return go ? [P.x, -P.z] : [P.x, -P.z + (d > 150 ? -2.4 : -3)];
}
function spin(s, q, done) { // bring the seat to my friend, wait for them, then carry them over
  const P = plate(s), e = G.L.el.find(o => o.t === 'orb' && o.when === s), d = -q.z, T = Math.PI * 2, c = P.x;
  if (d > done || d < -e.z - e.rad - e.r - 4) return null;
  const aboard = d > -e.z - e.rad - 0.4 || q.gid === e.i && hyp(q.x - e.cx, q.z - e.cz) < 1.7, w = Math.abs(e.w0 || 0), left = (((aboard ? Math.PI : 0) - e.a0 - e.v) * Math.sign(e.w) % T + T) % T;
  // w * w / 6 is how far it coasts once I step off, and stepping off takes a moment
  return left > w * w / 6 + w * 0.12 && left < T - 0.25 ? [c, -P.z + 0.9] : [c, -P.z + 1.6];
}
function ride(p, x) { // cross on the record's seat
  const e = G.L.el.find(o => o.t === 'orb' && o.x === x);
  if (p.gid === e.i) return e.cz < e.z - 4.5 ? [x, -e.z + 9.6] : [e.cx, -e.cz];
  return e.cz > e.z + 4.3 && Math.abs(e.cx - e.x) < 1.6 ? [e.cx, -e.cz] : [x, -e.z - 7.7];
}
function tune(p, n) { // hop on the keys in order, stepping back between notes
  const e = id(n), k = e.seq[e.prog], x = keyX(e, k), back = e.z + 1.9;
  if (e.stepOn >= 0 && e.stepOn !== k || Math.abs(p.x - x) > 0.45) return [p.z < back - 0.3 ? p.x : x, -back - (p.z < back - 0.3 ? 0.4 : 0)];
  return [x, -e.z];
}
const dial = p => { const e = id('dl'); return [p.id ? 7 : -7, e.val[p.id] === e.tgt[p.id] ? 75 : 72]; };
function stones(p, d, list, stay) { // hop across fading ink. stay: where to wait and until when
  for (const s of list) {
    const e = D(s), far = -(e.z - e.hd), mid = -e.z; if (d > far - 0.1) continue;
    if (d > s - 0.1) { const w = stay && stay[s]; if (w && !w[1]()) return [5.6, w[0]]; continue; }
    return inked(e) ? [e.x, mid] : null; // null: wait where I am until it is drawn
  }
  return undefined;
}

// What to do next, one function for each friend in each level. Gives [x, d], or null to wait.
const NEXT = [
  [(p, q, d, hd) => {
    if (d < 42 && id('w1').on) return [-7, 37.5];
    if (d < 51.5) return up('p1') && sig('p1') || d < 49 ? [-7, up('p1') && sig('p1') ? 72 : 50] : null;
    if (d < 84 && !sig('p2')) return p.y < -1 ? null : [-7, 72];
    if (d < 109) { // keep the stones inked, walking level with my friend
      const w = [92, 104].find(k => d < k + 1 && shut(W(k)));
      const to = Math.min(hd > 107 ? 113 : hd > 100 ? 107.5 : clamp(hd + 1.5, 86.5, 101), w ? w - 1.8 : 999); return [-5, to];
    }
    if (d < 130) return [-7, 133];
    if (p.y < 6.5 && d < 157) return hd > 143 || q.y > 3 ? (sig('p4') && up('p4') ? [-7, 154] : [-7, 139]) : stomp(p, q, 'p3', 7, 137);
    return sig('fin') ? [0, 176] : [-6, 165];
  }, (p, q, d, hd) => {
    if (d < 24) return id('b1').on ? [7, 45] : [7, 22.5];
    if (d < 47 && id('w1').on) return [7, 45];
    if (d < 60 && !(sig('p2') && up('p2'))) return [7, 56];
    if (d < 78) return p.y < -1 ? null : [7, 84.5];
    if (d < 109) { const s = stones(p, d, [88, 95, 102], { 95: [95.7, () => hd > 93.6], 102: [104, () => hd > 105.7] }); return s === undefined ? [7, 113] : s || (d < 88 ? [5.6, 85.4] : null); }
    if (d < 130) return [7, 133];
    if (p.y < 6.5 && d < 157) return [7, 137];
    if (!sig('p4')) return [7, 152];
    return sig('fin') ? [0, 176] : [6, 165];
  }],
  [(p, q, d, hd) => {
    if (d < 14 && p.y < 3) return [-4, 11];
    if (d < 24) return [-7, 26];
    if (d < 36.2 && !sig('k1')) return hd > 22 ? tune(p, 'k1') : [-7, 27];
    if (d < 37) return sig('k2') ? [-7, 42] : [-7, 34.4];
    if (d < 64) return ride(p, -7);
    if (d < 73 && hd < 64) return spin('r2', q, 64) || [-7, 68.7];
    if (d < 97 && id('w2').on) { // stand clear of the metronomes, close enough to ink the next step
      const S = [76, 81, 87, 92.7], n = hd < 77 ? 0 : hd < 83.5 ? 1 : hd < 90 ? 2 : 3, at = S.findIndex(s => Math.abs(s - d) < 0.8); return [-7, at === n + 1 ? S[at] : S[n]];
    }
    if (d < 124) return [-7, 131];
    if (d < 137 && !sig('k3')) return tune(p, 'k3');
    if (d < 147 && !sig('duet')) return [-7, 143.5];
    if (p.y < 11) return [-7, 153];
    return sig('c2') ? [0, 183] : [-7, 169.5];
  }, (p, q, d, hd) => {
    if (d < 14 && p.y < 3) return [4, 11];
    if (d < 24) return [7, 26];
    if (d < 36.5) return sig('k1') ? [7, 39.5] : [7, 33.6];
    if (d < 46 && !sig('k2')) return tune(p, 'k2');
    if (d < 53 && hd < 64) return spin('r1', q, 64) || [7, 45.8];
    if (d < 64) return hd < 60 ? [7, 46.5] : ride(p, 7);
    if (d < 100) { const s = stones(p, d, [78, 84.5, 91], { 91: [93, () => !id('w2').on] }); return s === undefined ? [7, 106] : s || (d < 77 ? [7, 74.6] : null); }
    if (d < 124) return [7, 131];
    if (d < 137 && !sig('k4')) return tune(p, 'k4');
    if (d < 147 && !sig('duet')) return [7, 143.5];
    if (p.y < 11) return sig('c2') ? (p.y > 9 ? [7, 162] : [7, 155]) : hd > 158 || q.y > 8 ? [7, 149] : stomp(p, q, 'c1', -7, 153);
    return [0, 183];
  }],
  [(p, q, d, hd) => {
    if (d < 34) return gears(p, d);
    if (d < 59 && p.y < 12.8) {
      if (hd > 59.3 && q.y > 12) { const e = lift('s1', -7); return p.gid === e.i ? [-7, 56.7] : e.v < 0.03 ? [-7, 56.7] : [-7, 52.5]; }
      return riding(q, lift('n1', 7)) ? [-7, 47.5] : [-7, 50.4];
    }
    if (d < 82.8) return sig('dl') ? [-7, up('dl') ? 98 : 81.5] : hd > 58 && q.y > 12 ? dial(p) : [-7, 75];
    if (d < 97) return [-7, 98];
    if (d < 102.4) return sig('j1') ? [-7, 105.5] : [-7, 100];
    if (d < 110.4) return sig('j2') && sig('j3') ? [-7, 114] : [-7, 105.5];
    if (d < 120.4) return sig('j4') && sig('j5') ? [-7, 124.5] : [-7, 114];
    if (d < 127) return sig('j6') ? [-5, 134] : [-7, 124.5];
    if (d < 153) return [-6, 156];
    if (d < 180 && !sig('z1')) return [-4.7, 165];
    if (d < 191) return up('z1') || d > 181 ? [-7, 193] : [-7, 165.6];
    return sig('fin') ? [0, 207] : [-8, 197];
  }, (p, q, d, hd) => {
    if (d < 34) return gears(p, d);
    if (d < 59 && p.y < 12.8) { const e = lift('n1', 7); return p.gid === e.i || e.v < 0.03 ? [7, 56.7] : [7, 52.5]; }
    if (d < 70 && hd < 59.3) return riding(q, lift('s1', -7)) ? [7, 62] : [7, 65];
    if (d < 82.8) return sig('dl') ? [7, up('dl') ? 99 : 81.5] : dial(p);
    if (d < 102.4) return sig('j1') && sig('j2') ? [7, 107] : [7, 99];
    if (d < 112.4) return sig('j3') && sig('j4') ? [7, 117] : [7, 107];
    if (d < 122.4) return sig('j5') && sig('j6') ? [5, 134] : [7, 117];
    if (d < 153) return [6, 158.6];
    if (d < 178.6) { const s = stones(p, d, [161.6, 167.4, 173.2]); return s === undefined ? [7, 182] : s || (d < 160 ? [7, 158.7] : null); }
    if (!sig('z1')) return [7, 182];
    return sig('fin') ? [0, 207] : [8, 197];
  }],
  // --- the kitchen
  [(p, q, d, hd) => {
    if (d < 43.5) return [-6.2, 45.5];
    if (d < 51.6) return gasOff('g1') ? [-7, 60] : [-7, 50];
    if (d < 64.4) return d < 57.2 || hd < 60.4 ? [-7, 60] : gasOff('g3') ? [-7, 73] : [-7, 63];
    if (d < 74.9) return d < 70.2 || hd < 73.4 ? [-7, 73] : [-7, 77.2];
    if (d < 82.5 && p.y < 7) { const w = id('ck'); return p.y > 1.2 || !w.on && w.rem > 2.6 ? [-7, 80] : [-7, 77.2]; }
    if (d < 90 && q.y < 5 && hd < 83) return [-5.5, 85]; // stay near, to ink the pipe again
    if (d < 100 && !sig('soup')) return p.y < 6.5 ? [-7, 86] : cook(p);
    if (d < 107.4) return beltOn('c1') ? [-7, 128] : [-7, 105.6];
    if (d < 130 && hd < 124.4) return [-7, 128];
    if (d < 140.2) return id('wk').on ? [-7, 138] : [-7, 147];
    if (d < 160) return [-6, 165];
    if (d < 186) return [-4, 190];
    return p.y < 14 ? [-4, 190] : [0, 213];
  }, (p, q, d, hd) => {
    if (d < 43.5) return [6.2, 45.5];
    if (d < 54.6) return hd < 57.4 ? [7, 48] : gasOff('g2') ? [7, 63.5] : [7, 53.2];
    if (d < 67.4) return d < 60.2 || hd < 70.4 ? [7, 63.5] : gasOff('g4') ? [7, 76] : [7, 66.3];
    if (d < 73.4) return [7, 76];
    if (d < 82.5 && p.y < 7) return p.y > 1.2 || inked(id('pi')) ? [7, 80] : [7, 76];
    if (d < 90 && q.y < 5 && hd < 83) return [5.5, 85];
    if (d < 100 && !sig('soup')) return p.y < 6.5 ? [7, 86] : cook(p);
    if (d < 107.4) return hd < 124.4 ? [7, 105] : beltOn('c2') ? [7, 128] : [7, 106.6];
    if (d < 138.2) return inked(id('bk')) || d > 137.6 ? [7, 146] : [7, 136];
    if (d < 160) return [6, 165];
    if (d < 186) return [4, 190];
    return p.y < 14 ? [4, 190] : [0, 213];
  }],
  // --- the attic
  [(p, q, d, hd) => {
    if (d < 62) for (const [a, w, sw] of [[22.3, 20.4, 0], [38.4, 36.6, 33], [54.4, 52.6, 49]]) if (d < a) return sw && hd < a - 8 ? flick(p, 1, -7, sw) : !sig('dark') ? [-7, a + 12] : [-7, w];
    if (hd < 62.6) return flick(p, 1, -7, 66);
    if (d < 90.4) return ferry(p, id('pa'), 72, 93);
    if (hd < 90.4 && !sig('sb')) return pilot(p, q, id('pb'), [[9, 78.4], [9, 81.4], [5, 83.6], [5, 86], [7, 88]]);
    return toys(p, q, d, hd, 'sa', 'sb', -7);
  }, (p, q, d, hd) => {
    if (d < 62) for (const [a, w, sw] of [[22.3, 20.4, 0], [38.4, 36.6, 33], [54.4, 52.6, 49]]) if (d < a) return sw && hd < a + 7.8 ? flick(p, 0, 7, sw) : sig('dark') ? [7, a + 12] : [7, w];
    if (hd < 90.4) return pilot(p, q, id('pa'), [[-9, 78], [-9, 84], [-7, 88]]);
    if (d < 90.4) return ferry(p, id('pb'), 72, 93);
    return toys(p, q, d, hd, 'sb', 'sa', 7);
  }],
  // --- the blank page
  [(p, q, d, hd) => page6(p, q, d, hd, -1), (p, q, d, hd) => page6(p, q, d, hd, 1)]];
// Step on the light switch until it is as my partner needs it (1 dark, 0 light), then stand clear
function flick(p, want, x, d) { return !!G.sig.dark === !!want || hyp(p.x - x, p.z + d) < 1.4 ? [x, d - 2.4] : [x, d]; }
function ferry(p, e, wait, end) { // ride the stage my partner is steering
  if (p.gid === e.i) return -e.cz > e.d1 - 0.5 ? [e.x, end] : [e.cx, -e.cz]; return -e.cz < e.d0 + 1.2 && Math.abs(e.cx - e.x) < 2.6 ? [e.cx, -e.cz] : [e.x, wait];
}
function pilot(p, q, e, route) { // walk on the mat so that my partner's stage goes round the springs. Hold it still until they have landed
  if (q.gid === e.i || Math.abs(q.y - e.top) < 0.1 && Math.abs(q.x - e.cx) < e.hw + 0.3 && Math.abs(q.z - e.cz) < e.hd + 0.3) M.ab = true; else if (q.onG || q.y < e.top - 1) M.ab = false; const on = M.ab; M.leg = on ? M.leg || 0 : 0; let w = [e.x, e.d0]; if (on) { while (M.leg < route.length - 1 && hyp(e.cx - route[M.leg][0], -e.cz - route[M.leg][1]) < 0.7) M.leg++; w = route[M.leg]; }
  return [e.px + ((w[0] - e.x0) / (e.x1 - e.x0) * 2 - 1) * e.ps, e.pd + ((w[1] - e.d0) / (e.d1 - e.d0) * 2 - 1) * e.ps];
}
function toys(p, q, d, hd, mine, his, x) { // find the wanted toys, then the train, then out
  if (d < 112) { const e = id(mine); if (d < 99) return [x, 101]; if (sig(mine)) return sig(his) ? [x, 117] : [x, 108.6]; const k = toyX(e, e.want[e.rd]), back = -e.z - 2.2; return e.stepOn >= 0 || Math.abs(p.x - k) > 0.3 ? [d > back + 0.4 ? p.x : k, back] : [k, -e.z]; }
  const t = id('tr'), s = Math.sign(x); if (d > 179.6) return d < 201 ? [s * 3, sig('a5') ? 204 : 186] : [0, 208]; if (t.v > t.d1 - t.d0 - 0.1) return [s * 3, 184]; if (p.gid === t.i || d > 123.4) return [s * 2.5, -t.cz]; return [s * 3, 126];
}
function page6(p, q, d, hd, s) {
  const x = s * 7, side = s * 2.4;
  if (d < 40.8) return [x, [16.6, 20.9, 26.3, 31.7, 37.1, 42.8].find(k => k > Math.min(d, hd) + 0.8) || 42.8]; // one stone at a time, side by side
  if (d < 60.4) { const m = s < 0 ? 'da' : 'db', o = s < 0 ? 'db' : 'da', e = id(m); if (hd < 40.6) return null; if (sig(m)) return sig(o) ? [x, 66] : [x, 57.6]; const [dx, dz] = dotAt(e, e.seq[e.prog]); return e.fired && e.stepOn === e.seq[e.prog] ? [e.x, -e.z + 3.6] : [dx, -dz]; }
  if (d < 81) return [side, sig('a6') ? 86 : 72]; if (d < 87.4 && hd < 82.6) return [side, 85];
  for (const [g, w, a, b2] of [['c1', 102.6, 0, 112], ['c2', 114.4, 0, 119.6], ['c3', 121.6, -3.4, 124.6], ['c4', 125.6, 3.4, 128.4], ['c5', 135.4, 0, 139.6], ['c6', 141.4, 0, 151]]) { if (d > (g === 'c3' || g === 'c4' ? w + 1 : w + 1.4)) continue; const e = id(g); return e.t === 'wall' ? e.on ? [side, w] : [side, b2] : e.on ? [a || side, b2] : [a && g === 'c4' ? -3.4 : side, w - (g === 'c4' ? 1 : 0)]; }
  if (d < 164.6) return d < 157 && hd < d - 3 ? null : [side, 166]; if (d < 172 && id('c7').on) return [side, 166.4];
  if (d < 186) return sig('ink') ? [0, 195] : [s * 6, 184]; return [0, 195];
}
const gasOff = s => sig(s) && G.L.el.every(e => e.t !== 'fire' || e.off !== s || e.k < 0.3), beltOn = s => sig(s) && G.L.el.every(e => e.t !== 'belt' || e.when !== s || e.bv > 3);
function cook(p) { // my turn at the pot, or stand back
  const s = id('soup'), e = G.L.el.find(o => o.t === 'bins' && o.who === p.id), n = s.seq[s.prog], mine = n && n[0] === p.id, back = e.z + 2, x = keyX(e, mine ? n[1] : 1.5);
  if (!mine || e.stepOn >= 0 || Math.abs(p.x - x) > 0.4) return [p.z < back - 0.4 ? p.x : x, -back]; return [x, -e.z];
}
// Jump anything rolling this way
function hop(p, inp) {
  for (const e of G.L.el) if (e.t === 'roll' && e.pk > 0.5 && Math.abs(p.x - e.x) < e.w / 2 + 0.3 && Math.abs(p.y - e.top) < 1.4) { const v = (e.d1 - e.d0) / e.per, a = p.z - e.pz; if (a > -0.3 && a < (v - p.vz) * 0.24 + 0.5) inp.jp = true; }
  return inp;
}
function gears(p, d) { const e = G.L.el[p.gid], g = G.L.el.filter(o => o.t === 'gear'), k = e && e.t === 'gear' ? g.indexOf(e) : -1; return k === 2 || d > 33 ? [p.id ? 4 : -4, 37] : [g[k + 1].x, -g[k + 1].z]; }

// Walk there: jump gaps and steps, wait for metronomes, never overshoot.
function walk(p, g, inp) {
  const dx = g[0] - p.x, dz = -g[1] - p.z, d = hyp(dx, dz); if (d < 0.25) return inp;
  const k = Math.min(1, d / 1.2) / d; inp.x = dx * k; inp.z = dz * k; const ux = dx / d, uz = dz / d;
  if (G.L.el.some(e => e.t === 'pend' && Math.abs(e.x - p.x) < 5 && (p.z - e.z) * -Math.sign(uz) > 0.8 && (p.z - e.z) * -Math.sign(uz) < 2.6 && Math.abs(-g[1] - e.z) < 60 && (e.z - p.z) * (e.z + g[1]) < 0 && Math.abs(Math.sin((G.time + 0.33) / e.per * 6.283 + e.ph)) < 0.62)) { inp.x = inp.z = 0; return inp; }
  if (p.onG && d > 1) {
    const low = groundAt(p.x + ux * 0.7, p.y + 0.3, p.z + uz * 0.7) < p.y - 0.8, step = G.L.solid.some(e => e.on && e.t !== 'wall' && e.st !== 'door' && e.top > p.y + 0.45 && e.top < p.y + 2.5 && Math.abs(p.x + ux * 1.3 - e.cx) < e.hw && Math.abs(p.z + uz * 1.3 - e.cz) < e.hd);
    if (low || step) inp.jp = true;
  }
  return inp;
}
const split = p => G.L.split.some(([a, b]) => -p.z > a && -p.z < b);
function botAdv(p, q, dt) {
  const L = G.L, inp = { x: 0, z: 0, j: true, at: true }, d = -p.z, hd = -q.z;
  if (p.down) return walk(p, [q.x, hd], inp);
  if (p.fly) return inp;
  // my friend is well past me and I can't follow: catch up at their checkpoint
  if (d > M.best + 0.5 || q.cp <= p.cp || hd < d + 10) { M.best = d; M.stuck = 0; } else if ((M.stuck += dt) > 14) { p.cp = q.cp; L.respawn(p); VIEW.fx('star', p.x, p.y + 1, p.z); VIEW.pop('WAIT FOR ME!', p.x, p.y + 2, p.z, 'cream'); M.best = -1e9; M.stuck = 0; M.goal = null; return inp; }
  const a = L.arenas.find(o => !o.done && !sig(o.sig) && d > o.d0 - 1 && d < o.d1 + 1);
  if (a) {
    if (a.wave >= 0 || G.foes.some(f => f.ar !== undefined)) return botFight(p, q, dt, -(a.d0 + a.d1) / 2 - 1, a.w / 2 - 2);
    return walk(p, [p.id ? 5 : -5, a.d0 + 4], inp);
  }
  const tr = L.el[p.gid]; if (tr && tr.t === 'train' && tr.v > 0.5 && tr.v < tr.d1 - tr.d0 - 0.2 && G.foes.length) { // fighting on the train: keep off the edges
    const f = botFight(p, q, dt, tr.cz - 1.5, 2.6), ex = p.x - tr.cx, ez = p.z - tr.cz; if (Math.abs(ex) > 2.9) f.x = -Math.sign(ex); if (Math.abs(ez) > 4.2) f.z = -Math.sign(ez); f.at = true; if (p.onG && Math.abs(ex) < 3.2) return f; if (!p.onG) return { ...f, x: -ex * 0.4, z: -ez * 0.3 }; return f;
  }
  if (q.down && !split(p) && !split(q) && Math.abs(hd - d) < 14 && Math.abs(q.y - p.y) < 3) return walk(p, [q.x, hd], inp);
  if (p.onG || !M.goal || p.vy < -18 || G.time - (p.lift || -9) < 0.1) {
    let g = NEXT[L.world][p.id](p, q, d, hd);
    // don't race off without my friend
    const on = L.el[p.gid]; if (g && g[1] > d && d > hd + 24 && on && on.t === 'box') g = null;
    M.goal = g;
  } else if (L.world === 1 && p.y > 9 && d < 158 && d > 150 || L.world === 1 && d < 14 && p.y > 3) M.goal = NEXT[1][p.id](p, q, d, hd); // riding a drum up
  return hop(p, M.goal ? walk(p, M.goal, inp) : inp);
}

// ---------- What the partner tells you: clues that sit on their side ----------
const SHAPE = ['red circle', 'gold star', 'blue square', 'green triangle'], FOODS = ['tomato', 'carrot', 'fish', 'mushroom'], DOTAT = ['near left', 'near middle', 'near right', 'middle left', 'centre', 'middle right', 'far left', 'far middle', 'far right'];
export function cpuSays(i) {
  if (NETX.role !== 'local' || G.kind !== 'adv' || !G.L) return '';
  const p = G.p[i], who = i ? 'Nib' : 'Smudge';
  for (const e of G.L.el) {
    if (e.t === 'keys' && e.who === i && !sig(e.sig) && Math.abs(p.z - e.z) < 6 && Math.abs(p.y - e.top) < 4) return `${who} reads your tune: ${e.seq.slice(e.prog).map(k => SHAPE[k]).join(', ')}.`;
    if (e.t === 'dial' && !sig(e.sig) && p.y > e.y - 6 && -p.z > 64 && -p.z < 84) return e.val[i] === e.tgt[i] ? `That's it! Step off the button and leave your hand at ${e.tgt[i] % 12 || 12}.` : `${who} says: hold your button until the ${i ? 'LONG' : 'SHORT'} hand points at ${e.tgt[i] % 12 || 12}, then step off.`;
  }
  const near2 = (e, r = 8) => Math.abs(p.z - e.z) < r && Math.abs(p.y - (e.top ?? e.y)) < 6;
  for (const e of G.L.el) if (!sig(e.sig)) {
    if (e.t === 'soup' && near2(e, 12)) { const q = e.seq[e.prog]; return !q ? '' : q[0] === i ? `${who} says: now YOU throw in the ${FOODS[q[1]]}.` : `${who} throws the next one in. Wait for your turn.`; }
    if (e.t === 'shelf' && e.who === i && near2(e)) return `${who} says: it is toy number ${e.want[e.rd] + 1} from the left.`;
    if (e.t === 'dots' && e.who === i && near2(e, 10)) return `${who} says: now the ${DOTAT[e.seq[e.prog]]} dot.`;
    if ((e.t === 'shelf' || e.t === 'dots') && e.who !== i && near2(e, 10)) return `${who} is working out the picture on your board. Hang on!`;
  }
  // the partner's own tune: they can work it out from the board on your side
  for (const e of G.L.el) if (e.t === 'keys' && e.who !== i && !sig(e.sig) && -p.z > -e.z - 8 && Math.abs(p.z - e.z) < 8 && Math.abs(p.y - e.top) < 4) return `${who} is playing the tune on your board. Hang on for the door!`;
  return '';
}
