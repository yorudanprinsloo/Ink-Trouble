// Scripted walkthroughs of the three co-op levels, one plan for each player.
export function walkthrough(G) {
const hyp = Math.hypot, keyX = (e, k) => e.x + (k - 1.5) * 1.95;
const groundAt = (x, y, z) => { let b = -99; for (const s of G.L.solid.concat(G.pads)) if (s.on && s.top <= y + 0.5 && s.top > b && (s.cyl ? hyp(x - s.cx, z - s.cz) < s.hw + 0.2 : Math.abs(x - s.cx) < s.hw + 0.2 && Math.abs(z - s.cz) < s.hd + 0.2)) b = s.top; return b; };
const N = 0, S = 1, sig = s => () => !!G.sig[s], id = n => G.L.el[G.L.id[n]];
const go = (x, d, o) => ({ x, d, ...o });
const near = (i, x, d, r = 1.5) => () => hyp(G.p[i].x - x, G.p[i].z + d) < r;
const past = (i, d) => () => -G.p[i].z > d && G.p[i].onG;
const hi = (i, y) => () => G.p[i].y >= y;
const keys = (n, back) => ({ keys: n, back });
const PLANS = [
  [[go(-6, 12), go(-7, 26), go(-7, 37, { at: 1 }), go(-7, 50, { when: () => !id('w1').on }), go(-7, 72, { when: () => id('p1x') === undefined && G.sig.p1 && G.L.el.find(e => e.when === 'p1').v > 0.98 }), go(-7, 90, { at: 1 }), go(-7, 101, { at: 1, open: 92 }), go(-7, 112, { at: 1, open: 104 }), go(-5, 118, { at: 1 }), go(-7, 133, { when: sig('a1') }), go(-7, 137, { when: near(S, 7, 137, 1.2), pulse: 1, until: hi(S, 3) }), go(-7, 153, { when: () => G.L.el.filter(e => e.when === 'p4').every(e => e.v > 0.98) }), go(-6, 165), go(0, 176, { when: sig('fin') })],
   [go(6, 12), go(7, 22), go(7, 43, { when: () => id('b1').on }), go(7, 45, { at: 1, until: () => !id('w1').on }), go(7, 56), go(7, 80, { when: () => G.sig.p2 && G.L.el.find(e => e.when === 'p2').v > 0.98 }), go(7, 90, { draw: 88, at: 1 }), go(7, 97, { draw: 95, at: 1 }), go(7, 104, { draw: 102, at: 1, until: () => -G.p[0].z > 105.5 }), go(5, 118, { at: 1 }), go(7, 133, { when: sig('a1') }), go(7, 137, { until: past(S, 145) }), go(7, 152), go(6, 165), go(0, 176, { when: sig('fin') })]],
  [[go(-4, 11, { until: hi(N, 3) }), go(-4, 17), go(-7, 26), keys('k1', 27), go(-7, 42, { when: sig('k2') }), go(-7, 48), { orb: -7, d: 65 }, go(-7, 67, { until: past(S, 64) }), go(-7, 76), go(-7, 93, { at: 1, until: () => !id('w2').on }), go(-5, 106, { at: 1 }), go(-5, 112, { until: sig('a2') }), go(-7, 131), keys('k3', 133), go(-7, 153, { when: sig('duet'), until: past(N, 160) }), go(-7, 169.5), go(0, 183)],
   [go(4, 11, { until: hi(S, 3) }), go(4, 17), go(7, 26), go(7, 38, { when: sig('k1') }), keys('k2', 39), go(7, 47.5, { until: past(N, 63.9) }), go(7, 49.8), { orb: 7, d: 65 }, go(7, 74), go(7, 80, { draw: 78 }), go(7, 86.5, { draw: 84.5, at: 1 }), go(7, 93, { draw: 91, at: 1, until: () => !id('w2').on }), go(5, 106, { at: 1 }), go(5, 112, { until: sig('a2') }), go(7, 131), keys('k4', 133), go(7, 151, { when: near(N, -7, 153, 1.2), pulse: 1, until: hi(N, 8) }), go(7, 155, { when: sig('c2'), until: hi(S, 10) }), go(7, 162), go(0, 183)]],
  [[go(0, 14), go(5, 22), go(-1, 28), go(-3, 37), go(-7, 47.5, { when: near(S, 7, 56.7, 1), until: past(S, 59) }), go(-7, 56.7, { until: hi(N, 12.95) }), go(-7, 61), { dial: 0 }, go(-7, 76), go(-7, 98, { when: () => G.L.el.filter(e => e.when === 'dl').every(e => e.v > 0.98) }), go(-7, 105.5, { when: sig('j1') }), go(-7, 114, { when: sig('j3') }), go(-7, 124.5, { when: sig('j5') }), go(-5, 136, { at: 1 }), go(-5, 140, { until: sig('a3') }), go(-6, 160), go(-6, 165, { at: 1, until: sig('z1') }), go(-7, 185, { when: () => G.L.el.filter(e => e.when === 'z1').every(e => e.v > 0.98) }), go(-8, 197), go(0, 207, { when: sig('fin') })],
   [{ wait: () => -G.p[0].z > 34 }, go(0, 14), go(5, 22), go(-1, 28), go(3, 37), go(7, 56.7, { until: hi(S, 12.95) }), go(7, 65), go(7, 62, { when: near(N, -7, 56.7, 1), until: past(N, 59) }), { dial: 1 }, go(7, 76), go(7, 99, { when: () => G.L.el.filter(e => e.when === 'dl').every(e => e.v > 0.98) }), go(7, 107, { when: sig('j2') }), go(7, 117, { when: sig('j4') }), go(7, 126, { when: sig('j6') }), go(5, 136, { at: 1 }), go(5, 140, { until: sig('a3') }), go(6, 158.7), go(7, 163.6, { draw: 161.6 }), go(7, 169.4, { draw: 167.4 }), go(7, 175.2, { draw: 173.2 }), go(7, 182), go(8, 197), go(0, 207, { when: sig('fin') })]]];
function drive(p, q) {
  const inp = { x: 0, z: 0, j: true, at: false }; let s = q[0]; if (!s) return inp;
  if (p.down) { s = { x: G.p[1 - p.id].x, d: -G.p[1 - p.id].z }; }
  if (s.dial !== undefined) { const e = id('dl'); if (G.sig.dl) { q.shift(); return inp; } s = { x: s.dial ? 7 : -7, d: e.val[s.dial] === e.tgt[s.dial] ? 75 : 72, until: () => false }; }
  if (s.wait) { if (s.wait()) q.shift(); return inp; }
  if (s.keys) { const e = id(s.keys); if (G.sig[s.keys]) { q.shift(); return inp; } const k = e.seq[e.prog], x = keyX(e, k), back = e.z + 1.9; if (e.stepOn >= 0 && e.stepOn !== k || Math.abs(p.x - x) > 0.45) s = { x: p.z < back - 0.3 ? p.x : x, d: -back - (p.z < back - 0.3 ? 0.4 : 0) }; else s = { x, d: -e.z }; }
  if (s.orb !== undefined) { const e = G.L.el.find(o => o.t === 'orb' && o.x === s.orb); if (-p.z > 64.1 && p.onG) { q.shift(); return inp; } const on = p.gid === e.i; if (!on) { if (e.cz < e.z + 4.3 || Math.abs(e.cx - e.x) > 1.6) return inp; s = { x: e.cx, d: -e.cz }; } else if (e.cz < e.z - 4.6) s = { x: s.orb, d: 66 }; else s = { x: e.cx, d: -e.cz }; }
  inp.at = !!s.at; if (s.when && !s.ok) { if (!s.when()) return inp; q[0].ok = 1; }
  if (s.draw && p.onG) { const e = G.L.el.find(o => o.t === 'draw' && Math.abs(-(o.z + o.l / 2) - s.draw) < 0.1); if (-p.z < s.draw && e.rem < 3) return inp; }
  if (s.open && -p.z < s.open) { const w = G.L.el.find(o => o.t === 'wall' && Math.abs(-o.z - 0.6 - s.open) < 0.1); if (w.on || w.rem < 1.5) { if (-p.z > s.open - 2) return inp; } }
  if (s.pulse && G.time % 3 > 1.6) s = { x: s.x, d: s.d - 3, until: () => false };
  const dx = s.x - p.x, dz = -s.d - p.z, d = hyp(dx, dz);
  if (s.until ? s.until() : d < 0.35) { if (q[0] === s) q.shift(); return inp; }
  if (d < 0.3) return inp; const k = Math.min(1, d / 1.2) / d; inp.x = dx * k; inp.z = dz * k;
  if (G.L.el.some(e => e.t === 'pend' && Math.abs(e.x - p.x) < 5 && p.z - e.z > 0.8 && p.z - e.z < 2.6 && Math.abs(Math.sin((G.time + 0.33) / e.per * 6.283 + e.ph)) < 0.62)) { inp.z = 0; inp.x = 0; }
  const ux = dx / d, uz = dz / d; if (p.onG && d > 1) { const g = groundAt(p.x + ux * 0.7, p.y + 0.3, p.z + uz * 0.7), up = Math.max(...G.L.solid.map(e => e.on && e.t !== 'wall' && e.st !== 'door' && e.top > p.y + 0.45 && e.top < p.y + 2.5 && Math.abs(p.x + ux * 1.3 - e.cx) < e.hw && Math.abs(p.z + uz * 1.3 - e.cz) < e.hd ? 1 : 0)); if (g < p.y - 0.8 || up) inp.jp = true; }
  return inp;
}
// keep clear of enemies during an ambush
function play(p, q) {
  const a = G.L.arenas.find(a => G.foes.some(f => f.ar !== undefined)), o = drive(p, q);
  if (a && !p.down) { const f = G.foes.map(f => [hyp(f.x - p.x, f.z - p.z), f]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < 3.5 && f[1].grab !== 1 - p.id) { o.x = (p.x - f[1].x) / 3 - p.x * 0.08; o.z = (p.z - f[1].z) / 3; } }
  return o;
}
return { plan: (w, i) => PLANS[w][i].map(s => ({ ...s })), play };
}
