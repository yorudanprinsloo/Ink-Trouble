// Takes little photos of 3D things: faces for the speech bubbles, hats for the wardrobe, stickers.
import { THREE, C, Kit, g } from './gfx.js';
import { Hero, BossView, FoeView, hatGeo } from './models.js';
import { BOSSES } from './boss.js';
import { deco } from './world.js';
import { meshOf } from './gfx.js';

let ren = null; const RT = {}, cam = new THREE.PerspectiveCamera(30, 1, 0.1, 90), old = new THREE.Color(), done = {}, faces = [];
function snap(o, S, set) {
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xbb9977, 1.4)); const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(3, 6, 8); s.add(l, o); s.updateMatrixWorld(true); set(cam);
  const rt = RT[S] || (RT[S] = new THREE.WebGLRenderTarget(S, S, { samples: 4 })), buf = new Uint8Array(S * S * 4), al = ren.getClearAlpha(), sh = ren.shadowMap.autoUpdate; ren.getClearColor(old); ren.setClearColor(0, 0); ren.shadowMap.autoUpdate = false;
  ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, S, S, buf); ren.setRenderTarget(null); ren.setClearColor(old, al); ren.shadowMap.autoUpdate = sh; s.remove(o);
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) { const a = ((S - 1 - y) * S + q) * 4, b = (y * S + q) * 4, A = buf[a + 3] || 1; for (let k = 0; k < 3; k++) d.data[b + k] = 255 * Math.pow(Math.min(1, buf[a + k] / A), 1 / 2.2); d.data[b + 3] = buf[a + 3]; } x.putImageData(d, 0, 0); return c.toDataURL();
}
const still = (i, look) => { const h = new Hero(i); h.dress(look); h.update({ anim: 1, vx: 0, vz: 0, vy: 0, onG: true, face: i ? -0.3 : 0.3, emoT: 0, shootT: 0, inv: 0, dashT: 0, held: 0 }, 0.016, { solid: 1 }); return h.o; };
export function heroFace(i, look) { const k = 'f' + i + (look.hat || '') + (look.col || 0); return done[k] || (done[k] = snap(still(i, look), 256, c => { const u = look.hat ? 0.22 : 0; c.position.set(0, 1.05 + u, 3.5 + u * 2.4); c.lookAt(0, 0.86 + u, 0); })); }
export function portraits(r) {
  ren = r; faces.push(heroFace(0, {}), heroFace(1, {}));
  BOSSES.forEach((d, i) => { const b = new BossView(i, d); for (let k = 0; k < 30; k++) b.update({ x: 0, y: 0, arm: [0, 0, 0, 0], ph: 1, act: 0, tele: 0, hit: 0, hopT: 0 }, 0.05, 1, 0, {}); b.arms.forEach(a => { a.h.mesh.visible = a.gl.visible = false; }); const y = [3.9, 3.4, 6, 4.3, 6.4, 5.3][i]; faces.push(snap(b.o, 256, c => { c.position.set(-1, y + 0.6, [15.5, 15.5, 15.5, 17, 16, 16][i]); c.lookAt(0, y, 0); })); });
  return faces;
}

// Pictures by name. Each is taken the first time somebody looks at it.
const box = new THREE.Box3(), mid = new THREE.Vector3(), sz = new THREE.Vector3();
const fit = (o, turn = 0.45, up = 0.3) => c => { box.setFromObject(o); box.getCenter(mid); const r = box.getSize(sz).length() / 2, d = r / Math.sin(0.262) * 0.93; c.position.set(mid.x + Math.sin(turn) * d * Math.cos(up), mid.y + Math.sin(up) * d, mid.z + Math.cos(turn) * d * Math.cos(up)); c.lookAt(mid); };
const kit = f => { const k = new Kit(); f(k); return k.mesh(); };
const MAKE = {
  hat: k => [meshOf(hatGeo(k)), 0.4, 0.22], foe: k => { const f = new FoeView(k); f.update({ x: 0, y: 0, z: 0, y0: 0, face: 0, st: 'go', t: 1, id: 1, sd: 1, v: 0, fl: 0, sh: 1, grab: -1 }, 0.02, 1); return [f.o, 0.35, 0.18]; }, deco: k => [kit(q => deco(q, k, 0, 0, 0, 1, 0)), 0.5, 0.28],
  star: n => [kit(k => { k.add(g.star(1, 0.3), C.gold, 0, 0, 0); if (n > 1) k.add(g.star(0.6, 0.3), C.red, 1.1, -0.5, 0.2).add(g.star(0.5, 0.3), C.pink, -1.1, -0.6, 0.2); }), 0.25, 0.1], heart: () => [kit(k => k.add(g.heart(1, 0.4), C.red, 0, 0, 0)), 0.25, 0.1],
  wing: () => [kit(k => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(g.sph(0.5 - i * 0.1, 12, 8), C.white, s * (0.5 + i * 0.35), 0.1 + i * 0.22, 0, { s: [1.3, 0.55, 0.3], rz: s * 0.5 }); k.add(g.heart(0.45, 0.25), C.red, 0, 0, 0.1).add(g.tor(0.4, 0.06, 7, 20, 6), C.gold, 0, 0.95, 0, { rx: 1.3 }); }), 0.15, 0.1],
  cup: () => [kit(k => { k.add(g.lathe([[0, 0], [0.55, 0], [0.6, 0.12], [0.16, 0.3], [0.14, 0.7], [0.5, 1.0], [0.75, 1.5], [0.8, 2], [0.68, 2], [0, 1.2]], 20), C.gold, 0, 0, 0); for (const s of [-1, 1]) k.add(g.tor(0.32, 0.07, 7, 16, 6), C.goldD, s * 0.85, 1.5, 0); k.add(g.sph(0.62, 14, 8), C.navy2, 0, 1.95, 0, { s: [1, 0.25, 1] }).add(g.star(0.28, 0.08), C.red, 0, 1.45, 0.72, { rx: -0.2 }); }), 0.35, 0.2],
  page: n => [kit(k => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.28; k.add(g.box(1.5, 2, 0.06, 0.03), C.cream, a * 1.6, 0, i * 0.12, { rz: -a }); for (let j = 0; j < 4; j++) k.add(g.box(1 - (j === 3 ? 0.4 : 0), 0.07, 0.03, 0.01), C.grey, a * 1.6 + (j === 3 ? -0.2 : 0) + Math.sin(a) * (0.5 - j * 0.3), 0.5 - j * 0.32, i * 0.12 + 0.045, { rz: -a, noline: 1 }); } }), 0.2, 0.08]
};
function badge(txt, gold) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.rotate(-0.12); x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 14 * Math.PI, r = i % 2 ? 48 : 58; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = gold ? '#f0b13c' : '#c9402f'; x.strokeStyle = '#1c1822'; x.lineWidth = 6; x.lineJoin = 'round'; x.stroke(); x.fill(); x.font = '400 56px Ranchers'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#1c1822'; x.lineWidth = 10; x.strokeText(txt, 0, 4); x.fillStyle = '#fff3d6'; x.fillText(txt, 0, 4); return c.toDataURL(); }
export function picture([k, v, w]) {
  const id = [k, v, w].join(); if (done[id]) return done[id]; if (k === 'boss') return faces[2 + v]; if (k === 'txt') return done[id] = badge(v, w);
  const [o, t, u] = MAKE[k](v); return done[id] = snap(o, 128, fit(o, t, u));
}
