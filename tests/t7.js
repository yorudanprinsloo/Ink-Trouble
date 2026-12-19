const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errs.push(m.text()); });
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { __ink.startLocal(); __ink.cardAction(0, 'ready'); });
  await pg.waitForTimeout(2500); await pg.screenshot({ path: 'story.png' });
  for (let i = 0; i < 4; i++) { await pg.evaluate(() => { __ink.S.story && (__ink.S.story.t = 1); __ink.cardAction(0, 'story'); }); }
  await pg.waitForTimeout(1200); await pg.screenshot({ path: 'rintro.png' });
  await pg.waitForTimeout(2600);
  // touch joystick drag on left side
  const cdp = await pg.context().newCDPSession(pg);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 100, y: 300, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 300, id: 1 }] });
  await pg.waitForTimeout(200);
  const lane = await pg.evaluate(() => __ink.S.players.map(p => p.rl));
  await pg.waitForTimeout(3000); await pg.screenshot({ path: 'run1.png' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // bot run to the end at fast speed
  const res = await pg.evaluate(() => {
    const I = __ink, S = I.S, k = I.keys; let t = 0, shot = 0;
    while (t < 200 && S.st === 'run') {
      for (const q in k) k[q] = false;
      const R = S.rn;
      for (const o of R.obs) { if (!o.done && o.type === 'wall' && o.z < 8 && o.z > 2) k.ArrowDown = true; if (!o.done && o.type === 'gap' && o.z < 8 && o.z > 2) k.KeyS = true; }
      // dodge: each player move to a lane without block/ruler/blob soon
      S.players.forEach((p, i) => {
        const danger = l => R.obs.some(o => !o.done && o.lane === l && o.z > 0 && o.z < 9 && ['block', 'blob'].includes(o.type));
        const ruler = R.obs.some(o => o.lane === p.rl && o.z > 0.3 && o.z < 2.2 && o.type === 'ruler');
        if (danger(p.rl)) { const tgt = [-1, 0, 1].filter(l => !danger(l)).sort((a, b) => Math.abs(a - p.rl) - Math.abs(b - p.rl))[0]; if (tgt !== undefined && t % 0.1 < 0.02) { if (tgt < p.rl) k[i ? 'ArrowLeft' : 'KeyA'] = true; else if (tgt > p.rl) k[i ? 'ArrowRight' : 'KeyD'] = true; } }
        if (ruler) k[i ? 'ArrowUp' : 'KeyW'] = true;
      });
      I.tick(1 / 60); t += 1 / 60;
    }
    return { st: S.st, t: Math.round(t), lives: S.rn.lives, stars: S.rn.stars, dist: Math.round(S.rn.dist) };
  });
  await pg.waitForTimeout(500); await pg.screenshot({ path: 'rdone.png' });
  console.log('lane after drag', lane, JSON.stringify(res));
  console.log('ERRORS', errs.slice(0, 8));
  await b.close();
})();
