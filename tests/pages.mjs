// Can every lost page be picked up? Tries walking, jumping, puddles, springs and dashes from every
// safe spot nearby.
// Run: node tests/pages.mjs
import { G, H, R } from '../src/core.js';
import { tick } from '../src/game.js';
const hy = Math.hypot; let bad = 0;
const load = w => { H.stage({ ep: G.epoch + 1, mode: 'story', i: w * 3, kind: 'adv', seed: 5, diff: 0, w }); H.go(); for (const e of G.L.el) if (e.t === 'foe') e.dn = 1; else if (e.t === 'arena') e.done = true; };
for (let w = 0; w < 6; w++) {
  load(w); const pages = G.L.el.filter(e => e.t === 'page').map(e => ({ n: e.n, x: e.x, y: e.y, z: e.z })); if (pages.length !== 3) { bad++; console.log('level', w + 1, 'has', pages.length, 'pages'); }
  for (const g of pages) {
    const how = new Set();
    for (const who of [0, 1]) for (const [ox, oz] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) for (const trick of ['walk', 'jump', 'high', 'dash', 'bounce', 'lift']) {
      if (how.has(who + trick)) continue; load(w); const p = G.p[who], o = G.p[1 - who]; if (trick === 'lift') for (const e of G.L.el) if (e.t === 'mov' && e.st === 'lift' && hy(e.cx - g.x, e.cz - g.z) < 6) G.sig[e.when] = 1;
      const sx = g.x + ox, sz = g.z + oz; let top = -99; for (const s of G.L.solid) if (s.on && s.top < g.y + 1 && s.top > top && (s.cyl ? hy(sx - s.cx, sz - s.cz) < s.hw - 0.3 : Math.abs(sx - s.cx) < s.hw - 0.3 && Math.abs(sz - s.cz) < s.hd - 0.3)) top = s.top; if (top < g.y - 9) continue;
      G.L.cps.forEach((c, i) => { if (c.d - 1 <= -sz) p.cp = i; }); Object.assign(p, { x: sx, y: top + 0.05, z: sz, vx: 0, vy: 0, vz: 0, inv: 9 }); G.L.arena = false; let up = 0, sk = 0;
      for (let t = 0; t < (trick === 'lift' ? 5 : 2.6); t += 1 / 60) {
        const dx = g.x - p.x, dz = g.z - p.z, d = hy(dx, dz) || 1, inp = { x: dx / d * Math.min(1, d * 2), z: dz / d * Math.min(1, d * 2), j: true };
        if (trick === 'bounce') { const b = G.L.el.find(e => e.t === 'bounce' && hy(e.x - g.x, e.z - g.z) < 6); if (!b) break; if (!up) { const bx = b.x - p.x, bz = b.z - p.z, q = hy(bx, bz) || 1; inp.x = bx / q; inp.z = bz / q; if (p.vy > 9) up = 1; } }
        else if (trick !== 'walk' && trick !== 'lift') { if (p.onG && t > 0.05 && (d < 3.2 || trick === 'high') && !up) { if (trick === 'high' && !who && !sk) { inp.sk = true; sk = 1; } else { inp.jp = true; up = 1; } } else if (trick === 'high' && sk && up && p.onG && p.y > top + 1) { inp.jp = true; } if (trick === 'dash' && who && up && !p.onG && p.vy < 3 && !sk) { inp.sk = true; sk = 1; } if (trick === 'high' && !who && up && p.vy < 0.5 && sk < 2) { inp.sk = true; sk = 2; up = 0; } }
        const both = [{}, {}]; both[who] = inp; if (o.y < -5) o.y = 5; tick(1 / 60, both); if (G.pages[g.n]) { how.add(who + trick); break; }
      }
    }
    if (!how.size) bad++; console.log(how.size ? 'PASS' : 'FAIL', 'level', w + 1, 'page', g.n + 1, `(${g.x}, ${-g.z}, ${g.y - 1})`, [...how].map(h => (h[0] === '0' ? 'Nib ' : 'Smudge ') + h.slice(1)).join(', '));
  }
}
process.exit(bad ? 1 : 0);
