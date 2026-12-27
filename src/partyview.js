// What the party games look like: coloured floors, falling stars, the ticking inkwell and so on.
import { THREE, C, Kit, g, MAT, OUT } from './gfx.js';
import { G, VIEW, clamp } from './core.js';
import { CW, CH, CS, RINK, GOAL, handAt, handsOn } from './party.js';
import { deco } from './world.js';

const COL = [C.gold, C.pink], D = new THREE.Object3D(), col = new THREE.Color();
const inst = (o, geo, n) => { const m = new THREE.InstancedMesh(geo, MAT, n), l = new THREE.InstancedMesh(geo, OUT, n); l.instanceMatrix = m.instanceMatrix; m.frustumCulled = l.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < n; i++) m.setColorAt(i, col.set(0xffffff)); o.add(m, l); return m; };
const put = (m, i, x, y, z, s = 1, ry = 0, sy = s) => { D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.set(s, sy, s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
const BUILD = {
  turf(v, P) {
    const m = inst(v.o, new Kit().add(g.box(CS - 0.1, 0.09, CS - 0.1, 0.03), C.white, 0, 0, 0, { g: 0 }).geo(), CW * CH), pop = new Float32Array(CW * CH), was = new Array(CW * CH).fill(-1); const pot = v.mesh(k => deco(k, 'inkwell', 0, 0, 0, 0.75, 0));
    return (t, dt) => { for (let i = 0; i < CW * CH; i++) { const c = P().cell[i]; if (c !== was[i]) { was[i] = c; pop[i] = 1; if (c >= 0) m.setColorAt(i, col.set(COL[c])); } pop[i] = Math.max(0, pop[i] - dt * 4); put(m, i, (i % CW - CW / 2 + 0.5) * CS, 0.02 + pop[i] * 0.35, (Math.floor(i / CW) - CH / 2 + 0.5) * CS, c < 0 ? 0.001 : 1 + pop[i] * 0.1); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; const q = P().pot; pot.visible = !!q; if (q) { pot.position.set(q[0], 0.2 + Math.abs(Math.sin(t * 4)) * 0.4, q[1]); pot.rotation.y = t * 2; } };
  },
  stars(v, P) {
    const a = Array.from({ length: 34 }, () => v.mesh(k => k.add(g.star(0.62, 0.22), C.gold, 0, 0, 0))), b = Array.from({ length: 6 }, () => v.mesh(k => k.add(g.star(0.95, 0.3), C.red, 0, 0, 0).add(g.star(0.55, 0.36), C.gold, 0, 0, 0)));
    return t => { let i = 0, j = 0; for (const s of P().it) { const m = s.v > 1 ? b[j++] : a[i++]; if (!m) continue; const f = Math.min(1, s.t / 0.85), y = 14 * (1 - f * f) + 0.95 + (f === 1 ? Math.sin(t * 4 + s.id) * 0.15 : 0); m.visible = !(s.t > 6.5 && Math.floor(t * 8) % 2); m.position.set(s.x, y, s.z); m.rotation.y = t * 2.4 + s.id; } for (; i < a.length; i++) a[i].visible = false; for (; j < b.length; j++) b[j].visible = false; };
  },
  potato(v, P) {
    const m = v.mesh(k => { k.add(g.sph(0.62, 16, 12), C.navy2, 0, 0, 0, { g: 0.4 }).add(g.cyl(0.2, 0.24, 0.2, 12), C.ink, 0, 0.62, 0).add(g.sph(0.12, 8, 6), C.white, -0.25, 0.28, 0.45, { noline: 1 }); k.add(g.tube([[0, 0.7, 0], [0.1, 0.95, 0], [0.3, 1.05, 0], [0.42, 0.95, 0]], 0.04, 12), C.woodL); }), sp = v.mesh(k => k.add(g.star(0.24, 0.1), C.red, 0, 0, 0).add(g.star(0.14, 0.16), C.gold, 0, 0, 0)); let y = 3;
    return (t, dt) => { const Q = P(), p = Q.who >= 0 ? G.p[Q.who] : null; m.visible = sp.visible = !!p; Q.puls = Math.max(0, (Q.puls || 0) - dt * 4); if (!p) return; const s = 1 + Q.puls * (Q.hot ? 0.45 : 0.18), tx = p.x, tz = p.z; y = p.y + 2.35; const k = Math.min(1, dt * 14); m.position.x += (tx - m.position.x) * k; m.position.z += (tz - m.position.z) * k; m.position.y += (y - m.position.y) * k; m.scale.setScalar(s); m.rotation.z = Math.sin(t * 9) * 0.12; sp.position.set(m.position.x + 0.45 * s, m.position.y + 0.95 * s, m.position.z); sp.rotation.z = t * 20; sp.scale.setScalar(0.8 + Math.sin(t * 30) * 0.3 + (Q.hot ? 0.6 : 0)); };
  },
  crumble(v) {
    const L = G.L.el.filter(e => e.t === 'pad'), m = inst(v.o, new Kit().add(g.box(2.46, 0.5, 2.46, 0.08), C.white, 0, -0.25, 0, { g: 0.25 }).geo(), L.length); m.castShadow = true;
    return t => { L.forEach((e, i) => { const c = e.cr === undefined ? 0 : clamp((G.time - e.cr) / 0.8, 0, 1), fall = e.on ? 0 : Math.max(0, G.time - e.cr - 0.8), n = (Math.round(e.x / 2.6) + Math.round(e.z / 2.6 + 0.5)) & 1; m.setColorAt(i, col.set(c ? (Math.floor(t * 14) % 2 ? C.pink : 0xf9b9c3) : n ? C.cream : 0xe2d3ac)); put(m, i, e.x + (c && e.on ? Math.sin(t * 60 + i) * 0.05 : 0), -fall * fall * 9, e.z, fall > 1.2 ? 0.001 : 1 - c * 0.05, fall * (i % 2 ? 1 : -1)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  },
  hockey(v, P) {
    v.mesh(k => { const [X, Z] = RINK, w = 0.4; for (const s of [-1, 1]) { k.add(g.box(X * 2 + 1, 0.55, w, 0.1), C.woodL, 0, 0.27, s * (Z + 0.2)); for (const q of [-1, 1]) k.add(g.box(w, 0.55, Z - GOAL, 0.1), C.woodL, s * (X + 0.2), 0.27, q * (Z + GOAL) / 2); for (const q of [-1, 1]) k.add(g.cyl(0.18, 0.18, 2, 10), COL[s < 0 ? 0 : 1], s * (X + 0.2), 1, q * GOAL); k.add(g.cyl(0.15, 0.15, GOAL * 2, 10), COL[s < 0 ? 0 : 1], s * (X + 0.2), 2, 0, { rx: Math.PI / 2 }); k.add(g.box(1.4, 0.04, GOAL * 2, 0.01), COL[s < 0 ? 0 : 1], s * (X - 0.6), 0.03, 0, { noline: 1, g: 0 }); } k.add(g.box(0.18, 0.04, Z * 2, 0.01), C.red, 0, 0.03, 0, { noline: 1, g: 0 }); k.add(g.tor(2.2, 0.08, 7, 40, 4), C.red, 0, 0.03, 0, { rx: Math.PI / 2, noline: 1, g: 0, s: [1, 1, 0.3] }); });
    const m = v.mesh(k => k.add(g.cyl(0.62, 0.7, 0.42, 22), C.navy2, 0, 0.22, 0).add(g.cyl(0.42, 0.42, 0.05, 18), C.navy, 0, 0.44, 0, { noline: 1 }).add(g.sph(0.1, 8, 6), C.white, -0.28, 0.43, 0.2, { noline: 1, s: [1, 0.4, 1] }));
    return (t, dt) => { const k = P().pk; m.visible = !!k; if (!k) return; m.position.set(k.x, 0, k.z); m.rotation.y += dt * (k.vx + k.vz) * 0.4; const s = Math.hypot(k.vx, k.vz); if (s > 13 && Math.random() < 0.5) VIEW.fx('ink1', k.x, 0.4, k.z); };
  },
  hand(v, P) {
    v.mesh(k => { k.add(g.cyl(7.8, 7.8, 0.04, 48), C.cream, 0, 0.02, 0, { noline: 1, g: 0 }); k.add(g.tor(7.7, 0.12, 7, 60, 5), C.brass, 0, 0.06, 0, { rx: Math.PI / 2, s: [1, 1, 0.5] }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.add(g.box(0.22, 0.05, i % 3 ? 0.7 : 1.3, 0.02), C.ink, Math.sin(a) * 6.7, 0.045, Math.cos(a) * 6.7, { ry: a, noline: 1 }); } });
    const hand = (L, c, w) => v.mesh(k => { k.add(g.box(w, 0.36, L, 0.12), c, 0, 0.36, L / 2); k.add(g.cone(w * 0.9, 0.9, 4), c, 0, 0.36, L + 0.3, { rx: Math.PI / 2 }); k.add(g.cyl(0.8, 0.9, 0.7, 18), C.red, 0, 0.35, 0); }), h = [hand(12.5, C.goldD, 0.36), hand(9.5, C.navy2, 0.5)];
    return () => h.forEach((m, i) => { const on = P().st === 'go' ? i < handsOn(P()) : i === 0; m.visible = on; m.rotation.y = handAt(P(), i); });
  },
  sumo(v) { const m = v.mesh(k => { k.add(g.cyl(1, 1, 3, 40), C.red, 0, -1.6, 0).add(g.cyl(1.02, 1.02, 0.3, 40), C.gold, 0, -0.16, 0).add(g.cyl(0.95, 0.95, 0.04, 40), C.cream, 0, 0.0, 0, { noline: 1, g: 0 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.add(g.cyl(0.012, 0.012, 2.6, 4), C.cream, Math.sin(a) * 1.005, -1.7, Math.cos(a) * 1.005, { noline: 1 }); } }); return () => { const r = G.L.el[0].hw; m.scale.set(r, 1, r); }; }
};
export class PartyView {
  constructor() { this.o = new THREE.Object3D(); const P = () => G.party; this.step = BUILD[G.party.k](this, P); }
  mesh(f) { const k = new Kit(); f(k); const m = k.mesh(); this.o.add(m); return m; }
  update(t, dt) { if (G.party) this.step(t, dt); }
}
