// Two browser tabs play together as host and guest, through the real menus.
// Needs the game served on localhost:8123. Run one of:
//   node tests/two-phones.cjs [first chapter 0-17] [last chapter] [lag ms, one way]
//   node tests/two-phones.cjs modes [name ...]    the names are 0-6 (party games), cup, daily, rush, endless and bossrush
const { pair, wait } = require('./pair.cjs'), MODES = ['0', '1', '2', '3', '4', '5', '6', 'cup', 'daily', 'rush', 'endless', 'bossrush'];
const story = process.argv[2] !== 'modes', [a, b, lag] = story ? [+(process.argv[2] || 0), +(process.argv[3] || 17), +(process.argv[4] || 0)] : [0, 0, 0], list = process.argv.length > 3 ? process.argv.slice(3) : MODES;
let bad = 0; const say = (ok, ...x) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', ...x); };
(async () => {
  const P = await pair(lag), { h, errs } = P;
  // One stage: wait until it is over and both phones agree on how it went
  const stage = async (name, limit = 60000) => {
    const t0 = Date.now(); let x, y, far = 0;
    for (;;) {
      await wait(250); [x, y] = await P.both(); if (errs.length) break;
      if (x.st === 'play' && y.st === 'play' && x.k === y.k && x.k !== 'run' && x.k !== 'fly') { const d = Math.max(...[0, 1].map(i => x.p[i][4] || y.p[i][4] ? 0 : Math.hypot(x.p[i][0] - y.p[i][0], x.p[i][2] - y.p[i][2]))); if (d > 5) far++; }
      if (P.over(x, y)) break; if (Date.now() - t0 > limit) { say(false, name, 'took too long', JSON.stringify([x, y])); return null; }
    }
    if (errs.length) { say(false, name, errs.join('\n')); return null; }
    const same = ['k', 'i', 'w', 'sc', 'cup', 'rush', 'stars'].every(k => JSON.stringify(x[k]) === JSON.stringify(y[k]));
    say(same, name.padEnd(12), x.k, 'world', x.w + 1, x.st, x.t + 's', x.sc ? x.sc.join(':') : '', x.rush ? 'wave ' + x.rush.join(' score ') : '', x.run ? x.run[0] + ' m' : '', far ? 'far apart ' + far + 'x' : '', same ? '' : JSON.stringify([x, y])); return same ? x : null;
  };
  if (story) {
    await P.start(a); let tries = 0;
    for (let i = a; i <= b;) { const x = await stage('chapter ' + (i + 1)); if (!x) break; if (x.st === 'lose') { if (++tries > 3) { say(false, 'lost four times'); break; } } else { tries = 0; i++; } if (i <= b) await P.next(); }
    if (b === 17 && !bad) { await P.next(); for (let k = 0; k < 80 && (await P.info(h)).st !== 'end'; k++) await wait(250); if (await stage('the ending', 20000)) { await P.next(); await P.menu().catch(() => say(false, 'back to the menu')); } }
  } else for (const m of list) {
    await P.start(m);
    if (m === 'rush' || m === 'endless') { // these only end when both are out, so stop them after a while
      await wait(m === 'rush' ? 24000 : 9000); const e = await h.evaluate(() => { const G = __ink.G, n = G.rush ? G.rush.wave : G.run ? G.run.d : 0; setInterval(() => { if (G.st !== 'play') return; if (G.rush) G.p.forEach((p, i) => { if (!p.down) { p.hp = 1; __ink.R.hurt(i); } }); if (G.run && G.run.endless) { window.__still = 1; G.run.lives = 1; } }, 50); return n; });
      if (!(e > 1)) say(false, m, 'did not get going', e);
    }
    let x = await stage(m); if (!x) break;
    if (m === 'cup') for (let n = 2; n < 6 && x; n++) { await P.next(); x = await stage('cup ' + n); } if (m === 'bossrush') for (let n = 2; n < 12 && x && x.st !== 'end'; n++) { await P.next(); x = await stage('bossrush ' + n); } if (!x) break;
    if (m === 'cup') { await P.next(); await P.menu(); } else await P.home(); if (m === 'rush' || m === 'endless') break; // the players are out of order now
  }
  if (errs.length) say(false, 'page errors', errs.join('\n')); await P.close(); process.exit(bad ? 1 : 0);
})();
