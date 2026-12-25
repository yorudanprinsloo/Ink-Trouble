// Puts the game state on screen in 3D: scene, camera, effects.
import { THREE, C, U, Kit, g, meshOf, MAT, OUT, flashMat, makeSky, inkSea, paint, toon } from './gfx.js';
import { G, NETX, VIEW, clamp, lerp, hyp, groundAt, HITS, NIB } from './core.js';
import { Hero, FoeView, BossView, big } from './models.js';
import { LevelView, PAL, deco, slab, badge, sprite } from './world.js';
import { RunView } from './runview.js';
import { FlyView } from './flyview.js';
import { PartyView } from './partyview.js';
import { TRAILS } from './wear.js';
import { BUL2, WHOLE, POSE, CupView } from './world2.js';
import { BOSSES, BZ } from './boss.js';
import { bossOn, lookAt, roadX, worldAt } from './run.js';
import { LOCAL } from './game.js';
import { SFX, MUS } from './audio.js';

export const V = { ren: null, scene: null, cam: null, shake: 0, q: 0, ms: 16, look: 0, pops: [], hub: null, near: 0 };
let fv, pv = null, hub = 0, hearts = [], rings = [], tr = [0, 0], cups = null, grab = [], sky, sea, sun, hemi, heroes, lv, rv, bv, foes = new Map(), buls = new Map(), epoch = -1, focus = new THREE.Vector3(), cpos = new THREE.Vector3(0, 8, 12), snap = true, blob = [], ret, tagS, marks, parts, shotsI, padM = [], pudM = [], flood, menuG, tags = [], T = 0;
const obj = () => new THREE.Object3D(), D = new THREE.Object3D(), col = new THREE.Color();
export function initView(cv) {
  const r = V.ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
  const s = V.scene = new THREE.Scene(); s.fog = new THREE.Fog(0xe9d9b4, 34, 100); V.cam = new THREE.PerspectiveCamera(48, 2, 0.3, 260); sky = makeSky(); s.add(sky); sea = inkSea(); s.add(sea);
  hemi = new THREE.HemisphereLight(0xffffff, 0x886655, 1.2); s.add(hemi); sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05; s.add(sun, sun.target);
  heroes = [new Hero(0), new Hero(1)]; heroes.forEach(h => s.add(h.o)); grab = [0, 1].map(() => { const m = big(7.5); m.visible = false; s.add(m); return m; });
  const disc = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2); blob = [0, 1].map(() => { const m = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); s.add(m); return m; });
  ret = [badge('INK!', '#8f9be0'), badge('RUB!', '#f28fa0')].map(t => { const q = sprite(t, 2.6, 1.3); q.visible = false; s.add(q); return q; }); tags = [badge('NIB', '#f0b13c'), badge('SMUDGE', '#f28fa0')].map(t => { const q = sprite(t, 1.5, 0.75); s.add(q); return q; });
  const ring = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2); marks = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xc9402f, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); const f = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: 0xc9402f, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.add(f); m.f = f; m.visible = false; s.add(m); return m; });
  parts = new Parts(s); shotsI = [new Kit().add(g.sph(0.17, 8, 6), C.navy2, 0, 0, 0).add(g.cone(0.13, 0.4, 8), C.navy2, 0, 0, -0.2, { rx: -Math.PI / 2 }).geo(), new Kit().add(g.box(0.28, 0.28, 0.28, 0.08), C.pink).geo()].map(q => Array.from({ length: 14 }, () => { const m = meshOf(q, { shadow: false }); m.visible = false; s.add(m); return m; }));
  const pg = new Kit().add(g.cyl(1.15, 1.05, 0.22, 20), C.navy2, 0, -0.11, 0).geo(); padM = Array.from({ length: 5 }, () => { const m = meshOf(pg); m.visible = false; s.add(m); return m; }); const ug = new Kit().add(g.cyl(1.2, 1.25, 0.05, 18), C.navy2, 0, 0.02, 0, { s: [1, 1, 0.85] }).add(g.sph(0.35, 8, 6), C.navy2, 0.9, 0.02, 0.6, { s: [1, 0.12, 1] }).geo(); pudM = Array.from({ length: 10 }, () => { const m = meshOf(ug, { shadow: false }); m.visible = false; s.add(m); return m; });
  rings = [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xf0b13c, transparent: true, depthWrite: false })); o.visible = false; s.add(o); return { o, t: 1, r: 1 }; }); const hg = new Kit().add(g.heart(0.42, 0.2), C.red, 0, 0, 0).geo(); hearts = [0, 1, 2].map(() => { const m = meshOf(hg); m.visible = false; s.add(m); return m; });
  flood = new THREE.Mesh(new THREE.PlaneGeometry(33, 32, 24, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x10143a, transparent: true, opacity: 0.93 })); flood.visible = false; s.add(flood); buildMenu(); resize(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
}
const DPR = [2, 1.5, 1.15, 0.85];
export function resize() { const w = V.w = innerWidth, h = V.h = innerHeight; V.ren.setPixelRatio(Math.min(devicePixelRatio || 1, DPR[V.q])); V.ren.setSize(w, h, false); V.cam.aspect = w / h; V.cam.fov = w / h < 1.5 ? 58 : 47; V.cam.updateProjectionMatrix(); }
function quality(ms) { V.ms += (ms - V.ms) * 0.03; V.n = (V.n || 0) + 1; if (V.n > 90 && V.ms > 24 && V.q < 3 && !V.lock) { V.q++; V.n = 0; V.ms = 16; if (V.q >= 2) sun.castShadow = false; resize(); } }

