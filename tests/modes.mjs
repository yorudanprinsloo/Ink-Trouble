// Two computer players play everything that is not a puzzle level: escapes, bosses, the flight,
// party games, Doodle Rush, the endless road and a month of daily challenges. Every game has to
// come to an end, and the easy ones have to be won.
// Run: node tests/modes.mjs [runs] [boss] [party] [cup] [fair] [rush] [bossrush] [endless] [daily]
import { G, H, R, req } from '../src/core.js';
import { tick } from '../src/game.js';
import { bot } from '../src/cpu.js';
import { GAMES } from '../src/party.js';
import { BOSSES } from '../src/boss.js';
import { STAGES } from '../src/story.js';
const args = process.argv.slice(2), want = k => !args.length || args.includes(k), D = ['chill', 'classic', 'brutal']; let bad = 0, s = 1;
Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // the same dice every time
const say = (ok, ...a) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', ...a); };
function play(limit, seed) { // until it is over. Gives back how long it took.
  let t = 0, n = 0; s = seed; for (; t < limit && !['win', 'lose'].includes(G.st); t += 1 / 60, n++) { tick(1 / 60, [bot(G.p[0], 1 / 60), bot(G.p[1], 1 / 60)]); if (G.sup >= 100 && G.st === 'play' && n % 60 === 0) req(0, 'super'); } return t;
}
const chapter = (i, diff, seed) => { G.mode = 'story'; H.stage({ ep: G.epoch + 1, mode: 'story', i, kind: STAGES[i].k, seed, diff, w: STAGES[i].w }); return play(320, seed); };
const start = (mode, i, diff, seed, day) => { s = seed; H.menu(); R.start(0, mode, i, diff, day); };

if (want('runs')) STAGES.forEach((q, i) => { if (q.k !== 'run' && q.k !== 'fly') return; for (const diff of [0, 1, 2]) { let win = 0, T = 0, hits = 0; for (const seed of [1, 2]) { T += chapter(i, diff, seed); win += G.st === 'win' ? 1 : 0; hits += G.hits[0] + G.hits[1]; } say(win === 2, q.name.padEnd(24), D[diff].padEnd(8), 'won', win + '/2', (T / 2).toFixed(0) + 's', 'hits', hits / 2); } });
if (want('boss')) STAGES.forEach((q, i) => { if (q.k !== 'boss') return; for (const diff of [0, 1, 2]) { let win = 0, T = 0, end = 0; const N = 4; for (let n = 1; n <= N; n++) { T += chapter(i, diff, n * 11); win += G.st === 'win' ? 1 : 0; end += ['win', 'lose'].includes(G.st) ? 1 : 0; } say(end === N && win >= [3, 2, 1][diff], BOSSES[q.w].name.padEnd(24), D[diff].padEnd(8), 'won', win + '/' + N, (T / N).toFixed(0) + 's'); } });
if (want('party')) GAMES.forEach((g, i) => { for (const diff of [0, 1, 2]) { let end = 0, T = 0; const sc = []; for (const seed of [1, 2, 3]) { start('party', i, diff, seed); T += play(260, seed); end += G.st === 'win' ? 1 : 0; sc.push(G.party.sc.join(':')); } say(end === 3, g.name.padEnd(24), D[diff].padEnd(8), (T / 3).toFixed(0) + 's', sc.join(' ')); } });
if (want('fair')) GAMES.forEach((g, i) => { const w = [0, 0], N = 40; for (let n = 0; n < N; n++) { start('party', i, 1, n * 7 + 1); play(260, n * 7 + 1); if (G.party.win >= 0) w[G.party.win]++; } const n = w[0] + w[1]; say(n > N / 2 && Math.abs(w[0] - w[1]) < 3.3 * Math.sqrt(n), 'both friends can win', g.name.padEnd(16), w.join(':')); });
if (want('cup')) for (const seed of [1, 2]) { start('cup', 0, 1, seed); let n = 0; for (; n < 5 && G.party && G.party.cup; n++) { play(260, seed + n); if (G.st !== 'win') break; R.ready(0); } say(n === 5 && !G.party, 'The Ink Cup'.padEnd(24), n, 'games'); }
if (want('rush')) for (const diff of [0, 1, 2]) for (const seed of [1, 2]) { start('rush', 0, diff, seed); const t = play(2400, seed); say(G.rush.wave > 10 && (G.st === 'lose' || G.rush.wave > 30), 'Doodle Rush'.padEnd(24), D[diff].padEnd(8), 'wave', G.rush.wave, 'score', G.rush.score, t.toFixed(0) + 's'); }
if (want('bossrush')) for (const seed of [1, 2]) { start('bossrush', 0, 0, seed); let n = 0, t = 0; const met = new Set(); while (n < 12 && G.st !== 'end') { met.add(G.stage); t += play(320, seed + n++); if (!['win', 'lose'].includes(G.st)) break; R.ready(0); } say(G.st === 'end' && met.size === 6 && G.tot.t > 0, 'Boss Rush'.padEnd(24), met.size, 'bosses in', n, 'goes', t.toFixed(0) + 's'); }
if (want('endless')) for (const diff of [0, 1, 2]) for (const seed of [1, 2]) { start('endless', 0, diff, seed); const t = play(1800, seed); say(G.st === 'lose' && G.run.d > 1500, 'The Endless Page'.padEnd(24), D[diff].padEnd(8), G.run.d.toFixed(0) + ' m', t.toFixed(0) + 's'); }
if (want('daily')) { let win = 0; const N = 31, lost = []; for (let n = 1; n <= N; n++) { const day = '2027-01-' + String(n).padStart(2, '0'); start('daily', 0, 1, n, day); const o = G.last[1]; play(420, n); if (G.st === 'win') win++; else lost.push(day.slice(5) + ' ' + o.kind + ' ' + Object.keys(o.mut || {}) + ' ' + G.st); } say(win >= N - 4 && !lost.some(l => /play|ko/.test(l)), 'Daily challenges'.padEnd(24), 'won', win + '/' + N, lost.join(', ')); }
process.exit(bad ? 1 : 0);
