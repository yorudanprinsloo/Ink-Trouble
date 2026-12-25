// The Baron, Jolly Jack and The Blank. boss.js runs them; this file says what they do.
import { G, H, R, NETX, LOCAL, VIEW, ev, clamp, hyp, sfx, fx, pop, hurtMe, NIB, SMUDGE, NAMES } from './core.js';
import { shoot, lobAt } from './bullets.js';
import { spawnFoe } from './foes.js';
import { BOSSES, BZ, at, rand, tgt, ring, minions, dazed } from './boss.js';

const drops = (b, n, a0, gap, sp, o = {}) => { for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * gap; shoot({ k: 'drop', pink: i % 2, x: b.x, y: 0.9, z: BZ + 2.8, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, r: 0.38, life: 4, ...o }); } };
const aim = (b, p) => Math.atan2(p.x + p.vx * 0.3 - b.x, p.z - BZ);
export const CUPX = [-7.5, 0, 7.5], CUPZ = -3.5, SPOTZ = 0.2; // the three cups, and where to stand to pick one
export const BARON = { key: 'baron', name: 'BARON VON BOIL', sub: 'the kettle who boils over', hp: 390, plate: 9, bare: 5.5, tune: 'boss4', core: [0, 2.9, 3.3], w: 3.4,
  arm: [[-1.35, 4.35, 2.9], [1.35, 4.35, 2.9], [-1.5, 2.2, 3.4], [1.5, 2.2, 3.4]], rng: 6,
  atk: [['lid', 'toast', 'burners'], ['lid', 'tea', 'burners', 'boil', 'crew'], ['tea', 'lid', 'whistle', 'burners', 'boil', 'crew']],
  a: {
    lid: { tele: 0.6, dur: 3.4, run(b, t, pt) { (b.ph > 1 ? [0, 0.7] : [0]).forEach((k, i) => { if (at(t, pt, k)) { shoot({ k: 'lid', x: b.x, y: 1, z: BZ + 1.5, dir: (G.p[0].x + G.p[1].x > b.x * 2 ? 1 : -1) * (i ? -1 : 1), A: 11.5, B: 19, r: 1.4, life: b.ph ? 2.6 : 3 }); b.act = 0.4; sfx('launch'); } }); } },
    toast: { tele: 0.55, dur: 2.4, run(b, t, pt) { [0, 0.4, 0.8, 1.2, 1.6].forEach((k, i) => { if (at(t, pt, k)) { const p = tgt(); lobAt(b.x, 6.5, BZ, clamp(p.x + p.vx * 0.5 + rand(-1, 1), -13, 13), 0, clamp(p.z + p.vz * 0.5 + rand(-1, 1), -8, 8.5), 1.15, { k: 'slice', r: 0.85, H: 7 }); b.act = 0.3; sfx('boing'); } }); } },
    burners: { tele: 0.6, dur: 4.4, run(b, t, pt) { (b.ph > 1 ? [0, 1.1, 2.2] : [0, 1.5]).forEach(k => { if (at(t, pt, k)) { const c = []; for (const p of G.p) if (!p.down) c.push([Math.round(p.x / 4.4) * 4.4, Math.round(p.z / 4.4) * 4.4]); while (c.length < 6 + b.ph) c.push([Math.floor(rand(-3, 3.99)) * 4.4, Math.floor(rand(-1, 1.99)) * 4.4]); const s = new Set(); for (const [x, z] of c) { if (s.has(x + ',' + z)) continue; s.add(x + ',' + z); shoot({ k: 'flame', x: clamp(x, -13, 13), y: 0, z: clamp(z, -7, 8), r: 1.9, T0: 1.05, life: 2.5 }); } sfx('tele'); } }); } },
    tea: { tele: 0.7, dur: 4.6, run(b, t, pt) { if (at(t, pt, 0)) { b.dir = tgt().x > b.x ? 1 : -1; b.tx = b.x; shoot({ k: 'tea', x: b.x, y: 0, z: BZ + 1.5, a0: -b.dir * 1.25, w: b.dir * (0.85 + b.ph * 0.12), r: 0, life: 4 }); ev('banner', 'TEA TIME! JUMP THE STREAM!', 2); sfx('splat'); } b.act = Math.max(b.act, 0.2); } },
    whistle: { tele: 0.7, dur: 2.6, run(b, t, pt) { [0, 0.65, 1.3].forEach(k => { if (at(t, pt, k)) { ring(b.x, BZ + 1, 10.5); b.act = 0.4; ev('shake', 0.4); sfx('whistle'); } }); } },
    crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, b.ph > 1 ? ['toast', 'pepper', 'mouse'] : ['toast', 'pepper']); } },
    boil: { tele: 0.4, dur: 9, run(b, t, pt) {
      if (at(t, pt, 0)) { b.sp = { k: 'boil', t: 0, n: 0 }; b.tx = 0; ev('banner', "HE'S BUILDING UP STEAM! BOTH HOLD A VALVE!", 3); sfx('tele'); } const s = b.sp; if (!s) return;
      if (G.sig.v0 && G.sig.v1) { if (Math.floor(s.n * 3) !== Math.floor((s.n + t - pt) * 3)) sfx('tick'); s.n += t - pt; } else s.n = Math.max(0, s.n - (t - pt) * 0.5);
      if (s.n >= 1.6) dazed(b, 'ALL STEAM, NO PUFF!'); else if (t >= 8) { b.sp = null; b.cur = ''; b.wait = 1.5; ev('blast'); }
    } }
  } };