class Parts { // little cartoon bits: ink, crumbs, dust, stars
  constructor(s) { this.k = [new Kit().add(g.sph(1, 8, 6), C.white).geo(), new Kit().add(g.box(1.5, 1.5, 1.5, 0.2), C.white).geo(), new Kit().add(g.star(1.3, 0.4), C.white).geo()].map(q => { const m = new THREE.InstancedMesh(q, MAT, 90), l = new THREE.InstancedMesh(q, OUT, 90); l.instanceMatrix = m.instanceMatrix; m.frustumCulled = l.frustumCulled = false; m.count = l.count = 0; for (let i = 0; i < 90; i++) m.setColorAt(i, col.set(0xffffff)); s.add(m, l); return { m, l, p: [] }; }); }
  emit(t, n, x, y, z, c, sp, sz, up = 0, life = 0.6) { const k = this.k[t]; for (let i = 0; i < n; i++) { if (k.p.length > 88) k.p.shift(); const a = Math.random() * 6.283, e = Math.random() * 1.4 - 0.3, v = sp * (0.4 + Math.random() * 0.6); k.p.push({ x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + up, vz: Math.sin(a) * Math.cos(e) * v, s: sz * (0.5 + Math.random() * 0.7), t: 0, l: life * (0.6 + Math.random() * 0.6), c: Array.isArray(c) ? c[i % c.length] : c, r: Math.random() * 6, g: t === 0 && c === C.cream ? 0 : 1 }); } }
  step(dt) { for (const k of this.k) { let n = 0; for (let i = k.p.length - 1; i >= 0; i--) { const p = k.p[i]; p.t += dt; if (p.t > p.l) { k.p.splice(i, 1); continue; } p.vy -= 16 * dt * p.g; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = p.t / p.l; D.position.set(p.x, p.y, p.z); D.rotation.set(p.r + p.t * 6, p.r, p.t * 5); D.scale.setScalar(p.s * (1 - q * q)); D.updateMatrix(); k.m.setMatrixAt(n, D.matrix); k.m.setColorAt(n, col.set(p.c)); n++; } k.m.count = k.l.count = n; k.m.instanceMatrix.needsUpdate = true; if (k.m.instanceColor) k.m.instanceColor.needsUpdate = true; } }
}
VIEW.fx = (k, x, y, z, a) => {
  if (!parts) return; const P = parts;
  if (k === 'dust') P.emit(0, 5, x, y + 0.1, z, C.cream, 2, 0.17, 0.8, 0.45); else if (k === 'ink') P.emit(0, 14, x, y, z, C.navy2, 5, 0.2, 3); else if (k === 'ink1') P.emit(0, 4, x, y, z, C.navy2, 3.4, 0.12, 1, 0.35); else if (k === 'crumb') P.emit(1, 3, x, y, z, [C.pink, C.greyL], 3.2, 0.09, 1, 0.4); else if (k === 'rub') P.emit(1, 18, x, y, z, [C.pink, C.greyL, C.cream], 6, 0.17, 3); else if (k === 'splat') P.emit(0, 16, x, y, z, C.navy2, 6, 0.24, 2.5); else if (k === 'splash') P.emit(0, 14, x, y, z, C.navy2, 4, 0.22, 6);
  else if (k === 'star') P.emit(2, 9, x, y, z, [C.gold, 0xffe28a], 5, 0.17, 3, 0.7); else if (k === 'hit') P.emit(2, 6, x, y, z, [C.red, C.cream], 6, 0.2, 2, 0.45); else if (k === 'scrib') P.emit(1, 12, x, y, z, [C.greyL, C.grey], 4, 0.14, 2); else if (k === 'boom') { for (let i = 0; i < 6; i++) P.emit(i % 3, 24, x + (Math.random() - 0.5) * 16, y + 1, z + (Math.random() - 0.5) * 12, [C.gold, C.pink, C.navy2, C.cream], 11, 0.35, 5, 1); } else if (k === 'ring') { const m = rings.find(q => q.t >= 1) || rings[0]; Object.assign(m, { t: 0, r: a || 3 }); m.o.position.set(x, 0.15, z); P.emit(0, 12, x, 0.6, z, [C.navy2, C.pink], 9, 0.2, 2, 0.4); } else if (k === 'rshot') { V.rs = V.rs || []; V.rs.push({ x, y, z: 0, id: a, t: 0 }); }
};
VIEW.dress = (i, l) => { if (heroes) heroes[i].dress(l); };
VIEW.sfx = (n, id) => SFX.play(n, id); VIEW.shake = a => { V.shake = Math.min(1.3, V.shake + a); };
VIEW.pop = (txt, x, y, z, c) => { V.pops.push({ txt, x, y, z, c, t: 0 }); };

