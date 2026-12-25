// Nib, Smudge, the doodle enemies and the three bosses, all sculpted in code.
import { THREE, C, Kit, g, Hose, meshOf, MAT, OUT, toon } from './gfx.js';
import { HATS, COLS } from './wear.js';
import { FOE2, EYES2, MOVES2, BOSS2, LIVE2 } from './models2.js';
const lerp = (a, b, t) => a + (b - a) * t;
const obj = () => new THREE.Object3D();
const EYE = {};
// Pie-cut eye: a cream ball with a black pupil that has a slice missing. Looks along +z.
export function eye(w, h, d = 0.4, cs = [C.cream, C.ink]) {
  const o = obj(), k = [w, h, cs].join(); if (!EYE[k]) { const a = new Kit().add(g.sph(1, 14, 10), cs[0], 0, 0, 0, { s: [w, h, w * d], g: 0.05 }); const q = new THREE.CircleGeometry(1, 20, Math.PI * 0.42, Math.PI * 1.72); const b = new Kit().add(q, cs[1], 0, 0, 0, { s: [w * 0.55, h * 0.62, 1], g: 0 }); EYE[k] = [a.geo(), b.geo()]; }
  const e = meshOf(EYE[k][0], { shadow: false, recv: false }), p = meshOf(EYE[k][1], { line: false, shadow: false, recv: false }); p.position.set(w * 0.08, -h * 0.04, w * d + 0.012); p.userData.keep = 1; e.add(p); o.add(e); o.pupil = p; o.ball = e; o.w = w; o.h = h; return o;
}
const look = (e, x, y, blink) => { e.pupil.position.x = e.w * 0.3 * x; e.pupil.position.y = e.h * 0.28 * y; e.ball.scale.y = blink ? 0.08 : 1; };
const smile = (r, col = C.ink, t = 0.022) => new Kit().add(g.tor(r, t, Math.PI * 0.8, 10, 5), col, 0, 0, 0, { rz: Math.PI * 1.1, noline: 1, g: 0 }).mesh({ line: false, shadow: false });
const gloveG = () => { const k = new Kit(); k.add(g.sph(0.115), C.white, 0, 0, 0); for (const x of [-0.07, 0, 0.07]) k.add(g.sph(0.055, 8, 6), C.white, x, -0.02, 0.1); k.add(g.sph(0.05, 8, 6), C.white, 0.1, 0.03, 0.02); k.add(g.tor(0.075, 0.03, 7, 10, 5), C.white, 0, 0, -0.09); return k.geo(); };
const shoeG = c => new Kit().add(g.sph(0.17, 12, 8), c, 0, 0.1, 0.09, { s: [0.85, 0.72, 1.35] }).add(g.sph(0.12, 10, 6), c, 0, 0.15, -0.05).add(g.box(0.3, 0.05, 0.5, 0.02), C.cream, 0, 0.025, 0.08).geo();
const bodyGeo = (id, main, trim) => {
  const k = new Kit(), ey = id ? 0.66 : 0.46, ez = id ? 0.3 : 0.31;
  if (id === 0) {
    k.add(g.lathe([[0, 0], [0.3, 0.02], [0.4, 0.14], [0.42, 0.34], [0.37, 0.56], [0.26, 0.78], [0.13, 0.98], [0.05, 1.12], [0, 1.18]], 18), main, 0, 0, 0, { s: [1, 1, 0.8], g: 0.3 });
    k.add(g.cone(0.085, 0.24, 10), C.navy, 0, 1.12, 0, { s: [1, 1, 0.8] }); k.add(g.box(0.028, 0.34, 0.03, 0.01), C.ink, 0, 0.84, 0.2, { rx: -0.36, noline: 1 }); k.add(g.sph(0.045, 8, 6), C.ink, 0, 0.68, 0.265, { noline: 1 });
    k.add(g.box(0.028, 0.42, 0.03, 0.01), C.ink, 0, 0.8, -0.22, { rx: 0.36, noline: 1 }); k.add(g.sph(0.05, 8, 6), C.ink, 0, 0.6, -0.285, { noline: 1 });
    k.add(g.tor(0.385, 0.035, 7, 20, 6), trim, 0, 0.13, 0, { rx: Math.PI / 2, s: [1, 0.8, 1] });
    k.add(g.sph(0.09, 8, 6), C.red, -0.1, 0.13, 0.35, { s: [1.2, 0.8, 0.5] }).add(g.sph(0.09, 8, 6), C.red, 0.1, 0.13, 0.35, { s: [1.2, 0.8, 0.5] }).add(g.sph(0.05, 8, 6), C.redD, 0, 0.13, 0.38);
  } else {
    k.add(g.box(0.84, 0.98, 0.58, 0.16), main, 0, 0.5, 0, { g: 0.24 }); k.add(g.box(0.6, 0.12, 0.4, 0.06), trim, 0.04, 0.985, 0, { rz: 0.1, g: 0 });
    k.add(g.box(0.9, 0.36, 0.64, 0.05), C.cream, 0, 0.17, 0); k.add(g.box(0.915, 0.09, 0.655, 0.02), C.navy, 0, 0.24, 0, { noline: 1 }); k.add(g.box(0.915, 0.05, 0.655, 0.02), C.red, 0, 0.11, 0, { noline: 1 });
  }
  for (const s of [-1, 1]) k.add(g.sph(0.07, 8, 6), 0xf07a7a, s * (id ? 0.3 : 0.27), ey - 0.17, ez - (id ? 0.02 : 0.07), { s: [1, 0.65, 0.35], noline: 1, g: 0 });
  return k.geo();
};
let GL = null; const SH = {}, BODY = {}, HAT = {};
export const hatGeo = k => HAT[k] || (HAT[k] = (() => { const q = new Kit(); HATS[k].f(q); return q.geo(); })());

