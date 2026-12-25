// Takes little photos of the characters for the speech bubbles and hearts bar.
import { THREE } from './gfx.js';
import { Hero, BossView } from './models.js';
import { BOSSES } from './boss.js';
export function portraits(ren) {
  const S = 256, rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), out = [], buf = new Uint8Array(S * S * 4), ca = new THREE.Color(), al = ren.getClearAlpha(); ren.getClearColor(ca); ren.setClearColor(0, 0);
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xbb9977, 1.4)); const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(3, 6, 8); s.add(l);
    if (i < 2) { const h = new Hero(i); h.update({ anim: 1, vx: 0, vz: 0, vy: 0, onG: true, face: i ? -0.3 : 0.3, emoT: 0, shootT: 0, inv: 0, dashT: 0, held: 0 }, 0.016, { solid: 1 }); s.add(h.o); cam.position.set(0, 1.05, 3.5); cam.lookAt(0, 0.86, 0); }
    else { const b = new BossView(i - 2, BOSSES[i - 2]); for (let k = 0; k < 30; k++) b.update({ x: 0, y: 0, arm: [0, 0, 0, 0], ph: 1, act: 0, tele: 0, hit: 0, hopT: 0 }, 0.05, 1, 0, {}); b.arms.forEach(a => { a.h.mesh.visible = a.gl.visible = false; }); s.add(b.o); const y = [3.9, 3.4, 6, 4.3, 6.4, 5.3][i - 2]; cam.position.set(-1, y + 0.6, [15.5, 15.5, 15.5, 17, 16, 16][i - 2]); cam.lookAt(0, y, 0); }
    ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, S, S, buf); const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) { const a = ((S - 1 - y) * S + q) * 4, b = (y * S + q) * 4, A = buf[a + 3] || 1; for (let k = 0; k < 3; k++) d.data[b + k] = 255 * Math.pow(Math.min(1, buf[a + k] / A), 1 / 2.2); d.data[b + 3] = buf[a + 3]; } x.putImageData(d, 0, 0); out.push(c.toDataURL());
  }
  ren.setRenderTarget(null); ren.setClearColor(ca, al); rt.dispose(); return out;
}