function buildMenu() { // the title scene: our two heroes on a desk with Blotto looming behind
  menuG = obj(); const k = new Kit(); slab(k, 'desk', 0, 0, -6, 46, 2, 26); slab(k, 'book', 8.4, 1.3, -6.5, 7, 1.3, 5, 3, 0); slab(k, 'book', 8, 2.6, -6.6, 6, 1.3, 4.4, 4, 1); deco(k, 'inkwell', 8.2, 2.6, -6.6, 1.2, 0); deco(k, 'pencils', -9.2, 0, -5.5, 1.5, 0); deco(k, 'lamp', -15, 0, -12, 1.8, 0.2); deco(k, 'horn', 16, 0, -12, 1.8, -0.5); deco(k, 'eraser', 6.6, 0, -0.4, 0.55, 0.5); menuG.add(k.mesh()); menuG.bs = [0, 1, 2, 3, 4, 5].map(i => { const b = new BossView(i, BOSSES[i]); b.o.position.set(0, 0, -11); menuG.add(b.o); return b; }); V.scene.add(menuG); menuG.cup = meshOf(cupG()); menuG.cup.scale.setScalar(1.5); menuG.cup.position.set(0, 0, 0.6); menuG.add(menuG.cup);
}
// k: how far to go towards that world's colours (1: all the way, now)
function theme(w, k = 1) { const p = PAL[w], u = sky.material.uniforms, to = (c, h) => c.lerp(col.set(h), k), n = (a, b) => a + (b - a) * k; to(V.scene.fog.color, p.fog); to(U.fogC.value, p.fog); to(u.a.value, p.a); to(u.b.value, p.b); to(u.c.value, p.c); u.st.value = p.stars ? 1 : 0; to(hemi.color, p.hemi); to(hemi.groundColor, p.grd); hemi.intensity = n(hemi.intensity, p.hi); to(sun.color, p.sun); sun.intensity = n(sun.intensity, p.si); to(sea.material.uniforms.a.value, p.sea); U.bw.value = n(U.bw.value, w === 5 ? 1 : 0); V.world = w; if (G.mut.dark && G.kind) { // lantern light: everything past the two of you fades into the night
    for (const c of [V.scene.fog.color, U.fogC.value, u.a.value, u.b.value, u.c.value]) c.set(0x0f0b1c); u.st.value = 1; hemi.intensity *= 0.72; sun.intensity *= 0.62; } const D2 = G.mut.dark && G.kind; U.fogN.value = V.scene.fog.near = D2 ? 13 : 30; U.fogF.value = V.scene.fog.far = D2 ? (G.kind === 'run' ? 34 : 25) : 95; }