export const JACK = { key: 'jack', name: 'JOLLY JACK', sub: 'the jack who will not go back in the box', hp: 420, plate: 9, bare: 5.5, tune: 'boss5', core: [0, 6.1, 2.2], w: 3,
  arm: [[-0.95, 7, 1.9], [0.95, 7, 1.9], [-1.1, 5.2, 1.9], [1.1, 5.2, 1.9]], rng: 6,
  atk: [['cards', 'marbles', 'punch'], ['cards', 'punch', 'marbles', 'cups', 'crew'], ['punch', 'marbles', 'confetti', 'cards', 'cups', 'crew']],
  a: {
    cards: { tele: 0.5, dur: 2.2, run(b, t, pt) { (b.ph ? [0, 0.55, 1.1, 1.65] : [0, 0.7, 1.4]).forEach((k, w) => { if (at(t, pt, k)) { const a0 = aim(b, tgt()), n = 5 + b.ph; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.24; shoot({ k: 'card', pink: (i + w) % 2, x: b.x, y: 0.95, z: BZ + 2.8, vx: Math.sin(a) * (8 + b.ph), vz: Math.cos(a) * (8 + b.ph), r: 0.5, life: 3.6 }); } b.act = 0.3; sfx('dash'); } }); } },
    marbles: { tele: 0.6, dur: 3, run(b, t, pt) { (b.ph ? [0, 0.4, 0.8, 1.2, 1.6] : [0, 0.6, 1.2]).forEach((k, i) => { if (at(t, pt, k)) { const s = i % 2 ? 1 : -1; shoot({ k: 'marble', c: i % 4, x: b.x, y: 0.75, z: BZ + 2, vx: s * rand(5, 9), vz: rand(4.6, 6.4), hop: 2.7, r: 0.75, life: 4.4 }); sfx('tink'); } }); } },
    punch: { tele: 0.4, dur: 3.4, run(b, t, pt) { (b.ph > 1 ? [0, 0.55, 1.1, 1.65] : [0, 0.8, 1.6]).forEach((k, i) => { if (at(t, pt, k)) { const p = i < 2 && !G.p[i].down ? G.p[i] : tgt(); shoot({ k: 'punch', x: clamp(p.x + p.vx * 0.35, -12, 12), y: 1.1, z: BZ, T0: 0.95, r: 1, life: 2.1 }); sfx('tele'); } }); } },
    confetti: { tele: 0.5, dur: 3.2, run(b, t, pt) { for (let i = 0; i < 16; i++) if (at(t, pt, i * 0.18)) { const p = tgt(), n = i % 3 === 0; lobAt(b.x, 7, BZ, n ? p.x : rand(-12, 12), 0, n ? p.z : rand(-8, 8), 1.3, { k: 'marble', c: i % 4, r: 0.55, H: 6 }); } } },
    crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, b.ph > 1 ? ['soldier', 'mouse', 'mouse', 'soldier'] : ['soldier', 'mouse', 'soldier']); } },
    // Hide and seek. One friend's phone shows which cup he is under, the other friend has to pick it.
    cups: { tele: 0.3, dur: 13, run(b, t, pt) {
      if (at(t, pt, 0)) { const w = NETX.role === 'local' ? 1 - LOCAL.active : Math.random() < 0.5 ? 0 : 1; b.sp = { k: 'cups', t: 0, at: Math.floor(Math.random() * 3), who: G.p[w].down ? 1 - w : w, n: 0, d: 0, on: -1, ok: 0 }; ev('clearbul'); b.x = b.tx = 0; sfx('cuckoo'); }
      const s = b.sp; if (!s) return; if (at(t, pt, 3.4)) { ev('banner', NAMES[s.who] + ' CAN SEE HIM! ' + NAMES[1 - s.who] + ', PICK A CUP!', 3); sfx('click'); } if (t < 3.6) return;
      const p = G.p[1 - s.who]; let on = -1; if (!p.down && p.onG) CUPX.forEach((x, i) => { if (hyp(p.x - x, p.z - SPOTZ) < 1.5) on = i; }); if (on !== s.on) { s.on = on; s.d = 0; } else if (on >= 0) s.d += t - pt;
      if (on >= 0 && s.d > 0.65) { s.d = -9; if (on === s.at) dazed(b, 'PEEKABOO! FOUND YOU!'); else { ev('jab', p.id, on); s.n++; if (s.n > 1) { b.sp = null; b.cur = ''; b.wait = 1; } } } else if (t >= 12.5) { b.sp = null; b.cur = ''; b.wait = 0.8; }
    } }
  } };