export class Hero {
  constructor(id) {
    this.id = id; const o = this.o = obj(), body = this.body = obj(); this.up = obj(); o.add(this.up); this.up.add(body); GL = GL || gloveG();
    const ey = id ? 0.66 : 0.46, ez = id ? 0.3 : 0.31; this.eyes = [-1, 1].map(s => { const e = eye(0.115, 0.165); e.position.set(s * 0.13, ey, ez); if (!id) e.rotation.x = -0.12; body.add(e); return e; });
    this.mouth = smile(0.075, C.ink); this.mouth.position.set(0, ey - 0.16, ez + (id ? 0.015 : 0.04)); body.add(this.mouth);
    this.hose = [0, 1, 2, 3].map(() => { const h = new Hose(0.045); this.up.add(h.mesh); return h; }); this.hand = [0, 1].map(() => { const m = meshOf(GL); this.up.add(m); return m; });
    // wings and halo while waiting for a rescue
    const w = new Kit(); for (const s of [-1, 1]) w.add(g.sph(0.24, 10, 8), C.white, s * 0.55, 0.75, -0.15, { s: [1.2, 0.7, 0.3], rz: s * 0.5 }); w.add(g.tor(0.24, 0.035, 7, 18, 6), C.gold, 0, 1.75, 0, { rx: Math.PI / 2 }); this.wings = w.mesh(); this.wings.visible = false; body.add(this.wings); this.sq = 0; this.wasG = true; this.dress({});
  }
  // l: { hat, col, trail }, whatever was picked in the wardrobe
  dress(l = {}) {
    const id = this.id, c = COLS[id][l.col] ? l.col : 0, hat = HATS[l.hat] ? l.hat : '', key = c + hat; this.trail = l.trail; if (key === this.worn) return; this.worn = key;
    const [, main, trim, shoe] = COLS[id][c]; if (this.main) this.body.remove(this.main); if (this.foot) this.foot.forEach(m => this.up.remove(m)); if (this.hat) this.body.remove(this.hat); this.hat = null;
    if (!BODY[id + '_' + c]) BODY[id + '_' + c] = bodyGeo(id, main, trim); SH[shoe] = SH[shoe] || shoeG(shoe); this.main = meshOf(BODY[id + '_' + c]); this.body.add(this.main); this.foot = [0, 1].map(() => { const m = meshOf(SH[shoe]); this.up.add(m); return m; });
    if (hat) { const h = this.hat = meshOf(hatGeo(hat)), low = hat === 'phones'; h.position.set(0, id ? 0.98 : low ? 0.86 : 0.8, id ? 0 : 0.01); h.scale.setScalar(id ? 1.22 : 1.06); if (low) h.scale.set(id ? 1.34 : 0.86, id ? 1.3 : 1, 1); h.rotation.x = -0.08; if (!low) h.rotation.z = id ? 0.07 : -0.07; this.body.add(h); }
  }
  update(p, dt, o = {}) {
    const a = p.anim, id = this.id, sp = o.run ? 9 : Math.hypot(p.vx, p.vz), mv = p.onG && sp > 0.8, ph = a * (o.run ? 15 : 13), dn = p.down; this.o.rotation.y = p.face + (p.spin || 0);
    if (p.onG && !this.wasG) this.sq = 0.28; if (!p.onG && this.wasG) this.sq = -0.22; this.wasG = p.onG; this.sq *= Math.exp(-dt * 11);
    const st = p.onG ? 0 : Math.max(-0.14, Math.min(0.14, p.vy * 0.012)), sy = 1 - this.sq + st, bob = mv ? Math.abs(Math.sin(ph)) * 0.09 : Math.sin(a * 2.6 + id) * 0.025, B = this.body;
    B.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); B.position.y = 0.33 + bob + (dn ? 0.1 + Math.sin(a * 3) * 0.1 : 0); B.rotation.x = p.dashT > 0 ? 0.55 : mv ? 0.13 : 0; B.rotation.z = mv ? Math.sin(ph) * 0.07 : Math.sin(a * 2.6) * 0.02; if (p.held > 0) B.rotation.z = Math.sin(a * 30) * 0.12; if (o.big) B.scale.multiplyScalar(1.45);
    const ex = [0, 0], ez2 = [0, 0], ey = [0, 0]; for (const i of [0, 1]) { const s = i ? -1 : 1; if (mv) { ez2[i] = Math.sin(ph) * s * 0.36; ey[i] = Math.max(0, Math.cos(ph) * s) * 0.2; } else if (!p.onG || dn) { ez2[i] = s * 0.13 - 0.08; ey[i] = dn ? 0.18 + Math.sin(a * 4 + i) * 0.05 : 0.14 + (i ? 0.1 : 0); } ex[i] = s * 0.17; const f = this.foot[i]; f.position.set(ex[i], ey[i], ez2[i]); f.rotation.x = mv ? -ez2[i] * 0.9 : p.onG ? 0 : 0.4; this.hose[i].set(ex[i] * 0.8, 0.42 + bob, 0, ex[i], ey[i] + 0.14, ez2[i], ex[i] * 1.2, 0.28 + ey[i] * 0.6, ez2[i] * 0.5 + 0.1); }
    const sh = id ? 0.42 : 0.38, shy = (id ? 0.45 : 0.42) * sy + 0.33 + bob; for (const i of [0, 1]) {
      const s = i ? -1 : 1; let hx = s * (sh + 0.22), hy = shy - 0.12 + Math.sin(a * 3 + i) * 0.03, hz = mv ? -Math.sin(ph) * s * 0.36 : 0.05; if (!p.onG && !dn) { hy = shy + 0.42; hz = 0.1; hx = s * (sh + 0.26); } if (p.shootT > 0 && i === 0) { hx = 0.3; hy = shy + 0.1; hz = 0.68; } if (p.emoT > 0) { hy = shy + 0.62 + Math.sin(a * 14 + i) * 0.1; hx = s * (sh + 0.08); } if (dn) { hy = shy + 0.2; hz = 0.35; } if (p.hold) { hy = shy + 0.05; hz = 0.5; hx = s * 0.22; }
      this.hand[i].position.set(hx, hy, hz); this.hose[i + 2].set(s * (sh - 0.05), shy, 0, hx, hy, hz, s * (sh + 0.24), (shy + hy) / 2 - 0.16, hz * 0.4 - 0.06);
    }
    const bl = (a % 3.4) < 0.1; this.eyes.forEach(e => look(e, Math.sin(a * 0.7) * 0.4, dn ? -0.5 : 0.1, bl || dn && (a % 0.8) < 0.4)); this.mouth.rotation.z = dn || p.inv > 0.9 ? Math.PI : 0; this.wings.visible = !!dn; if (dn) this.wings.rotation.z = Math.sin(a * 9) * 0.12;
    this.o.visible = !(p.inv > 0 && !dn && p.dashT <= 0 && Math.floor(p.inv * 12) % 2 === 0 && !o.solid);
  }
}

