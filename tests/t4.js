const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const NOBOT = !!process.env.NOBOT;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(300);
  for (const stage of [0, 2, 4]) {
    const r = await pg.evaluate(([stage, process_nobot]) => {
      const I = __ink; I.startLocal(); I.cardAction(0, 'ready');
      const S = I.S; 
      // jump to the stage
      if (stage) { S.stage = stage - 1; S.st = 'win'; I.cardAction(0, 'next'); }
      let t = 0, hitsIfMortal = 0, maxB = 0;
      const godmode = true; const nobot = process_nobot;
      while (t < 400 && S.st !== 'win' && S.st !== 'ko') {
        // simple bot: Smudge dashes at nearby pink bullets, Nib draws a ledge during floods/pendulum
        const nib = S.players[0], sm = S.players[1];
        const keys = I.keys; for (const k in keys) keys[k] = false;
        if (!nobot && S.flood.st === 'warn' || (S.pend && nib.onG)) keys.KeyS = true;
        if (!nobot && S.bullets.some(q => q.pink && Math.abs(q.x - sm.x) < 120 && Math.abs(q.y - sm.y + 25) < 60)) { keys.ArrowDown = true; }
        if (!nobot && S.bullets.some(q => (q.kind === 'wave' || q.kind === 'record') && q.x - nib.x < 120 && q.x > nib.x)) keys.KeyW = true;
        if (!nobot && S.bullets.some(q => (q.kind === 'wave' || q.kind === 'record') && q.x - sm.x < 120 && q.x > sm.x)) keys.ArrowUp = true;
        const before = S.stats.hits[0] + S.stats.hits[1];
        I.tick(1 / 60); t += 1 / 60;
        hitsIfMortal += (S.stats.hits[0] + S.stats.hits[1]) - before;
        maxB = Math.max(maxB, S.bullets.length);
        if (godmode) S.players.forEach(p => { p.hp = 3; p.down = false; });
      }
      return { stage, st: S.st, t: Math.round(t), hp: S.boss.hp, hits: hitsIfMortal, maxB };
    }, [stage, NOBOT]);
    console.log(JSON.stringify(r));
  }
  console.log('ERRORS', errs.slice(0, 5));
  await b.close();
})();