export const BLANK = { key: 'blank', name: 'THE BLANK', sub: 'where the drawing stops', hp: 440, plate: 8, bare: 5.5, tune: 'boss6', core: [0, 4.4, 2.4], w: 3.2, fin: 1,
  arm: [[-1.1, 5.9, 2.2], [1.1, 5.9, 2.2], [0, 3.4, 2.7], [-1.3, 2.2, 2.7], [1.3, 2.2, 2.7]], rng: 5,
  atk: [['tear', 'hands', 'spiral', 'echo'], ['tear', 'echo', 'hands', 'crew', 'spiral'], ['echo', 'tear', 'spiral', 'hands', 'crew']],
  a: {
    tear: { tele: 0.5, dur: 2.6, run(b, t, pt) { (b.ph > 1 ? [0, 0.8] : [0]).forEach(k => { if (at(t, pt, k)) { const on = G.L.el.filter(e => e.t === 'draw' && e.on && e.strip !== undefined && !(e.warn > G.time)); if (on.length > 2) { const p = tgt(), e = [...on].sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[Math.random() < 0.6 ? 0 : on.length - 1]; ev('tear', e.i); } } }); } },
    hands: { tele: 0.6, dur: 3.2, run(b, t, pt) { (b.ph ? [0, 0.95, 1.9] : [0, 1.3]).forEach((k, i) => { if (at(t, pt, k)) { shoot({ k: 'sweep', x: 0, y: 0, z: i % 2 ? 9.5 : -8.5, vz: (i % 2 ? -1 : 1) * (9 + b.ph), T0: 0.8, r: 0, life: 3 }); if (!i) ev('banner', 'JUMP THE ERASER!', 1.6); sfx('tele'); } }); } },
    spiral: { tele: 0.6, dur: 3.6, run(b, t, pt) { for (let i = 0; i < 18; i++) if (at(t, pt, i * 0.18)) { for (let j = 0; j < (b.ph > 1 ? 4 : 3); j++) { const a = -1.25 + (i * 0.17 + j * 0.8) % 2.5; shoot({ k: 'drop', pink: (i + j) % 3 ? 0 : 1, x: b.x, y: 0.9, z: BZ + 2.8, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, r: 0.38, life: 3.8 }); } if (i % 3 === 0) sfx('tick'); } } },
    // it has rubbed out all the others, and remembers how they fought
    echo: { tele: 0.5, dur: 3.6, run(b, t, pt) { if (at(t, pt, 0)) { const L = [[0, 'spray'], [1, 'records'], [1, 'burst'], [2, 'hands'], [2, 'gears'], [3, 'burners'], [3, 'lid'], [4, 'punch'], [4, 'marbles']]; b.ec = L[Math.floor(Math.random() * L.length)]; b.sp = { k: 'echo', t: 0, i: b.ec[0] }; ev('banner', 'AN ECHO OF ' + BOSSES[b.ec[0]].name + '!', 1.8); } if (b.ec) BOSSES[b.ec[0]].a[b.ec[1]].run(b, t, pt); if (t >= 3.5 && b.sp) b.sp = null; } },
    crew: { tele: 0.4, dur: 1, run(b, t, pt) { if (at(t, pt, 0)) minions(b, b.ph > 1 ? ['ghost', 'twin', 'ghost'] : ['ghost', 'twin']); } }
  } };
// The Baron lets it all out, and nobody can dodge that
H.blast = () => { VIEW.shake(1); VIEW.sfx('whistle'); VIEW.fx('boom', 0, 1, -4); for (const p of G.p) if (p.own) { p.inv = 0; p.dashT = 0; hurtMe(p, 0, 1); } };
// Wrong cup: a boxing glove on a spring
H.jab = (who, i) => { const p = G.p[who]; VIEW.pop('NOPE!', CUPX[i], 4, CUPZ, 'red'); VIEW.sfx('boing'); if (p.own) { p.inv = 0; hurtMe(p, 0, 1.3); } if (G.boss && G.boss.sp) G.boss.sp.jab = [i, G.time]; };
// A strip of the floor starts to go. Nib can ink it back in.
H.tear = i => { const e = G.L.el[i]; e.warn = G.time + 1.3; VIEW.sfx('erase'); };
export function stepStrips() { // both phones
  for (const e of G.L.el) if (e.strip !== undefined && e.warn && G.time > e.warn) { e.warn = 0; e.on = false; e.rem = 0; VIEW.sfx('plate'); VIEW.shake(0.3); for (const z of [-6, 0, 6]) VIEW.fx('rub', e.x, 0.3, z); }
}