// ---------- Enemies ----------
const FG = {};
const scribble = (r, seed) => { const pts = []; for (let i = 0; i < 26; i++) { const a = i * 1.9 + seed, b = i * 0.9 + seed * 2, q = r * (0.86 + 0.2 * Math.sin(i * 7.3)); pts.push([Math.cos(a) * Math.sin(b) * q, Math.cos(b) * q * 0.95, Math.sin(a) * Math.sin(b) * q]); } return g.tube(pts, 0.035, 110, true); };
function foeGeo(k) {
  if (FG[k]) return FG[k]; const a = new Kit(), leg = (x, z, c, l = 0.3) => { a.add(g.cyl(0.04, 0.04, l, 6), C.ink, x, l / 2, z); a.add(g.sph(0.12, 8, 6), c, x, 0.07, z + 0.06, { s: [1, 0.7, 1.4] }); };
  if (k === 'sketch') { a.add(g.sph(0.5, 14, 10), C.greyL, 0, 0.8, 0, { s: [1, 1.05, 0.9] }); a.add(scribble(0.6, 1), C.greyD, 0, 0.8, 0, { noline: 1, g: 0 }); a.add(scribble(0.58, 4), C.grey, 0, 0.8, 0, { noline: 1, g: 0 }); for (const s of [-1, 0, 1]) a.add(g.cone(0.07, 0.35, 6), C.greyD, s * 0.17, 1.4 - Math.abs(s) * 0.08, 0, { rz: -s * 0.4 }); leg(-0.2, 0, C.greyD); leg(0.2, 0, C.greyD); }
  if (k === 'crab') { a.add(g.cyl(0.35, 0.7, 0.45, 5), C.cream, 0, 0.55, 0, { ry: 0.3, s: [1.15, 1, 0.8] }); a.add(g.cyl(0.02, 0.36, 0.25, 5), C.red, 0, 0.88, 0, { ry: 0.3, s: [1.15, 1, 0.8] }); for (const s of [-1, 1]) { a.add(g.cone(0.26, 0.55, 4), C.red, s * 0.85, 0.75, 0.35, { rx: 1.2, rz: s * -0.3 }); a.add(g.cone(0.16, 0.4, 4), C.cream, s * 0.68, 0.72, 0.42, { rx: 1.4, rz: s * 0.3 }); for (const z of [-0.25, 0.1]) a.add(g.box(0.4, 0.07, 0.09, 0.02), C.redD, s * 0.65, 0.25, z, { rz: s * -0.8 }); } }
  if (k === 'plane') { const w = new THREE.BufferGeometry(); const v = [0, 0, 0.9, -0.75, 0.12, -0.6, -0.12, 0.08, -0.6, 0, 0, 0.9, 0.12, 0.08, -0.6, 0.75, 0.12, -0.6, 0, 0, 0.9, -0.12, 0.08, -0.6, 0, -0.38, -0.6, 0, 0, 0.9, 0, -0.38, -0.6, 0.12, 0.08, -0.6]; w.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...v.reduce((r, _, i) => i % 9 ? r : [...r, ...v.slice(i + 6, i + 9), ...v.slice(i + 3, i + 6), ...v.slice(i, i + 3)], [])], 3)); w.computeVertexNormals(); a.add(w, C.cream, 0, 0.3, 0, { g: 0.1 }); a.add(g.box(0.5, 0.02, 0.06, 0.005), C.red, -0.36, 0.41, -0.35, { rz: -0.06, noline: 1 }); a.add(g.box(0.5, 0.02, 0.06, 0.005), C.red, 0.36, 0.41, -0.35, { rz: 0.06, noline: 1 }); }
  if (k === 'bomb') { a.add(g.sph(0.78, 16, 12), C.navy2, 0, 0.72, 0, { s: [1, 0.88, 1], g: 0.45 }); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.28; a.add(g.sph(0.2, 8, 6), C.navy, Math.cos(q) * 0.62, 0.17, Math.sin(q) * 0.62, { s: [1, 0.7, 1] }); } a.add(g.cone(0.2, 0.5, 10), C.navy2, 0.05, 1.5, 0, { rz: -0.25 }); a.add(g.sph(0.13, 8, 6), C.white, -0.32, 1.12, 0.38, { noline: 1, s: [1, 0.6, 0.5], rz: 0.5 }); }
  if (k === 'clip') { a.add(g.tube([[-0.3, 0.3, 0], [-0.3, 1.5, 0], [0, 1.78, 0], [0.3, 1.5, 0], [0.3, 0.2, 0], [0.05, 0, 0], [-0.15, 0.25, 0], [-0.15, 1.25, 0], [0.02, 1.45, 0], [0.16, 1.25, 0], [0.16, 0.55, 0]], 0.065, 60), C.teal, 0, 0.1, 0); a.add(g.box(0.8, 0.09, 0.09, 0.03), C.teal, 0, 1.0, 0.1); }
  if (k === 'horn') { a.add(g.box(0.8, 0.45, 0.7, 0.08), C.wood, 0, 0.23, 0); a.add(g.lathe([[0.06, 0], [0.1, 0.4], [0.22, 0.7], [0.5, 0.95], [0.72, 1.02], [0.5, 1.05], [0.22, 0.88], [0, 0.65]], 12), C.gold, 0, 0.5, -0.15, { rx: 0.75 }); a.add(g.cyl(0.32, 0.32, 0.05, 14), C.ink, 0, 0.48, 0.1); }
  if (k === 'shield') { a.add(g.sph(0.85, 16, 12), C.redD, 0, 1.05, 0, { s: [1, 1.1, 0.85], g: 0.4 }); a.add(g.cyl(0.5, 0.65, 0.35, 12), C.ink, 0, 2.05, 0); a.add(g.cyl(0.85, 0.85, 0.07, 14), C.ink, 0, 1.9, 0); a.add(g.cyl(0.52, 0.62, 0.1, 12), C.gold, 0, 1.98, 0, { noline: 1 }); leg(-0.35, 0, C.ink, 0.35); leg(0.35, 0, C.ink, 0.35); }
  if (FOE2[k]) FOE2[k](a, leg);
  return FG[k] = a.geo();
}
const shieldG = () => FG.shp || (FG.shp = new Kit().add(g.box(1.7, 1.5, 0.16, 0.1), C.greyL, 0, 0, 0).add(g.box(1.5, 0.05, 0.18, 0.01), C.greyD, 0, 0.3, 0, { rz: 0.5, noline: 1 }).add(g.box(1.5, 0.05, 0.18, 0.01), C.greyD, 0, 0, 0, { rz: 0.5, noline: 1 }).add(g.box(1.5, 0.05, 0.18, 0.01), C.greyD, 0, -0.3, 0, { rz: 0.5, noline: 1 }).geo());
export class FoeView {
  constructor(k) {
    this.k = k; const o = this.o = obj(); this.b = obj(); o.add(this.b); this.two = k === 'ghost' || k === 'twin'; this.m = meshOf(foeGeo(this.two ? k + '0' : k)); this.b.add(this.m); if (this.two) { this.m2 = meshOf(foeGeo(k + '1')); this.b.add(this.m2); } const E = { sketch: [0.17, 0.85, 0.42, 0.14, 0.2], crab: [0.2, 0.92, 0.32, 0.13, 0.17], plane: [0.16, 0.44, 0.15, 0.12, 0.15], bomb: [0.25, 0.8, 0.68, 0.18, 0.25], clip: [0.16, 1.22, 0.12, 0.15, 0.2], horn: [0.18, 0.28, 0.36, 0.12, 0.15], shield: [0.27, 1.25, 0.68, 0.18, 0.25], ...EYES2 }[k];
    this.eyes = [-1, 1].map(s => { const e = eye(E[3], E[4]); e.position.set(s * E[0], E[1], E[2]); this.b.add(e); return e; }); const br = new Kit(); for (const s of [-1, 1]) br.add(g.box(E[3] * 2.3, 0.05, 0.06, 0.02), C.ink, s * E[0], E[1] + E[4] * 1.15, E[2] + 0.06, { rz: s * 0.38, noline: 1 }); this.b.add(br.mesh({ line: false, shadow: false }));
    if (k === 'shield') { this.sh = meshOf(shieldG()); this.sh.position.set(0, 0.85, 1.05); this.b.add(this.sh); }
  }
  update(f, dt, t) {
    const o = this.o, b = this.b, k = this.k; o.position.set(f.x, f.y, f.z); o.rotation.y = f.face; let s = f.st === 'in' ? Math.min(1, (this.t = (this.t || 0) + dt) * 1.3) : 1; const w = t * 9 + (f.sd || f.id);
    b.position.y = 0; b.rotation.set(0, 0, 0); let sy = 1;
    if (k === 'sketch') { b.rotation.z = Math.sin(w) * 0.16; b.position.y = Math.abs(Math.sin(w)) * 0.12; } if (k === 'crab') { b.rotation.z = Math.sin(w * 1.5) * 0.09; } if (k === 'plane') { b.rotation.z = Math.sin(w * 0.5) * 0.3; b.rotation.x = f.st === 'dive' ? 0.5 : f.st === 'aim' ? -0.3 + Math.sin(t * 50) * 0.08 : 0; } if (k === 'bomb') { sy = 1 + Math.sin(w * 0.8) * 0.07; if (f.y > f.y0 + 0.1) sy = 1.15; } if (k === 'clip') { b.rotation.z = Math.sin(w) * 0.2; b.rotation.y = f.grab >= 0 ? w : 0; } if (k === 'horn') sy = 1 + Math.sin(w * 1.3) * 0.05; if (k === 'shield') { b.rotation.z = Math.sin(w * 0.6) * 0.08; this.sh.visible = f.sh > 0; }
    if (MOVES2[k]) sy = MOVES2[k](b, f, w); if (this.two) { this.m.visible = f.v === 0; this.m2.visible = f.v !== 0; }
    b.scale.set(s / Math.sqrt(sy), s * sy, s / Math.sqrt(sy)); if (f.fl > 0) b.scale.multiplyScalar(1.12); this.eyes.forEach(e => look(e, 0, -0.2, (t + f.id) % 2.7 < 0.09));
  }
}

