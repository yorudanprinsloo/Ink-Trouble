const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errs.push(m.text()); });
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { __ink.startLocal(); __ink.cardAction(0, 'ready'); });
  const shots = [];
  for (let st = 0; st < 9; st++) {
    await pg.waitForTimeout(700);
    if (st % 3 === 0 || st === 7) { await pg.screenshot({ path: 'f_story' + st + '.png' }); shots.push('f_story' + st + '.png'); }
    // skip story
    await pg.evaluate(() => { const S = __ink.S; let n = 0; while (S.st === 'story' && n++ < 10) { S.story.t = 1; __ink.cardAction(0, 'story'); } });
    const st2 = await pg.evaluate(() => __ink.S.st);
    if (st === 4 || st === 7) { await pg.evaluate(() => { for (let i = 0; i < 400; i++) __ink.tick(1 / 60); }); await pg.waitForTimeout(300); await pg.screenshot({ path: 'f_run' + st + '.png' }); shots.push('f_run' + st + '.png'); }
    if (st === 6) { await pg.evaluate(() => { for (let i = 0; i < 200; i++) __ink.tick(1 / 60); }); await pg.screenshot({ path: 'f_pz3.png' }); shots.push('f_pz3.png'); }
    // finish stage by cheat
    await pg.evaluate(() => { const S = __ink.S; S.st = S.boss ? 'win' : S.rn ? 'rdone' : 'pdone'; S.stT = 2; __ink.cardAction(0, 'next'); });
    console.log(st, st2, await pg.evaluate(() => __ink.S.st + ' stage ' + __ink.S.stage));
  }
  await pg.waitForTimeout(500); await pg.screenshot({ path: 'f_end.png' }); shots.push('f_end.png');
  console.log(shots.join(' '));
  console.log('ERRORS', errs.slice(0, 8));
  await b.close();
})();
