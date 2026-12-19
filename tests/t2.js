const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errs.push(m.text()); });
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(500);
  await pg.evaluate(() => { __ink.startLocal(); __ink.cardAction(0, 'ready'); });
  await pg.waitForTimeout(3000);
  // cheat: expose and kill boss
  await pg.evaluate(() => { const S = __ink.S; S.boss.exposed = true; S.boss.exposeT = 9; S.boss.hp = 2; });
  await pg.waitForTimeout(1500); await pg.screenshot({ path: 'ko.png' });
  await pg.waitForTimeout(3000); await pg.screenshot({ path: 'win.png' });
  await pg.evaluate(() => __ink.cardAction(0, 'next'));
  await pg.waitForTimeout(800); await pg.screenshot({ path: 'pintro.png' });
  await pg.waitForTimeout(2200);
  for (let seg = 0; seg < 5; seg++) {
    await pg.evaluate(s => { const S = __ink.S; S.pz.seg = s; S.st = 'puzzle'; __ink.PZ.enterSeg(); S.banner = null; }, seg);
    await pg.waitForTimeout(400); await pg.screenshot({ path: 'pz' + seg + '.png' });
  }
  console.log(JSON.stringify(await pg.evaluate(() => ({ st: __ink.S.st }))));
  console.log('ERRORS', errs.slice(0, 10));
  await b.close();
})();
