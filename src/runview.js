// The road of an escape. It is built piece by piece just ahead of the runners, so it can go on for ever.
import { THREE, C, Kit, g, LITE, PAGE, meshOf, toon } from './gfx.js';
import { G, rng, clamp } from './core.js';
import { LW, roadX, splitAt, laneX, worldAt, STARY } from './run.js';
import { slab, deco, STAR } from './world.js';
const obj = () => new THREE.Object3D(), HW = 3.6, LEN = 60;
// two floor colours and an edge for each world
const ROAD = [[0xf3e2b8, 0xe9d29e, C.wood], [0xfff3dc, 0xf3dfbb, 0x6b2320], [0x9b95b3, 0x8b84a6, C.stoneD], [0xfdf3d8, 0x9fd3c0, 0x2f6f70], [0x9a6d8e, 0x8a5f86, 0x3e2a52], [0xfdfaf0, 0xf0ebdd, 0xb9b3a6]];
const SIDES = [['inkwell', 'pencils', 'mug', 'lamp', 'eraser'], ['drum', 'horn', 'note', 'horn', 'drum'], ['bell', 'pencils', 'cog', 'inkwell', 'cog'], ['teapot', 'jar', 'cake', 'egg', 'pepperpot'], ['teddy', 'rocket', 'block', 'duck', 'trunk'], ['ball', 'sharpener', 'inkwell', 'pencils', 'ball']], BASE = ['book', 'amp', 'stone', 'board', 'block', 'sheet'];
const RG = {};
// only the crates and the falling things look different in each world
function runGeo(t, w) {
  if (t !== 'crate' && t !== 'fall') w = 0; const key = t + w; if (RG[key]) return RG[key]; const k = new Kit();
  if (t === 'crate') { if (w === 0) { slab(k, 'book', 0, 1.9, 0, 1.9, 1.9, 1.3, 2, 0); deco(k, 'inkwell', 0, 1.9, 0, 0.55, 0); } else if (w === 1) deco(k, 'drum', 0, 0, 0, 1, 0), deco(k, 'drum', 0, 1.25, 0, 0.72, 0); else if (w === 3) deco(k, 'jar', 0, 0, 0, 1.12, 0, 0); else if (w === 4) slab(k, 'block', 0, 1.9, 0, 1.9, 1.9, 1.4, 1, 1), k.add(g.star(0.5, 0.05), C.red, 0, 0.95, 0.74, { noline: 1 }); else if (w === 5) k.add(g.box(1.9, 1.8, 1.3, 0.05), 0xfffdf6, 0, 0.9, 0, { g: 0.25 }).add(g.box(1.3, 0.09, 0.05, 0.01), C.ink, 0, 0.9, 0.67, { rz: 0.75, noline: 1 }).add(g.box(1.3, 0.09, 0.05, 0.01), C.ink, 0, 0.9, 0.67, { rz: -0.75, noline: 1 }); else { k.add(g.box(1.9, 1.9, 1.3, 0.1), C.stone, 0, 0.95, 0); k.add(g.cog(0.8, 0.3, 10), C.brass, 0, 1.05, 0.7, { rx: Math.PI / 2 }); k.add(g.box(2.05, 0.25, 1.45, 0.06), C.stoneD, 0, 1.95, 0); } }
  if (t === 'hurdle') { for (const s of [-1, 1]) k.add(g.box(0.22, 1, 0.3, 0.05), C.red, s * 0.95, 0.5, 0); k.add(g.box(2.1, 0.34, 0.16, 0.05), 0xf2c94e, 0, 0.72, 0.05); for (let i = 0; i < 6; i++) k.add(g.box(0.05, 0.18, 0.18, 0.01), C.ink, -0.8 + i * 0.32, 0.79, 0.06, { noline: 1 }); }
  if (t === 'blob') { k.add(g.sph(0.8, 14, 10), C.pink, 0, 0.7, 0, { g: 0.4 }); for (const s of [-1, 1]) { k.add(g.sph(0.15, 8, 6), C.white, s * 0.26, 0.92, 0.66); k.add(g.sph(0.07, 6, 5), C.ink, s * 0.26, 0.92, 0.8, { noline: 1 }); k.add(g.sph(0.26, 8, 6), C.pinkD, s * 0.7, 0.14, 0.2, { s: [1, 0.6, 1] }); } }
  if (t === 'key') { k.add(g.tor(0.38, 0.12, 7, 16, 7), C.gold, 0, 1.75, 0).add(g.cyl(0.11, 0.11, 1, 8), C.gold, 0, 0.9, 0).add(g.box(0.36, 0.16, 0.14, 0.03), C.gold, 0.2, 0.55, 0).add(g.box(0.28, 0.16, 0.14, 0.03), C.gold, 0.16, 0.85, 0); }
  if (t === 'wall') { const r = rng(9); k.add(g.box(7.4, 3.6, 0.8, 0.2), C.greyL, 0, 1.8, 0, { g: 0.3 }); for (let i = 0; i < 50; i++) k.add(g.box(1 + r() * 1.6, 0.08, 0.05, 0.01), r() < 0.5 ? C.grey : C.greyD, (r() - 0.5) * 6, 0.3 + r() * 3, 0.42, { rz: 0.6 + r() * 0.4, noline: 1, g: 0 }); }
  if (t === 'gate') { for (let i = 0; i < 8; i++) { k.add(g.cyl(0.14, 0.14, 3.3, 8), C.goldD, -3.2 + i * 0.914, 1.65, 0); k.add(g.cone(0.24, 0.5, 8), C.gold, -3.2 + i * 0.914, 3.5, 0); } for (const y of [0.5, 2.7]) k.add(g.box(7, 0.3, 0.3, 0.05), C.red, 0, y, 0); k.add(g.box(1.3, 1.2, 0.5, 0.15), C.gold, 0, 1.6, 0.1).add(g.cyl(0.17, 0.17, 0.56, 10), C.ink, 0, 1.7, 0.12, { rx: Math.PI / 2, noline: 1 }).add(g.box(0.16, 0.4, 0.56, 0.02), C.ink, 0, 1.45, 0.12, { noline: 1 }); }
  if (t === 'gap') k.add(g.box(6.8, 0.4, 5, 0.18), C.navy2, 0, -0.16, 0, { g: 0.3 }).add(g.box(6, 0.02, 0.14, 0.005), 0x8f9be0, 0, 0.05, 1.8, { noline: 1 });
  if (OB[t]) OB[t](k, w);
  return RG[key] = k.geo();
}
const arch = (k, x, c, d, sq) => { for (const s of [-1, 1]) k.add(g.box(0.24, 3, 0.5, 0.08), c, x + s * 0.98, 1.5, 0); k.add(g.box(2.2, 0.5, 0.56, 0.12), c, x, 3.1, 0); if (sq) k.add(g.box(0.7, 0.7, 0.4, 0.12), c, x, 3.75, 0); else k.add(g.sph(0.4, 12, 8), c, x, 3.65, 0).add(g.cone(0.32, 0.6, 10), c, x, 4.1, 0); for (const s of [-1, 1]) k.add(g.sph(0.07, 6, 5), C.ink, x + s * 0.14, 3.72, sq ? 0.2 : 0.38, { noline: 1 }); k.add(g.box(1.7, 0.03, 0.9, 0.01), d, x, 0.03, 0.2, { noline: 1, g: 0 }); };
const OB = {
  spring(k) { k.add(g.tube(Array.from({ length: 20 }, (_, i) => [Math.cos(i * 0.9) * 0.5, i / 19 * 0.42, Math.sin(i * 0.9) * 0.5]), 0.07, 60), C.greyD).add(g.cyl(0.95, 1, 0.2, 22), 0xf2c94e, 0, 0.5, 0).add(g.star(0.6, 0.02), C.red, 0, 0.61, 0, { rx: -Math.PI / 2, noline: 1, g: 0 }); },
  duet(k) { k.add(g.cyl(1, 1.08, 0.14, 24), C.ink, 0, 0.05, 0).add(g.cyl(0.88, 0.92, 0.22, 24), C.cream, 0, 0.06, 0, { noline: 1, g: 0 }).add(g.heart(0.52, 0.02), C.red, 0, 0.18, 0, { rx: -Math.PI / 2, noline: 1, g: 0 }); },
  slide(k) { k.add(g.box(1.9, 1.3, 1.2, 0.1), C.wood, 0, 0.98, 0).add(g.box(2, 0.22, 1.3, 0.05), C.woodD, 0, 1.62, 0).add(g.box(2, 0.22, 1.3, 0.05), C.woodD, 0, 0.42, 0); for (const s of [-1, 1]) { k.add(g.cyl(0.25, 0.25, 0.16, 12), C.ink, s * 0.6, 0.24, 0.55, { rx: Math.PI / 2 }); k.add(g.cone(0.26, 0.42, 3), C.gold, s * 0.52, 1.02, 0.62, { rz: -s * Math.PI / 2, s: [1, 1, 0.3], noline: 1 }); } },
  hang(k) { k.add(g.cyl(0.05, 0.05, 8, 5), C.ink, 0, 7, 0).add(g.lathe([[0.1, 1], [0.3, 0.95], [1, 0.2], [0.92, 0.16], [0, 0.6]], 16), C.greenD, 0, 2.15, 0).add(g.sph(0.32, 10, 8), 0xffeeb0, 0, 2.3, 0, { g: 0 }); },
  roller(k) { k.add(g.cyl(0.55, 0.55, 5.6, 18), 0xe0b274, 0, 0, 0, { rz: Math.PI / 2, g: 0.1 }); for (const s of [-1, 1]) k.add(g.cap(0.22, 0.6), C.red, s * 3.2, 0, 0, { rz: Math.PI / 2 }).add(g.box(5.2, 0.07, 0.07, 0.02), 0xa9713c, 0, s * 0.54, 0, { noline: 1 }); },
  mark(k) { k.add(g.tor(0.85, 0.09, 7, 20, 4), C.red, 0, 0.04, 0, { rx: Math.PI / 2, noline: 1, g: 0 }).add(g.cyl(0.5, 0.5, 0.02, 16), C.red, 0, 0.03, 0, { noline: 1, g: 0 }); },
  fall(k, w) { if (w === 3) k.add(g.cyl(1.05, 0.9, 0.36, 22), 0x3b4252, 0, 0.3, 0).add(g.cyl(0.9, 0.9, 0.05, 20), 0x5a6478, 0, 0.48, 0, { noline: 1 }).add(g.box(0.3, 0.16, 1.5, 0.06), C.red, 0, 0.4, 1.6, { rx: -0.2 }).add(g.sph(0.5, 12, 8), C.white, 0.15, 0.5, 0, { s: [1.2, 0.16, 1] }).add(g.sph(0.2, 10, 6), C.gold, 0.15, 0.56, 0, { s: [1, 0.6, 1], noline: 1 }); else deco(k, ['inkwell', 'drum', 'bell', '', 'top', 'sharpener'][w], 0, 0, 0, w === 2 ? 0.75 : 0.95, 0.3, 1); }
};
for (const n of [-1, 0, 1]) for (const s of [-1, 0, 1]) if (n !== s) OB['doors' + n + s] = k => { arch(k, n * LW, C.gold, 0xffe28a, 0); arch(k, s * LW, C.pink, 0xf9c3cd, 1); const m = 0 - n - s; k.add(g.box(2, 3.1, 0.5, 0.1), C.navy2, m * LW, 1.55, 0); for (const q of [-1, 1]) k.add(g.box(2.3, 0.3, 0.6, 0.06), C.cream, m * LW, 1.6, 0.02, { rz: q * 0.95, noline: 1 }); };
const SC = {}; // four stretches of scenery for each world, used again and again
export function scenery(w, v) {
  if (SC[w + '' + v]) return SC[w + '' + v]; LITE.on = true; const k = new Kit(), r = rng(w * 31 + v * 7 + 31);
  for (let z = 4; z < LEN; z += 13) for (const s of [-1, 1]) { const x = s * (13 + r() * 8), d = SIDES[w][Math.floor(r() * 5)], q = { lamp: 1.3, mug: 1.4, rocket: 1.7, cake: 1.5, teapot: 1.7, block: 1.5 }[d] || 2; if (d === 'cog') deco(k, d, x * 1.2, 3 + r() * 5, -z, 3.4, -s * 0.8); else { const h = r() * 2.5 - 1.5; slab(k, BASE[w], x, h, -z, 6.5, 6, 6, z, Math.floor(r() * 4)); deco(k, d, x, h, -z, q, -s * 0.6, Math.floor(r() * 3)); } }
  LITE.on = false; return SC[w + '' + v] = k.geo();
}
const roadMat = {};
export class RunView {
  constructor(R) { this.R = R; this.o = obj(); this.road = obj(); this.o.add(this.road); this.ch = new Map(); this.it = new Map(); }
  piece(n) {
    const R = this.R, z0 = n * LEN - 30, w = worldAt(R, z0 + LEN / 2), cs = ROAD[w], P = [], N = [], K = [], I = [], col = new THREE.Color(), gaps = R.ob.filter(q => q.t === 'gap' && q.z > z0 - 5 && q.z < z0 + LEN + 5); let k = 0;
    const quad = (a, b, c, d, nx, ny, hex, sh = 1) => { col.set(hex); for (const v of [a, b, c, d]) { P.push(...v); N.push(nx, ny, 0); K.push(col.r * sh, col.g * sh, col.b * sh); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; };
    for (const side of [0, 1]) for (let z = z0; z < z0 + LEN; z += 2) {
      if (z > R.end + 110 || gaps.some(q => Math.abs(q.z - z - 1) < 2.2)) continue; const xa = roadX(side, z), xb = roadX(side, z + 2), y = side ? -0.015 : 0; if (side && splitAt(z) === 0 && splitAt(z + 2) === 0) continue; const i = Math.round((z + 30) / 2);
      if (w === 3) for (const l of [-1, 0, 1]) { const q = LW * 1.09; quad([xa + l * q - q / 2, y, -z], [xa + l * q + q / 2, y, -z], [xb + l * q + q / 2, y, -z - 2], [xb + l * q - q / 2, y, -z - 2], 0, 1, cs[(i + l + 1) % 2]); } else quad([xa - HW, y, -z], [xa + HW, y, -z], [xb + HW, y, -z - 2], [xb - HW, y, -z - 2], 0, 1, w === 5 ? cs[0] : cs[i % 2]);
      if (w === 5) quad([xa - HW + 0.3, y + 0.01, -z - 0.9], [xa + HW - 0.3, y + 0.01, -z - 0.9], [xb + HW - 0.3, y + 0.01, -z - 1.02], [xb - HW + 0.3, y + 0.01, -z - 1.02], 0, 1, 0x8fb4d8);
      for (const s of [-1, 1]) { const e = [[xa + s * HW, -z], [xb + s * HW, -z - 2]], q = [[e[0][0], y, e[0][1]], [e[1][0], y, e[1][1]], [e[1][0], y - 1.2, e[1][1]], [e[0][0], y - 1.2, e[0][1]]]; if (s < 0) q.reverse(); quad(...q, s, 0, cs[2], 0.8); quad([xa + s * (HW - 0.12) - 0.12, y + 0.012, -z], [xa + s * (HW - 0.12) + 0.12, y + 0.012, -z], [xb + s * (HW - 0.12) + 0.12, y + 0.012, -z - 2], [xb + s * (HW - 0.12) - 0.12, y + 0.012, -z - 2], 0, 1, C.ink); if (i % 3 === 0 && w !== 3) { const X = s * LW / 2; quad([xa + X - 0.06, y + 0.012, -z], [xa + X + 0.06, y + 0.012, -z], [xb + X + 0.06, y + 0.012, -z - 1.6], [xb + X - 0.06, y + 0.012, -z - 1.6], 0, 1, w === 5 ? 0xe0776a : 0x9a7a52); } }
    }
    const o = obj(), pg = w === 5; if (k) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); q.setIndex(I); const m = meshOf(q, { line: false, shadow: false, mat: roadMat[pg] || (roadMat[pg] = toon({ side: THREE.DoubleSide }, pg)) }); m.frustumCulled = false; o.add(m); o.q = q; }
    PAGE.on = pg; const s = meshOf(scenery(w, ((n * 7 + w) % 4 + 4) % 4), { shadow: false }); PAGE.on = false; s.position.z = -z0; o.add(s); this.road.add(o); return o;
  }
  update(t, dt) {
    const R = this.R, d = R.d; this.road.position.z = d; const a = Math.floor((d - 10) / LEN), b = Math.floor((d + 140) / LEN); let made = 0;
    for (let n = a; n <= b; n++) if (!this.ch.has(n) && (made < 1 || n < a + 2 || this.fresh === undefined)) { this.ch.set(n, this.piece(n)); made++; } this.fresh = 1;
    for (const [n, o] of this.ch) if (n < a || n > b + 1) { this.road.remove(o); if (o.q) o.q.dispose(); this.ch.delete(n); }
    for (let k = R.i0; k < R.ob.length; k++) {
      const e = R.ob[k], q = e.z - d; if (q > 92) break; let m = this.it.get(k); if (q < -14) { if (m) { this.road.remove(m); this.it.delete(k); } continue; }
      if (!m) { const st = STARY[e.t] !== undefined; PAGE.on = worldAt(R, e.z) === 5 && ['crate', 'fall', 'hurdle', 'slide'].includes(e.t); m = meshOf(st ? STAR() : runGeo(e.t === 'doors' ? 'doors' + e.to.join('') : e.t, worldAt(R, e.z))); PAGE.on = false; m.st = st; m.position.set(roadX(e.side, e.z) + (['wall', 'gap', 'gate', 'doors', 'roller'].includes(e.t) ? 0 : e.lane * LW), st ? 1 + STARY[e.t] : e.t === 'roller' ? 0.55 : 0, -e.z); if (e.t === 'fall') { m.mk = meshOf(runGeo('mark', 0), { line: false, shadow: false }); m.mk.position.copy(m.position); this.road.add(m.mk); } this.road.add(m); this.it.set(k, m); }
      let v = true; if (e.t === 'gap') { v = !!e.done; if (v) { e.pk = Math.min(1, (e.pk || 0) + dt * 6); m.scale.setScalar(Math.max(0.01, e.pk)); } } else if (e.done) { e.pk = (e.pk || 0) + dt * 5; v = e.pk < 1; m.scale.y = Math.max(0.01, 1 - e.pk); }
      if ((m.st || e.t === 'key') && e.got) v = false; m.visible = v; if (!v) continue;
      if (m.st || e.t === 'key') m.rotation.y = t * 3; else if (e.t === 'blob') m.scale.set(1 + Math.sin(t * 9 + e.i) * 0.06, e.done ? m.scale.y : 1 - Math.sin(t * 9 + e.i) * 0.06, 1);
      else if (e.t === 'slide') { m.position.x = roadX(e.side, e.z) + laneX(e, q); m.rotation.z = Math.cos(q * 0.17) * 0.05; } else if (e.t === 'roller') { m.position.z = -e.z - Math.max(-8, q * 0.6); m.rotation.x = -q * 2.6; }
      else if (e.t === 'fall') { m.position.y = Math.max(0, (q - 5) * 0.95); m.mk.visible = q > 3 && q < 46; m.mk.scale.setScalar(clamp(1.6 - q * 0.015 + Math.sin(t * 14) * 0.08, 0.4, 1.7)); m.rotation.y = q > 5 ? q * 0.2 : 1; if (q <= 5 && !e.hitG) { e.hitG = 1; this.thud = 1; } }
      else if (e.t === 'spring') { e.sq = Math.max(0, (e.sq || 0) - dt * 2.5); m.scale.y = 1 + Math.sin((1 - e.sq) * 14) * e.sq * 1.4; } else if (e.t === 'duet') { e.sq = Math.max(0, (e.sq || 0) - dt); m.position.y = e.sq > 0 ? -0.08 : 0; m.scale.setScalar(1 + Math.sin(t * 6) * 0.04); } else if (e.t === 'hang') { m.rotation.z = Math.sin(t * 2.2 + e.i) * 0.06; m.visible = q > -1; } else if (e.t === 'doors') m.visible = q > -1.5;
      if (e.t === 'fall' && q < 0) m.mk.visible = false;
    }
  }
}