function clearStage() { if (fv) V.scene.remove(fv.o); fv = null; if (lv) V.scene.remove(lv.o); if (rv) V.scene.remove(rv.o); if (bv) V.scene.remove(bv.o); [lv, rv].forEach(q => q && q.o.traverse(m => { if (m.geometry && m.material !== undefined && m.isMesh && !m.isSprite) { if (m.material.map) m.material.map.dispose(); } })); lv = rv = bv = cups = pv = null; for (const f of foes.values()) V.scene.remove(f.o); foes.clear(); for (const b of buls.values()) V.scene.remove(b); buls.clear(); }
const cupG = () => new Kit().add(g.lathe([[0, 0], [0.55, 0], [0.6, 0.12], [0.16, 0.3], [0.14, 0.7], [0.5, 1.0], [0.75, 1.5], [0.8, 2], [0.68, 2], [0, 1.2]], 20), C.gold, 0, 0, 0).add(g.tor(0.32, 0.07, 7, 16, 6), C.goldD, -0.85, 1.5, 0).add(g.tor(0.32, 0.07, 7, 16, 6), C.goldD, 0.85, 1.5, 0).add(g.sph(0.62, 14, 8), C.navy2, 0, 1.95, 0, { s: [1, 0.25, 1] }).add(g.star(0.28, 0.08), C.red, 0, 1.45, 0.72, { rx: -0.2 }).geo();
function build() {
  clearStage(); epoch = G.epoch; snap = true; document.body.classList.toggle('film', !!(G.mut.film && G.kind)); V.sy = undefined; if (!G.kind) { V.mw = -1; return; } theme(G.world);
  if (G.kind === 'fly') { fv = new FlyView(G.fly); V.scene.add(fv.o); bv = new BossView(4, BOSSES[4]); bv.o.visible = false; V.scene.add(bv.o); }
  else if (G.kind === 'run') { rv = new RunView(G.run); V.scene.add(rv.o); bv = new BossView(G.world, BOSSES[G.world]); V.scene.add(bv.o); } else { lv = new LevelView(G.L); V.scene.add(lv.o); if (G.party) { pv = new PartyView(); lv.o.add(pv.o); } if (G.boss) { bv = new BossView(G.boss.i, BOSSES[G.boss.i]); bv.o.position.z = BZ; V.scene.add(bv.o); if (G.boss.i === 4) { cups = new CupView(); lv.o.add(cups.o); } } }
}
const BG = {};
function bulMesh(b) {
  if (WHOLE[b.k]) { const o = WHOLE[b.k](b); V.scene.add(o); return o; }
  const k = b.k, id = k + (b.pink ? 1 : 0) + (b.dbl ? 'd' : '') + (b.c ?? ''); if (!BG[id]) { const q = new Kit(), c = b.pink ? C.pink : C.navy2;
    if (k === 'blot') q.add(g.sph(1, 12, 9), C.navy2).add(g.sph(0.25, 6, 5), C.white, -0.4, 0.5, 0.6, { noline: 1 }); else if (k === 'drop') q.add(g.sph(1, 10, 8), c).add(g.cone(0.85, 1.7, 10), c, 0, 0, -0.95, { rx: -Math.PI / 2 }).add(g.sph(0.25, 6, 5), C.white, -0.35, 0.5, 0.5, { noline: 1 });
    else if (k === 'note') { const c2 = b.pink ? C.pink : C.ink; q.add(g.sph(1, 10, 8), c2, 0, 0, 0, { s: [1.15, 0.85, 0.9] }).add(g.cyl(0.14, 0.14, 2.6, 6), c2, 0.95, 1.3, 0).add(g.box(1, 0.5, 0.2, 0.1), c2, 1.35, 2.4, 0, { rz: -0.5 }); } else if (k === 'record') q.add(g.cyl(1, 1, 0.22, 24), C.ink, 0, 0, 0, { rz: Math.PI / 2 }).add(g.cyl(0.36, 0.36, 0.27, 14), C.red, 0, 0, 0, { rz: Math.PI / 2 }).add(g.tor(0.7, 0.03, 7, 20, 4), 0x6b6478, 0.12, 0, 0, { ry: Math.PI / 2, noline: 1 }).add(g.tor(0.7, 0.03, 7, 20, 4), 0x6b6478, -0.12, 0, 0, { ry: Math.PI / 2, noline: 1 });
    else if (k === 'gear') q.add(g.cog(1.1, 0.5, 9), b.pink ? C.pink : C.brass, 0, 0, 0); else if (k === 'bar') { const L = 15; q.add(g.box(0.34, 0.36, L, 0.12), C.goldD, 0, 0.36, b.dbl ? 0 : L / 2, b.dbl ? { s: [1, 1, 2] } : {}); for (const s of b.dbl ? [-1, 1] : [1]) for (const d of [4, 8, 12]) q.add(g.cyl(0.3, 0.3, 0.5, 10), C.gold, 0, 0.36, s * d); q.add(g.cyl(0.8, 0.9, 0.9, 18), C.red, 0, 0.45, 0); } else if (k === 'pend') q.add(g.sph(1.5, 18, 12), C.gold, 0, 1.4, 0, { s: [1, 1, 0.5] }).add(g.star(0.9, 0.2), C.goldD, 0, 1.4, 0.75).add(g.cyl(0.14, 0.14, 16, 8), C.goldD, 0, 10, 0); else if (k === 'ring') q.add(g.tor(1, 0.06, 7, 48, 6), C.gold, 0, 0, 0, { rx: Math.PI / 2 }); else if (BUL2[k]) BUL2[k](q, b); BG[id] = q.geo(); }
  const m = meshOf(BG[id], { recv: false, shadow: !['ring'].includes(k) }); if (b.r) m.scale.setScalar(b.r * (k === 'drop' || k === 'note' ? 1.05 : 1)); V.scene.add(m); return m;
}
const mine = () => NETX.role === 'local' ? LOCAL.active : NETX.me;
export function draw(dt, ms, ui) {
  if (innerWidth !== V.w || innerHeight !== V.h) resize(); // Safari's bars come and go without always saying so
  T += dt; U.time.value = T; quality(ms); if (epoch !== G.epoch || (!G.kind) !== (!lv && !rv && !fv)) { if (G.kind || lv || rv || fv || epoch === -1) build(); epoch = G.epoch; }
  const menu = !G.kind; menuG.visible = menu; if (!rv) grab.forEach(m => { m.visible = false; }); const st = G.st; U.bend.value.set(0, 0); V.look = 0; flood.visible = false; sea.material.uniforms.off.value.set(0, 0);
  const me = G.p[mine()], ot = G.p[1 - mine()]; for (const r of ret) r.visible = false;
  if (!menu && V.cam.view) { V.cam.clearViewOffset(); hub = 0; } if (menu) { menuScene(dt); } else if (fv) flyScene(dt, me, st);
  else {
    const run = !!rv; heroes.forEach(h => { h.o.rotation.x = h.o.rotation.z = 0; }); G.p.forEach((p, i) => { const h = heroes[i], near = run && Math.abs(G.p[0].x - G.p[1].x) < 1 ? (i ? 0.48 : -0.48) : 0; p.sx = (p.sx || 0) + (near - (p.sx || 0)) * Math.min(1, dt * 9); h.o.scale.setScalar(1); h.o.position.set(p.x + (run ? p.sx : 0), p.y, run ? 0 : p.z); if (run && st !== 'play') { p.anim += dt; } const q = st === 'win' ? Object.assign({}, p, { emoT: G.party && G.party.win === 1 - i ? 0 : 1, onG: p.onG }) : p; if (p.stun > 0) h.o.rotation.z = Math.sin(T * 28) * 0.22; trail(i, p, dt, run); h.update(q, dt, { run: run && (st === 'play' || st === 'intro'), solid: st === 'win', big: G.mut.big }); if (run && V.lk > 0.5) h.o.rotation.y = 0; 
      const gy = run ? 0 : groundAt(p.x, p.y + 0.3, p.z), b = blob[i]; b.visible = gy > -50 && !p.down; b.position.set(p.x, gy + 0.03, run ? 0 : p.z); b.scale.setScalar(clamp(0.52 - (p.y - gy) * 0.05, 0.25, 0.52)); const s = tags[i]; s.visible = !run && st === 'play' && (i !== mine() || G.time < 7); s.position.set(p.x, p.y + 2.6 + (p.down ? 0.5 : 0), p.z); });
    if (lv) level(dt, me); if (pv) pv.update(T, dt); if (rv) runScene(dt, me, st); if (bv && G.boss) { const b = G.boss; if (NETX.role === 'client' && b.nx !== undefined) b.x += (b.nx - b.x) * Math.min(1, dt * 6); bv.update(b, dt, T, me.x, { flash: flashMat }); bv.o.visible = !(b.sp && b.sp.k === 'cups'); if (cups) cups.update(b, dt, T); }
    entities(dt); if (!run) camera(dt, me, ot, st);
  }
  V.shake = Math.max(0, V.shake - dt * 1.9); const sk = V.shake * V.shake * 0.5; V.cam.position.x += Math.sin(T * 61) * sk; V.cam.position.y += Math.cos(T * 53) * sk; sky.position.copy(V.cam.position); parts.step(menu || !G.paused ? dt : 0);
  U.ha.value.copy(heroes[0].o.position); U.hb.value.copy(heroes[1].o.position); U.ha.value.y += 0.8; U.hb.value.y += 0.8;
  sun.target.position.copy(focus); sun.position.set(focus.x + 12, focus.y + 30, focus.z + 14); if (menu) sea.position.y = -20; if (!V.norender) V.ren.render(V.scene, V.cam);
}
function trail(i, p, dt, run) { // stars, bubbles or whatever this friend likes to leave behind
  const t = TRAILS[heroes[i].trail]; if (!t || !(run || hyp(p.vx, p.vz) > 2.5) || p.down || G.st !== 'play') return; tr[i] += dt * t.n; while (tr[i] > 1) { tr[i]--; parts.emit(t.k, 1, p.x + (p.sx || 0) + (Math.random() - 0.5) * 0.5, p.y + 0.35 + Math.random() * 0.5, run ? 0.4 : p.z, t.c[Math.floor(T * 9 + Math.random() * 1.5) % t.c.length], 0.7, t.s * 1.5, t.up, 0.8); }
}
const LINE = [[-9.6, -5.4], [-6.1, -7.4], [-2.2, -8.6], [2, -8.6], [6, -7.4], [9.4, -5.2]]; // where the six bosses stand for the last picture
function menuScene(dt) {
  const H = V.hub, fin = G.st === 'end' || G.st === 'story' && G.story && G.story.id === 'end', dress = H && H.tab === 'dress', k = snap ? 1 : 1 - Math.exp(-dt * 7), hold = { arm: [0, 0, 0, 0], ph: 0, hit: 0, tele: 0, hopT: 0, y: 0 }; hub += ((H ? 1 : 0) - hub) * k;
  // the panel covers the right half, so slide the picture over to the left
  if (hub > 0.004) V.cam.setViewOffset(V.w, V.h, V.w * 0.235 * hub, 0, V.w, V.h); else if (V.cam.view) V.cam.clearViewOffset();
  heroes.forEach((h, i) => {
    const s = i ? 1 : -1, on = dress && H.who === i, x = dress ? (on ? 0 : s * 4.4) : s * (fin ? 1.5 : 2.9), z = dress ? (on ? 5.4 : 0.4) : 2.6, jump = H && H.tab === 'party' ? Math.max(0, Math.sin(T * 5 + i * 1.6)) : fin ? Math.max(0, Math.sin(T * 6 + i * 2)) * 0.8 : 0; h.mx = h.mx === undefined || snap ? x : h.mx + (x - h.mx) * k; h.mz = h.mz === undefined || snap ? z : h.mz + (z - h.mz) * k;
    h.o.rotation.x = h.o.rotation.z = 0; h.o.position.set(h.mx, jump * 0.7, h.mz); h.o.scale.setScalar(fin ? 1.25 : 1.45); h.update({ anim: (G.p[i].anim += dt), vx: 0, vz: 0, vy: 0, onG: jump < 0.05, face: dress && on ? Math.sin(T * 0.9) * 0.75 : -s * 0.35, emoT: fin || (T + i * 2.5) % 5 < 1 ? 1 : 0, shootT: 0, inv: 0, dashT: 0, held: 0, id: i }, dt, { solid: 1 }); blob[i].visible = true; blob[i].position.set(h.mx, 0.03, h.mz); blob[i].scale.setScalar(0.7); tags[i].visible = false;
    const t = dress && on && TRAILS[h.trail]; if (t) { tr[i] += dt * t.n; while (tr[i] > 1) { tr[i]--; parts.emit(t.k, 1, h.mx + (Math.random() - 0.5) * 1.8, 0.3 + Math.random() * 1.3, h.mz - 0.4, t.c[Math.floor(Math.random() * t.c.length)], 0.8, t.s * 1.9, t.up, 1); } }
  });
  const wi = fin ? -1 : G.st === 'story' && G.story ? G.story.w : H ? (H.tab === 'story' ? Math.floor(H.chap / 3) : H.tab === 'chal' ? (H.ch === 'bossrush' ? Math.floor(T / 4) % 6 : 5) : -1) : 0, th = fin ? 0 : H && H.tab === 'party' ? 1 : Math.max(0, wi); menuG.bs.forEach((b, i) => {
    b.o.visible = fin || i === wi; if (!b.o.visible) return; if (fin) { b.o.position.set(LINE[i][0], 0, LINE[i][1]); b.o.scale.setScalar(0.5); b.update({ ...hold, x: LINE[i][0], act: (T * 1.1 + i * 0.7) % 3 < 0.5 ? 1 : 0, y: Math.max(0, Math.sin(T * 3 + i)) * 0.5 }, dt, T, 0, { flash: flashMat }); } else { b.o.position.set(0, 0, -11); b.o.scale.setScalar(1); b.update({ ...hold, x: 0, act: T % 6 < 0.5 ? 1 : 0 }, dt, T, Math.sin(T * 0.5) * 9, { flash: flashMat }); }
  });
  menuG.cup.visible = !!H && H.tab === 'party'; menuG.cup.rotation.y = T * 0.8; if (V.mw !== th) { V.mw = th; V.mk = snap ? 1 : 0; } if (V.mk < 1.2) { theme(th, snap ? 1 : Math.min(1, dt * 6)); V.mk += snap ? 1 : dt; if (V.mk >= 1.2) theme(th); }
  if (fin) { V.cf = (V.cf || 0) + dt * 14; while (V.cf > 1) { V.cf--; parts.emit(Math.floor(Math.random() * 3), 1, (Math.random() - 0.5) * 22, 9 + Math.random() * 2, -6 + Math.random() * 9, [C.gold, C.pink, C.red, C.blue, C.green][Math.floor(Math.random() * 5)], 1.5, 0.15, 0, 2.4); } }
  for (const a of [...marks, ...shotsI.flat(), ...padM, ...pudM, ...hearts, ...rings.map(r => r.o)]) a.visible = false;
  focus.set(0, 2.7, -2); const cx = Math.sin(T * 0.25) * 0.8, to = dress ? [0, 2, 12.2, 1.25, 5] : fin ? [0, 3.6, 13.4, 2, -4] : [cx, 3.2, 12.4, 1.9, -4]; V.mc = V.mc && !snap ? V.mc.map((v, i) => v + (to[i] - v) * k) : to; snap = false; V.cam.position.set(V.mc[0], V.mc[1], V.mc[2]); V.cam.lookAt(0, V.mc[3], V.mc[4]); sea.position.set(0, -20, 0);
}
function level(dt, me) {
  lv.update(T, dt); sea.position.set(me.x, (me.down || G.p[mine()].y < -3 ? 0 : 0) + G.L.floorY(me.z) - 8.6, me.z); V.sy = V.sy === undefined || snap ? sea.position.y : lerp(V.sy, sea.position.y, Math.min(1, dt)); sea.position.y = V.sy;
  const t = me.tgt; if (t && G.st === 'play' && !me.down) { const e = G.L.el[t.i], r = ret[me.id]; r.visible = true; r.position.set(clamp(me.x, e.cx - e.hw, e.cx + e.hw), (e.t === 'wall' ? e.base + 4.4 : e.top + 1.4) + Math.sin(T * 6) * 0.15, clamp(me.z, e.cz - e.hd, e.cz + e.hd)); }
  const f = G.boss && G.boss.fl; if (f) { flood.visible = true; flood.position.set(0, f.st === 'warn' ? 0.03 + 0.03 * Math.sin(T * 12) : 0.55 + Math.sin(T * 3) * 0.06, 4.5); flood.material.opacity = f.st === 'warn' ? 0.25 + 0.12 * Math.sin(T * 12) : 0.93; }
}
function camera(dt, me, ot, st) {
  let fx, fy, fz, ox = 0, oy = 7.5, oz = 12.4; const L = G.L;
  if (L.party) { fx = (me.x + ot.x) * 0.16; fy = 0; fz = (me.z + ot.z) * 0.12 + 0.4; oy = 13.6; oz = 12.6; }
  else if (L.arena) { fx = me.x * 0.55; fy = G.boss ? [2.6, 3, 3.9, 3.1, 3.7, 3.4][G.boss.i] : 0.6; fz = me.z * 0.6 - (G.boss ? 4 : 1.5); oy = G.boss ? 6.6 : 10; oz = G.boss ? 15.5 + [0, 0.8, 1.6, 0.8, 1.4, 1.2][G.boss.i] : 14.2; }
  else { const d = clamp((ot.x - me.x) * 0.4, -5.6, 5.6), near = Math.abs(ot.z - me.z) < 22; fx = me.x + (near ? d : d * 0.4); fy = Math.max(me.y, L.floorY(me.z) - 2) + 1.4; fz = me.z - 2.6; }
  if (st === 'intro') { const k = clamp(1 - G.stT / 2.4, 0, 1), e = k * k; if (L.bossArena) { fy += e * 2; oz -= e * 5; oy -= e * 5; fz -= e * 3; } else { oy += e * 9; oz += e * 5; fz -= e * 26; } } if (st === 'win' && L.party) { const w = G.p[Math.max(0, G.party.win)]; fx = clamp(w.x, -9, 9) + 1.9; fz = clamp(w.z, -6, 6); fy = Math.max(-1, w.y) + 0.9; oy = 3.6; oz = 8; } else if (st === 'win') { fx = (me.x + ot.x) / 2 + 1.7; fz = (me.z + ot.z) / 2; fy = me.y + 1; oy = 3.4; oz = 8; }
  if (st === 'ko') { const k = Math.min(1, G.stT); fx = lerp(fx, G.boss.x, k * 0.7); fz -= k * 3; oz -= k * 3; }
  const kx = snap ? 1 : 1 - Math.exp(-dt * 6), ky = snap ? 1 : 1 - Math.exp(-dt * (me.onG ? 6 : 2.6)); focus.x += (fx - focus.x) * kx; focus.z += (fz - focus.z) * kx; focus.y += (fy - focus.y) * ky; cpos.x += (ox - cpos.x) * (snap ? 1 : 0.1); cpos.y += (oy - cpos.y) * (snap ? 1 : Math.min(1, dt * 3)); cpos.z += (oz - cpos.z) * (snap ? 1 : Math.min(1, dt * 3)); snap = false;
  V.cam.position.set(focus.x + cpos.x, focus.y + cpos.y, focus.z + cpos.z); V.cam.lookAt(focus.x, focus.y, focus.z - 1);
}
function runScene(dt, me, st) {
  const r = G.run, w = worldAt(r, r.d); if (r.endless) { theme(worldAt(r, r.d + 25), Math.min(1, dt * 1.1)); if (bv.i !== w) { V.scene.remove(bv.o); bv = new BossView(w, BOSSES[w]); V.scene.add(bv.o); } }
  U.bend.value.set(Math.sin(r.d * 0.006) * 0.0016, 0.0016); rv.update(T, dt); sea.position.set(0, -7, 0); sea.material.uniforms.off.value.set(0, -r.d); focus.set(0, 0, -6);
  if (st !== 'play') { G.p.forEach(p => { p.x = p.rx + roadX(p.id, r.d); p.y = p.ry; p.face = Math.PI; }); }
  let look = lookAt(r.d); if (st === 'intro') look = clamp(2.2 - G.stT, 0, 1); const e = V.look = look * look * (3 - 2 * look); V.lk = e; const x = me.x * 0.72, a = e * Math.PI, d = 7.4 - e * 0.6, y = 4.9 - e * 2; const sx = Math.sin(a) * d;
  V.cam.position.set(x + sx, y, Math.cos(a) * d); V.cam.lookAt(x * 0.9, 1.5 + e * 0.7, -Math.cos(a) * 7); if (st === 'win') { V.cam.position.set(-1.6, 2.6, -7); V.cam.lookAt(-1.6, 1.3, 0); heroes.forEach(h => { h.o.rotation.y = Math.PI; }); }
  const on = bossOn(), B = bv.o, front = on && r.d > on.z - 4; V.bz = V.bz === undefined ? 12 : V.bz; const tz = st === 'win' ? 40 : front ? -15 : 7.7 - (e > 0.4 ? 0.8 + r.close * 1.6 : 0); V.bk = V.bk || 0; if (front !== V.fr) { V.fr = front; V.bz = front ? 6 : -15; V.bj = 1; } V.bj = Math.max(0, (V.bj || 0) - dt * 1.4); V.bz += (tz - V.bz) * Math.min(1, dt * (front ? 3 : 2.4)); B.position.z = V.bz; B.scale.setScalar(0.62); B.rotation.y = V.bz < 0 ? 0 : Math.PI; B.visible = front || e > 0.02 || st !== 'play'; const near = st === 'play' && !front && e < 0.02 ? r.close : 0; V.gr = lerp(V.gr || 0, near, Math.min(1, dt * 7)); // after a bump his hands reach in from the edges of the page
  grab.forEach((m, i) => { const s = i ? 1 : -1, k = V.gr; m.visible = k > 0.03; m.position.set(x + s * (5.8 - k * 2.3 + Math.sin(T * 9 + i * 2) * 0.25), 1.9 + Math.sin(T * 7 + i) * 0.3, 3.9 - k * 2.4); m.rotation.set(0.3, Math.PI + s * 0.5, s * (0.5 + Math.sin(T * 9 + i) * 0.2)); });
  if (rv.thud) { rv.thud = 0; V.shake = Math.max(V.shake, 0.25); SFX.play('tink'); }
  bv.update({ x: front ? Math.sin(T * 1.3) * 2.2 : 0, y: Math.abs(Math.sin(T * 7)) * 0.7 + V.bj * 3, arm: [0, 0, 0, 0], ph: 1, act: T % 1.4 < 0.4 ? 1 : 0, hit: front && V.rh > 0 ? 1 : 0, bare: 1, tele: 0, hopT: 0 }, dt, T, me.x, { flash: flashMat }); V.rh = Math.max(0, (V.rh || 0) - dt);
  if (!V.rs || !V.rs.length) shotsI.flat().forEach(m => { m.visible = false; });
  if (V.rs) for (let i = V.rs.length - 1; i >= 0; i--) { const s = V.rs[i]; s.t += dt * 3; const m = shotsI[s.id][i % 14]; if (m) { m.visible = true; m.position.set(lerp(s.x, B.position.x, s.t), lerp(s.y, 2.6, s.t) + Math.sin(s.t * 3.1) * 1.5, lerp(0, V.bz, s.t)); } if (s.t >= 1) { if (m) m.visible = false; V.rs.splice(i, 1); V.rh = 0.08; VIEW.fx(s.id ? 'crumb' : 'ink1', B.position.x, 2.6, V.bz + 2); } }
}
function flyScene(dt, me, st) {
  const F = G.fly, b = F.boss, win = st === 'win'; U.bend.value.set(0, 0.0007); if (st !== 'play') { F.d += dt * 12; G.p.forEach((p, i) => { p.anim += dt; p.x = p.rx; p.y = p.ry; p.fvx = (p.fvx || 0) * 0.95; if (win) p.dashT = (T * 0.8 + i * 0.5) % 1.4 < 0.5 ? 0.5 - (T * 0.8 + i * 0.5) % 1.4 : 0; }); }
  fv.update(T, dt); sea.position.set(0, -13, 0); sea.material.uniforms.off.value.set(0, -F.d); focus.set(0, 4, -5);
  G.p.forEach((p, i) => { const h = heroes[i], pl = fv.planes[i]; h.update({ anim: p.anim, vx: 0, vz: 0, vy: 0, onG: true, face: Math.PI, emoT: win ? 1 : p.emoT, shootT: 0, inv: p.inv, dashT: 0, held: 0, hold: !win && p.emoT <= 0, id: i }, dt, { solid: 1 }); h.o.visible = pl.visible; h.o.rotation.order = 'YXZ'; h.o.scale.setScalar(0.8); h.o.rotation.set(pl.rotation.x, Math.PI + pl.rotation.y, -pl.rotation.z); _p.set(0, -0.2, 0.1).applyEuler(pl.rotation); h.o.position.copy(pl.position).add(_p); blob[i].visible = false; const s = tags[i]; s.visible = st === 'play' && F.t < 7; s.position.set(p.x, p.y + 2.6, 0); });
  if (b) { bv.o.visible = true; fv.jack(bv, b, T, dt); bv.update({ x: bv.o.position.x, y: 0, arm: [0, 0, 0, 0], ph: b.last ? 2 : 1, act: T % 1.6 < 0.4 ? 1 : 0, hit: b.hit > 0 || b.out ? 1 : 0, bare: 1, tele: 0, hopT: 0 }, dt, T, me.x, { flash: flashMat, hang: 1 }); const [x, y, z] = [bv.o.position.x, bv.o.position.y, bv.o.position.z]; bv.o.position.set(x, y, z); fv.jack(bv, b, T, 0); } else { bv.o.visible = false; fv.noJack(); }
  shotsI.forEach((l, i) => { const a = F.shots.filter(s => s.id === i); l.forEach((m, j) => { const s = a[j]; m.visible = !!s; if (s) { m.position.set(lerp(s.x0, s.x1, s.t), lerp(s.y0, s.y1, s.t), lerp(-2, s.z1, s.t)); m.rotation.set(i ? T * 14 : 0, 0, 0); } }); });
  const k = snap ? 1 : 1 - Math.exp(-dt * 5); snap = false; cpos.x += (me.x * 0.62 - cpos.x) * k; cpos.y += (me.y * 0.6 - cpos.y) * k; let y = cpos.y + 4.7, z = 10.2; const e = st === 'intro' ? clamp(1 - G.stT / 2.3, 0, 1) : 0, a = e * e * (3 - 2 * e) * 2.7 + (win ? 2.7 + Math.sin(T * 0.4) * 0.3 : 0);
  V.cam.position.set(cpos.x + Math.sin(a) * z, y - a * 0.6, Math.cos(a) * z); V.cam.lookAt(cpos.x * 0.9 + (win ? 1.4 : 0), cpos.y + (win ? 1 : 1.75), a > 0.1 ? 0 : -9);
}
function entities(dt) {
  const s = V.scene, keep = new Set(); for (const f of G.foes) { let v = foes.get(f.id); if (!v) { v = new FoeView(f.k); foes.set(f.id, v); s.add(v.o); } if (f.y0 === undefined) f.y0 = f.y; v.update(f, dt, T); keep.add(f.id); } for (const [id, v] of foes) if (!keep.has(id)) { s.remove(v.o); foes.delete(id); }
  keep.clear(); let mi = 0; for (const b of G.bul) {
    let m = buls.get(b.id); if (!m) { m = bulMesh(b); buls.set(b.id, m); } keep.add(b.id); m.position.set(b.x, b.y, b.z);
    if (b.k === 'ring') { m.scale.set(b.rad, 7, b.rad); m.position.y = 0.3; } else if (b.k === 'bar') { m.rotation.y = b.ang; m.position.y = b.t < 1 ? 5 * (1 - b.t) : 0; } else if (b.k === 'pend') { m.position.y = b.y + (b.t < 0.7 ? (0.7 - b.t) * 14 : 0); m.rotation.z = -b.x * 0.012; } else if (b.k === 'drop') { m.rotation.y = Math.atan2(b.vx, b.vz); } else if (b.k === 'record') { m.rotation.y = Math.atan2(b.vx, b.vz); m.rotation.order = 'YXZ'; m.rotation.x = b.t * 9; } else if (b.k === 'gear') { m.rotation.x = 1.2; m.rotation.y = b.t * 5; } else if (b.k === 'note') m.rotation.z = Math.sin(b.t * 9) * 0.3; else if (POSE[b.k]) POSE[b.k](m, b, T);
    if (b.lob && mi < marks.length) { const k = b.t / b.T, q = marks[mi++]; q.visible = true; q.position.set(b.tx, b.ty + 0.04, b.tz); q.scale.setScalar(b.r + 0.6); q.f.scale.setScalar(k); }
  } for (; mi < marks.length; mi++) marks[mi].visible = false; for (const [id, m] of buls) if (!keep.has(id)) { s.remove(m); buls.delete(id); }
  if (!rv) for (const o of [0, 1]) { const a = G.shots.filter(q => q.o === o); shotsI[o].forEach((m, i) => { const q = a[i]; m.visible = !!q; if (q) { m.position.set(q.x, q.y, q.z); if (q.lx !== undefined) m.lookAt(q.lx, q.ly, q.lz); if (o) m.rotation.x += q.a * 14; } }); }
  for (const q of rings) { q.t += dt * 3; q.o.visible = q.t < 1; if (q.o.visible) { q.o.scale.setScalar(0.3 + q.r * Math.sqrt(q.t)); q.o.material.opacity = 1 - q.t; } } hearts.forEach((m, i) => { const h = G.rush && G.rush.hearts[i]; m.visible = !!h && !(h.t > 9 && Math.floor(T * 8) % 2); if (h) { h.t += NETX.role === 'client' ? dt : 0; m.position.set(h.x, 0.9 + Math.sin(T * 4 + i) * 0.15, h.z); m.rotation.y = T * 2; } });
  padM.forEach((m, i) => { const q = G.pads[i]; m.visible = !!q && !(q.life < 1 && Math.floor(T * 10) % 2); if (q) { m.position.set(q.cx, q.top, q.cz); m.scale.setScalar(Math.min(1, q.t * 7 + 0.1)); } }); pudM.forEach((m, i) => { const q = G.puds[i]; m.visible = !!q; if (q) { m.position.set(q.x, q.y, q.z); m.scale.setScalar(Math.min(1, q.t * 5 + 0.05) * Math.min(1, (5 - q.t) * 2)); } });
}
const _p = new THREE.Vector3(); export function project(x, y, z) { _p.set(x, y, z).project(V.cam); return [(_p.x + 1) / 2 * innerWidth, (1 - _p.y) / 2 * innerHeight, _p.z < 1]; }
