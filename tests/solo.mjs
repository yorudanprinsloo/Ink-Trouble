// Plays the puzzle levels with the computer partner, as each friend. The other player is either
// a script that does the right thing, a slow and clumsy one, or a second computer partner.
// Run: node tests/solo.mjs
import { G, H } from '../src/core.js';
import { tick } from '../src/game.js';
import { bot } from '../src/cpu.js';
import { walkthrough } from './walkthrough.mjs';
const W = walkthrough(G); let bad = 0;
const play = (w, seed, me, slow) => {
  G.mode = 'story'; H.stage({ ep: G.epoch + 1, mode: 'story', i: w * 3, kind: 'adv', seed, diff: 0, w }); let t = 0; const plan = W.plan(w, me); let rest = 0;
  while (t < 500 && G.st !== 'win') {
    const inp = [{}, {}], n = Math.floor(t * 60);
    // clumsy: stops for three seconds out of every ten, but only with solid ground underfoot
    const g = G.L.el[G.p[me].gid]; if (slow && n % 600 === 0) rest = 3; if (rest > 0 && g && g.t === 'box') rest -= 1 / 60; else inp[me] = W.play(G.p[me], plan);
    inp[1 - me] = bot(G.p[1 - me], 1 / 60); tick(1 / 60, inp); t += 1 / 60;
  }
  const ok = G.st === 'win'; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', 'level', w + 1, 'you are', me ? 'Smudge' : 'Nib', slow ? 'slow' : '', 'seed', seed, 'time', t.toFixed(0) + 's', 'falls', G.falls.join('/'), 'hits', G.hits.join('/'), ok ? '' : JSON.stringify(G.p.map(p => ({ x: +p.x.toFixed(1), d: +(-p.z).toFixed(1), y: +p.y.toFixed(1) }))) + JSON.stringify(G.sig) + ' left ' + plan.length);
};
for (const w of [0, 1, 2]) for (const me of [0, 1]) for (const slow of [0, 1]) for (const seed of [1, 7, 42]) play(w, seed, me, slow);
process.exit(bad ? 1 : 0);
