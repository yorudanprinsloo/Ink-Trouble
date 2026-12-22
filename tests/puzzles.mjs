// Plays the three co-op levels start to finish with two scripted players, using the real
// movement, shooting and puzzle rules. Run: node tests/puzzles.mjs
import { G, H } from '../src/core.js';
import { tick } from '../src/game.js';
import { walkthrough } from './walkthrough.mjs';
const W = walkthrough(G); let bad = 0;
for (const w of [0, 1, 2]) for (const seed of [1, 7, 42]) {
  G.mode = 'story'; H.stage({ ep: G.epoch + 1, mode: 'story', i: w * 3, kind: 'adv', seed, diff: 0, w }); const q = [0, 1].map(i => W.plan(w, i)); let t = 0;
  while (t < 420 && G.st !== 'win') {
    tick(1 / 60, G.p.map(p => W.play(p, q[p.id]))); t += 1 / 60;
  }
  const ok = G.st === 'win'; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', 'level', w + 1, 'seed', seed, 'time', t.toFixed(0) + 's', 'falls', G.falls.join('/'), 'hits', G.hits.join('/'), 'stars', G.stars + '/' + G.L.stars, ok ? '' : JSON.stringify(G.p.map(p => ({ x: +p.x.toFixed(1), d: +(-p.z).toFixed(1), y: +p.y.toFixed(1), left: q[p.id].length }))) + JSON.stringify(G.sig) + G.foes.map(f => f.k));
}
process.exit(bad ? 1 : 0);
