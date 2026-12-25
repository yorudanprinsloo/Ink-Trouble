// Two computer players play the newer puzzle levels from start to finish, and once more with one of
// them stopping for a rest every few seconds like a person would.
// Run: node tests/bots.mjs [first world] [last world]
import { G, H } from '../src/core.js';
import { tick } from '../src/game.js';
import { bot } from '../src/cpu.js';
const [a, b] = [+(process.argv[2] || 4), +(process.argv[3] || 6)]; let bad = 0; const V = process.argv[4];
const play = (w, seed, slow) => {
  G.mode = 'story'; H.stage({ ep: G.epoch + 1, mode: 'story', i: w * 3, kind: 'adv', seed, diff: 0, w }); let t = 0, rest = 0, said = 0;
  while (t < 420 && G.st !== 'win') {
    const n = Math.round(t * 60), inp = [bot(G.p[0], 1 / 60), bot(G.p[1], 1 / 60)];
    if (slow >= 0) { const g = G.L.el[G.p[slow].gid]; if (n % 540 === 0) rest = 2.5; if (rest > 0 && g && ['box', 'train'].includes(g.t)) { rest -= 1 / 60; inp[slow] = {}; } }
    tick(1 / 60, inp); t += 1 / 60; if (V && t - said > +V) { said = t; console.log(t.toFixed(0), G.p.map(p => [p.x.toFixed(1), (-p.z).toFixed(1), p.y.toFixed(1), p.hp, p.down ? 'down' : ''].join(' ')).join(' | '), Object.keys(G.sig).filter(k => G.sig[k]).join()); }
  }
  const ok = G.st === 'win'; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', 'world', w + 1, slow < 0 ? '' : (slow ? 'Smudge' : 'Nib') + ' rests', 'seed', seed, 'time', t.toFixed(0) + 's', 'falls', G.falls.join('/'), 'hits', G.hits.join('/'), 'stars', G.stars + '/' + G.L.stars, ok ? '' : JSON.stringify(G.p.map(p => ({ x: +p.x.toFixed(1), d: +(-p.z).toFixed(1), y: +p.y.toFixed(1) }))) + JSON.stringify(G.sig) + G.foes.map(f => f.k));
};
for (let w = a - 1; w < b; w++) for (const slow of V ? [-1] : [-1, 0, 1]) for (const seed of V ? [1] : [1, 7, 42]) play(w, seed, slow);
process.exit(bad ? 1 : 0);
