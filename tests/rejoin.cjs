// The guest's phone drops out and comes back in the middle of every kind of game. It has to pick up
// where they left off, and the two of them have to be able to finish.
// Needs the game served on localhost:8123. Run: node tests/rejoin.cjs [chapter 0-17 or mode ...]
const { pair, wait } = require('./pair.cjs'), ALL = [...Array(18).keys(), '0p', '1p', '2p', '3p', '4p', '5p', '6p', 'cup', 'daily', 'rush', 'endless'];
const list = (process.argv.length > 2 ? process.argv.slice(2) : ALL).map(m => /^\d+$/.test(m) ? +m : m); let bad = 0; const say = (ok, ...x) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', ...x); };
const near = (a, b, n) => a === b || a !== null && b !== null && Math.abs(a - b) <= n, js = JSON.stringify;
(async () => {
  for (const m of list) {
    const P = await pair(), { h, errs } = P, name = typeof m === 'number' ? 'chapter ' + (m + 1) : m; await P.start(typeof m === 'number' ? m : m.replace(/^(\d)p$/, '$1'));
    await h.waitForFunction(() => __ink.G.st === 'play', null, { timeout: 30000 }); const T0 = Date.now(); let times = 0, ok = true, x, y;
    for (const at of [1400, 2600, 2600]) { // about 11, 32 and 53 seconds of play
      await wait(at); [x, y] = await P.both(); if (x.st !== 'play') break; await P.reload(); const t0 = Date.now();
      do { await wait(60); [x, y] = await P.both(); } while (Date.now() - t0 < 6000 && !(y.st === x.st && y.k === x.k && !x.paused && !y.paused)); times++;
      await wait(250); [x, y] = await P.both(); if (errs.length || ['win', 'lose'].includes(x.st)) break;
      // compare what matters. Things that move on between two looks may differ a little
      const diff = ['st', 'k', 'i', 'w', 'sig', 'prog', 'cup', 'stars'].filter(k => js(x[k]) !== js(y[k])); if (x.sc && !(y.sc && x.sc.every((v, i) => near(v, y.sc[i], 4)))) diff.push('sc'); if (!near(x.boss, y.boss, 12)) diff.push('boss'); if (!near(x.pt, y.pt, 2)) diff.push('pt'); if (x.run && !(y.run && near(x.run[0], y.run[0], 25) && near(x.run[1], y.run[1], 1))) diff.push('run'); if (x.fly && !(y.fly && near(x.fly[0], y.fly[0], 25) && near(x.fly[1], y.fly[1], 1))) diff.push('fly'); if (x.rush && !(y.rush && near(x.rush[0], y.rush[0], 1))) diff.push('rush');
      if (diff.length) { await wait(150); const [x2, y2] = await P.both(), still = diff.filter(k => js(x2[k]) !== js(y2[k]) && !['boss', 'pt', 'run', 'fly', 'rush', 'sc'].includes(k) || js(y2[k]) === undefined); if (still.length) { ok = false; say(false, name, 'back, but not the same:', still.join(), js(still.map(k => [x2[k], y2[k]]))); } }
    }
    if (errs.length) { say(false, name, errs.join('\n')); await P.close(); continue; }
    if (m === 'rush' || m === 'endless') { await wait(1500); [x, y] = await P.both(); say(ok && times > 1 && x.k === y.k, name.padEnd(12), 'rejoined', times + 'x', x.rush ? 'wave ' + x.rush[0] : x.run[0] + ' m'); await P.close(); continue; }
    while (Date.now() - T0 < 60000 && !P.over(x, y) && !errs.length) { await wait(200); [x, y] = await P.both(); }
    const same = ['sc', 'cup', 'stars', 'w'].every(k => js(x[k]) === js(y[k])); say(ok && times > 0 && same && P.over(x, y) && !errs.length, name.padEnd(12), 'rejoined', times + 'x, then', x.st, x.t + 's', errs.join('\n') || (P.over(x, y) && same ? '' : js([x, y]))); await P.close();
  }
  process.exit(bad ? 1 : 0);
})();
