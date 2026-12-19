const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const H = await ctx.newPage(), C = await ctx.newPage();
  const errs = []; for (const [n, pg] of [['H', H], ['C', C]]) { pg.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message)); }
  await H.goto('http://localhost:8123/index.html?net=bc'); await C.goto('http://localhost:8123/index.html?net=bc');
  await H.waitForTimeout(400);
  await H.evaluate(() => { __ink.setScreen('host'); __ink.NET.host(0); });
  const code = await H.evaluate(() => __ink.NET.code);
  await C.evaluate(c => { __ink.setScreen('join'); __ink.NET.join(c); }, code);
  await C.waitForTimeout(600);
  await H.evaluate(() => __ink.cardAction(0, 'ready')); await C.evaluate(() => __ink.cardAction(1, 'ready'));
  await H.waitForTimeout(600);
  for (let i = 0; i < 6; i++) { await C.evaluate(() => __ink.cardAction(1, 'story')); await H.waitForTimeout(500); } await H.evaluate(() => { const S = __ink.S; S.st = 'pdone'; S.stT = 2; __ink.cardAction(0, 'next'); }); for (let i = 0; i < 5; i++) { await C.evaluate(() => __ink.cardAction(1, 'story')); await H.waitForTimeout(500); }
  await H.waitForTimeout(3500);
  await C.bringToFront(); await C.keyboard.press('ArrowLeft'); await C.waitForTimeout(400); await C.keyboard.press('ArrowLeft');
  await C.waitForTimeout(1500);
  const hs = await H.evaluate(() => ({ st: __ink.S.st, rx: __ink.S.players.map(p => +(p.rx || 0).toFixed(2)), dist: Math.round(__ink.S.rn.dist), obs: __ink.S.rn.obs.length }));
  const cs = await C.evaluate(() => ({ st: __ink.S.st, rx: __ink.S.players.map(p => +(p.rx || 0).toFixed(2)), dist: Math.round(__ink.S.rn && __ink.S.rn.dist), obs: __ink.S.rn && __ink.S.rn.obs.length }));
  console.log('H', JSON.stringify(hs)); console.log('C', JSON.stringify(cs));
  await C.screenshot({ path: 'o_run_c.png' });
  console.log('ERRORS', errs.slice(0, 8));
  await b.close();
})();
