// Two computer players play the puzzle levels from start to finish: both sensible, one of them
// stopping for a rest every few seconds like a person would, and one of them being silly (wanders
// off, jumps about, falls in, steps on things) while the other has to cope.
// Run: node tests/bots.mjs [first world] [last world] [log every n seconds]
import { G, H } from '../src/core.js';
import { tick } from '../src/game.js';
import { bot } from '../src/cpu.js';
const [a, b] = [+(process.argv[2] || 1), +(process.argv[3] || 6)]; let bad = 0, s = 1; const V = process.argv[4], WHO = ['Nib', 'Smudge'];
const rnd = Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // the same dice every time
const play = (w, seed, me, how) => {
  s = seed * 97 + w; G.mode = 'story'; H.stage({ ep: G.epoch + 1, mode: 'story', i: w * 3, kind: 'adv', seed, diff: 0, w }); let t = 0, n = 0, off = 0, dir = 0, said = 0;
  for (; t < 420 && G.st !== 'win'; t += 1 / 60, n++) {
    const inp = [bot(G.p[0], 1 / 60), bot(G.p[1], 1 / 60)], g = G.L.el[G.p[me].gid];
    if (how === 'rests') { if (n % 540 === 0) off = 2.5; if (off > 0 && g && ['box', 'train'].includes(g.t)) { off -= 1 / 60; inp[me] = {}; } }
    else if (how === 'silly') { if (off > 0) { off -= 1 / 60; inp[me] = { x: Math.sin(dir), z: Math.cos(dir), j: rnd() < 0.5, jp: rnd() < 0.05, sk: rnd() < 0.02 }; } else if (rnd() < 1 / 360) { off = 0.4 + rnd() * 1.6; dir = rnd() * 6.3; } }
    tick(1 / 60, inp); if (V && t - said > +V) { said = t; console.log(t.toFixed(0), G.p.map(p => [p.x.toFixed(1), (-p.z).toFixed(1), p.y.toFixed(1), p.hp, p.down ? 'down' : ''].join(' ')).join(' | '), Object.keys(G.sig).filter(k => G.sig[k]).join()); }
  }
  const ok = G.st === 'win'; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', 'world', w + 1, how ? WHO[me] + ' ' + how : 'both sensible', 'seed', seed, 'time', t.toFixed(0) + 's', 'falls', G.falls.join('/'), 'hits', G.hits.join('/'), 'stars', G.stars + '/' + G.L.stars, ok ? '' : JSON.stringify(G.p.map(p => ({ x: +p.x.toFixed(1), d: +(-p.z).toFixed(1), y: +p.y.toFixed(1) }))) + JSON.stringify(G.sig) + G.foes.map(f => f.k));
};
for (let w = a - 1; w < b; w++) for (const [me, how] of V ? [[0, '']] : [[0, ''], [0, 'rests'], [1, 'rests'], [0, 'silly'], [1, 'silly']]) for (const seed of V ? [1] : how === 'silly' ? [1, 2, 3, 4, 5, 6] : [1, 7, 42]) play(w, seed, me, how);
process.exit(bad ? 1 : 0);