// ---------- Bosses (about 7 to 10 tall, looking along +z) ----------
export const big = (s, c = C.white) => { const k = new Kit(); k.add(g.sph(0.115), c, 0, 0, 0); for (const x of [-0.075, 0, 0.075]) k.add(g.sph(0.058, 8, 6), c, x, -0.02, 0.1); k.add(g.sph(0.055, 8, 6), c, 0.11, 0.03, 0.02); k.add(g.tor(0.075, 0.03, 7, 10, 5), c, 0, 0, -0.09); const m = k.mesh(); m.scale.setScalar(s); return m; };
// the last boss has no gloves, he holds a pair of rubbers
const rubber = () => { const m = new Kit().add(g.box(0.42, 0.2, 0.26, 0.04), 0xe9e4d6, 0, 0, 0).add(g.box(0.2, 0.215, 0.275, 0.02), C.ink, -0.02, 0, 0, { noline: 1 }).mesh(); m.scale.setScalar(4.6); m.rotation.z = 0.5; return m; };
const armorG = () => FG.arm || (FG.arm = new Kit().add(g.box(1.9, 1.6, 0.3, 0.14), C.greyL, 0, 0, 0).add(g.box(1.7, 0.07, 0.34, 0.01), C.greyD, 0, 0.42, 0, { rz: 0.55, noline: 1 }).add(g.box(1.9, 0.07, 0.34, 0.01), C.greyD, 0, 0.1, 0, { rz: 0.55, noline: 1 }).add(g.box(1.9, 0.07, 0.34, 0.01), C.greyD, 0, -0.2, 0, { rz: 0.55, noline: 1 }).add(g.box(1.2, 0.07, 0.34, 0.01), C.greyD, 0.2, -0.5, 0, { rz: 0.55, noline: 1 }).geo());
export class BossView {
  constructor(i, def) {
    this.i = i; const o = this.o = obj(), b = this.b = obj(); o.add(b); this.def = def; const k = new Kit(); this.arms = [];
    if (i === 0) {
      const glass = toon({ transparent: true, opacity: 0.24, depthWrite: false }); const pro = [[0, 0], [2.5, 0], [2.75, 0.3], [2.75, 4], [2.3, 4.9], [1.15, 5.3], [1.1, 6], [1.35, 6.1], [1.35, 6.35], [0, 6.35]]; const gl = new Kit().add(g.lathe(pro, 26), 0xd3e6e6, 0, 0, 0).mesh({ mat: glass, shadow: false }); gl.traverse(q => q.userData.keep = 1); gl.renderOrder = 2; b.add(gl);
      k.add(g.lathe([[0, 0.12], [2.35, 0.12], [2.6, 0.4], [2.6, 3.9], [2.35, 4.35], [0, 4.4]], 26), 0x4456b8, 0, 0, 0, { g: 0.55, noline: 1 }); k.add(g.cyl(1.2, 0.98, 1.5, 18), C.wood, 0, 6.8, 0); for (let j = 0; j < 7; j++) k.add(g.sph(0.09, 6, 5), C.woodD, Math.cos(j * 2.1) * 1.08, 6.4 + j * 0.15, Math.sin(j * 2.1) * 1.08, { noline: 1 }); k.add(g.box(2.6, 1.05, 0.1, 0.08), C.cream, 0, 1.0, 2.68, { rx: 0 }); k.add(g.box(1.8, 0.12, 0.13, 0.02), C.red, 0, 1.2, 2.7, { noline: 1 }); k.add(g.box(1.3, 0.1, 0.13, 0.02), C.ink, 0, 0.86, 2.7, { noline: 1 });
      this.face([0, 3.75, 2.5], 0.85, 0.72, 0.95); this.mo = [0, 2.35, 2.62, 0.62]; this.sh = [2.6, 3.4, 4.3];
    } else if (i === 1) {
      k.add(g.box(5.2, 3.2, 4.2, 0.25), C.wood, 0, 1.8, 0, { g: 0.35 }); k.add(g.box(5.6, 0.35, 4.6, 0.12), C.woodD, 0, 3.45, 0); k.add(g.box(5.6, 0.4, 4.6, 0.12), C.woodD, 0, 0.25, 0); for (const s of [-1, 1]) k.add(g.box(0.18, 2.4, 0.12, 0.05), C.gold, s * 2.3, 1.8, 2.12); 
      const hn = new Kit().add(g.lathe([[0.25, 0], [0.3, 1], [0.5, 2.2], [1.1, 3.3], [2.2, 4.1], [2.9, 4.3], [2.2, 4.3], [1.1, 3.75], [0.4, 2.9], [0, 2.6]], 12), C.gold, 0, 0, 0, { g: 0.4 }).add(g.tor(2.86, 0.12, 7, 24, 6), C.goldD, 0, 4.28, 0, { rx: Math.PI / 2 }); this.horn = hn.mesh(); this.horn.position.set(0, 3.7, -1.3); this.horn.rotation.x = 0.9; b.add(this.horn); const rc = new Kit().add(g.cyl(1.75, 1.75, 0.1, 28), C.ink, 0, 0, 0); for (const q of [1.4, 1.05]) rc.add(g.tor(q, 0.02, 7, 28, 4), 0x555060, 0, 0.06, 0, { rx: Math.PI / 2, noline: 1 }); rc.add(g.cyl(0.55, 0.55, 0.13, 18), C.red, 0, 0, 0).add(g.box(0.3, 0.14, 0.12, 0.01), C.cream, 0.3, 0.01, 0, { noline: 1 }); this.disc = rc.mesh(); this.disc.position.set(0, 3.7, 0.6); b.add(this.disc);
      const cr = new Kit().add(g.cyl(0.1, 0.1, 0.9, 8), C.goldD, 0.45, 0, 0, { rz: Math.PI / 2 }).add(g.cyl(0.1, 0.1, 0.9, 8), C.goldD, 0.9, 0.4, 0).add(g.sph(0.22, 10, 8), C.red, 0.9, 0.95, 0); this.crank = cr.mesh(); this.crank.position.set(2.6, 1.8, 0); b.add(this.crank);
      const mu = new Kit(); for (const s of [-1, 1]) { mu.add(g.sph(0.42, 12, 8), C.ink, s * 0.42, 0, 0, { s: [1.3, 0.7, 0.6], rz: s * -0.25 }); mu.add(g.tor(0.4, 0.12, Math.PI, 12, 6), C.ink, s * 1.15, 0.12, 0, { rz: s > 0 ? Math.PI * 1.02 : Math.PI * 0.98 }); } this.must = mu.mesh(); this.must.position.set(0, 1.55, 2.3); b.add(this.must);
      this.face([0, 2.35, 2.12], 0.95, 0.55, 0.72); this.mo = [0, 0.95, 2.2, 0.42]; this.sh = [2.6, 2.4, 4.3];
    } else if (BOSS2[i]) BOSS2[i](this, k, b, { Kit, eye });
    else {
      k.add(g.box(4, 6, 3, 0.2), C.wood, 0, 4.6, 0, { g: 0.35 }); k.add(g.box(4.5, 0.5, 3.4, 0.12), C.woodD, 0, 1.75, 0); k.add(g.box(4.6, 0.4, 3.5, 0.12), C.woodD, 0, 7.75, 0); for (const s of [-1, 1]) { k.add(g.box(3.5, 0.4, 4, 0.12), C.greenD, s * 1.35, 8.95, 0, { rz: s * -0.72 }); for (let j = 0; j < 3; j++) k.add(g.sph(0.3, 8, 6), C.green, s * (0.7 + j * 0.62), 9.35 - j * 0.55, 1.95, { s: [1.3, 0.7, 0.4], rz: s * -0.7 }); } k.add(g.box(2.6, 1.5, 2.8, 0.05), C.wood, 0, 8.35, 0); k.add(g.box(1.05, 1.05, 0.12, 0.05), C.ink, 0, 8.5, 1.45);
      k.add(g.cyl(1.95, 1.95, 0.3, 28), C.gold, 0, 6.1, 1.5, { rx: Math.PI / 2 }); k.add(g.cyl(1.72, 1.72, 0.36, 28), C.cream, 0, 6.1, 1.52, { rx: Math.PI / 2, noline: 1, g: 0 }); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; k.add(g.box(0.1, j % 3 ? 0.2 : 0.36, 0.05, 0.02), C.ink, Math.sin(a) * 1.48, 6.1 + Math.cos(a) * 1.48, 1.71, { rz: -a, noline: 1 }); } k.add(g.box(2.3, 2.2, 0.1, 0.05), C.ink, 0, 3.1, 1.5); for (const s of [-1, 1]) { k.add(g.cyl(0.05, 0.05, 1.7, 6), C.goldD, s * 1.6, 0.9, 0.9); k.add(g.lathe([[0, 0], [0.28, 0.1], [0.28, 0.9], [0, 1.05]], 10), C.gold, s * 1.6, -0.35, 0.9); }
      const pd = new Kit().add(g.cyl(0.07, 0.07, 3.2, 6), C.goldD, 0, -1.6, 0).add(g.cyl(0.62, 0.62, 0.2, 20), C.gold, 0, -3.3, 0, { rx: Math.PI / 2 }).add(g.star(0.35, 0.1), C.goldD, 0, -3.3, 0.14); this.pend = pd.mesh(); this.pend.position.set(0, 4.1, 1.75); b.add(this.pend); this.bird = new Kit().add(g.sph(0.42, 12, 8), C.red, 0, 0, 0).add(g.cone(0.16, 0.5, 6), C.gold, 0, -0.05, 0.5, { rx: Math.PI / 2 }).add(g.sph(0.1, 8, 6), C.white, -0.18, 0.15, 0.35).add(g.sph(0.1, 8, 6), C.white, 0.18, 0.15, 0.35).mesh(); this.bird.position.set(0, 8.5, 1); b.add(this.bird);
      this.face([0, 6.35, 1.75], 0.62, 0.42, 0.58); this.mo = [0, 5.25, 1.78, 0.36]; this.sh = [2, 5, 3.6]; this.yo = 0.6;
    }
    this.main = k.mesh(); b.add(this.main); this.lip = new Kit().add(g.sph(1, 16, 10), C.redD, 0, 0, 0, { s: [this.mo[3], this.mo[3] * 0.5, 0.14] }).add(g.box(this.mo[3] * 1.1, this.mo[3] * 0.16, 0.16, 0.02), C.cream, 0, this.mo[3] * 0.32, 0.06, { noline: 1 }).add(g.sph(1, 10, 8), C.pinkD, 0, -this.mo[3] * 0.24, 0.05, { s: [this.mo[3] * 0.5, this.mo[3] * 0.2, 0.12], noline: 1 }).mesh({ shadow: false }); this.lip.position.set(this.mo[0], this.mo[1], this.mo[2]); b.add(this.lip);
    if (this.hd) for (const m of [...this.eyes, ...this.brow, this.lip]) this.hd.add(m);
    for (const s of [-1, 1]) { const h = new Hose(0.16, C.ink, 10), gl = this.rubber ? rubber() : big(5.2); b.add(h.mesh); b.add(gl); this.arms.push({ s, h, gl, x: s * this.sh[2], y: 2, z: 1.5 }); }
    this.pl = def.arm.map(a => { const m = meshOf(armorG()); m.position.set(...a); (this.hd || b).add(m); m.rotation.z = (Math.sin(a[0] * 9 + a[1]) * 0.12); return m; });
  }
  face(c, dx, w, h) { this.eyes = [-1, 1].map(s => { const e = eye(w, h, 0.3); e.position.set(c[0] + s * dx, c[1], c[2]); this.b.add(e); return e; }); this.brow = [-1, 1].map(s => { const m = new Kit().add(g.box(w * 2.1, 0.2, 0.2, 0.08), this.i === 0 ? C.cream : C.ink, 0, 0, 0).mesh({ shadow: false }); m.position.set(c[0] + s * dx, c[1] + h * 1.12, c[2] + 0.25); this.b.add(m); return m; }); this.fc = c; }
  update(b, dt, t, tx, mats) {
    const o = this.o, B = this.b, sh = b.tele ? Math.sin(t * 55) * 0.09 : 0; o.position.x = b.x + sh; o.position.y = (b.y || 0) + (this.yo || 0); let sy = 1 + Math.sin(t * 4.2) * 0.022; if (b.tele) sy = 0.93; if (b.hopT > 0) sy = 1.1; if (b.act > 0) sy = 1.05;
    if (b.dead) { const k = Math.min(1, b.dead / 3); B.rotation.z = Math.sin(t * 30) * 0.08 * (1 - k); B.rotation.x = -k * 0.35; sy = 1 - k * 0.35; } else B.rotation.set(0, Math.max(-0.35, Math.min(0.35, (tx - b.x) * 0.03)), Math.sin(t * 2.1) * 0.02); B.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    const ang = b.ph || 0; this.eyes.forEach((e, i) => look(e, Math.max(-1, Math.min(1, (tx - b.x) * 0.1)), -0.4, b.dead ? true : t % 3.1 < 0.08)); this.brow.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.z = s * (0.22 + ang * 0.14 + (b.tele ? 0.15 : 0)) * (b.dead || b.glad ? -1 : 1); m.position.y = this.fc[1] + this.eyes[0].h * (1.12 - ang * 0.08) + (b.tele ? -0.05 : 0); });
    const mo = b.act > 0 ? 1.9 : b.dead ? 1.5 : 1 + Math.sin(t * 3) * 0.06; this.lip.scale.y = mo;
    this.arms.forEach((a, i) => { let x = a.s * this.sh[2], y = 2 + Math.sin(t * 2.4 + i * 2) * 0.35 - (this.yo || 0), z = 1.8; if (b.tele) { y = this.sh[1] + 2.2; z = 0.5; } if (b.act > 0) { y = this.sh[1] + 0.4; z = 4; x *= 0.85; } if (b.hopT > 0) y = this.sh[1] + 3; if (b.glad) { y = this.sh[1] + 1.6 + Math.sin(t * 7 + i * 1.6 + this.i) * 0.9; z = 1.2; } if (b.dead) { y = this.sh[1] + 2 + Math.sin(t * 20 + i) * 0.7; } const k = Math.min(1, dt * 12); a.x = lerp(a.x, x, k); a.y = lerp(a.y, y, k); a.z = lerp(a.z, z, k); a.gl.position.set(a.x, a.y, a.z); a.h.set(a.s * this.sh[0], this.sh[1], 0.4, a.x, a.y, a.z, a.s * (this.sh[2] + 0.9), (this.sh[1] + a.y) / 2 - 0.9, a.z * 0.4); });
    this.pl.forEach((m, i) => { const v = b.arm ? b.arm[i] : 0, on = v > 0; m.userData.k = lerp(m.userData.k || 0, on ? 1 : 0, Math.min(1, dt * 10)); m.visible = m.userData.k > 0.05; m.scale.setScalar(m.userData.k * (0.72 + 0.28 * Math.min(1, v / this.def.plate)) * (this.i === 2 ? 0.85 : 1)); m.position.x = this.def.arm[i][0] + (b.hit > 0 ? Math.sin(t * 70 + i) * 0.06 : 0); });
    if (this.i === 1) { this.disc.rotation.y -= dt * (3 + ang * 3); this.crank.rotation.x += dt * (4 + ang * 3); this.horn.scale.setScalar(b.act > 0 ? 1.14 : 1 + Math.sin(t * 6) * 0.015); this.must.rotation.z = Math.sin(t * 5) * 0.05; } if (this.i === 2) { this.pend.rotation.z = Math.sin(t * (2.6 + ang)) * 0.42; this.bird.position.z = lerp(this.bird.position.z, b.act > 0 ? 2.6 : 0.9, Math.min(1, dt * 14)); } if (LIVE2[this.i]) LIVE2[this.i](this, b, dt, t, ang);
    const fl = b.hit > 0 && b.bare > 0; if (this.main.material !== (fl ? mats.flash : MAT)) this.main.material = fl ? mats.flash : MAT;
  }
}
