const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const H = await ctx.newPage(), C = await ctx.newPage();
  const errs = []; for (const [n, pg] of [['H', H], ['C', C]]) { pg.on('pageerror', e => errs.push(n + ' PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errs.push(n + ' ' + m.text()); }); }
  await H.goto('http://localhost:8123/index.html?net=bc'); await C.goto('http://localhost:8123/index.html?net=bc');
  await H.waitForTimeout(400);
  await H.evaluate(() => { __ink.setScreen('host'); __ink.NET.host(0); });
  const code = await H.evaluate(() => __ink.NET.code);
  await H.waitForTimeout(300); await H.screenshot({ path: 'o_host.png' });
  await C.evaluate(c => { __ink.setScreen('join'); __ink.NET.join(c); }, code);
  await C.waitForTimeout(800);
  await C.screenshot({ path: 'o_c_howto.png' });
  await H.evaluate(() => __ink.cardAction(0, 'ready'));
  await C.evaluate(() => __ink.cardAction(1, 'ready'));
  await H.waitForTimeout(3500);
  // client moves right and dashes
  await C.bringToFront(); await C.keyboard.down('ArrowRight'); await C.waitForTimeout(600); await C.keyboard.up('ArrowRight');
  await C.keyboard.press('ArrowDown');
  await H.keyboard.press('KeyW');
  await C.waitForTimeout(1500);
  const hs = await H.evaluate(() => ({ st: __ink.S.st, p: __ink.S.players.map(p => [Math.round(p.x), Math.round(p.y), p.hp]), plates: __ink.S.boss.plates, shots: __ink.S.shots.length }));
  const cs = await C.evaluate(() => ({ st: __ink.S.st, p: __ink.S.players.map(p => [Math.round(p.x), Math.round(p.y), p.hp]), plates: __ink.S.boss && __ink.S.boss.plates, shots: __ink.S.shots.length, bl: __ink.S.bullets.length }));
  console.log('HOST', JSON.stringify(hs)); console.log('CLIENT', JSON.stringify(cs));
  await C.screenshot({ path: 'o_c_fight.png' }); await H.screenshot({ path: 'o_h_fight.png' });
  // client ledge test? client is smudge. Jump to puzzle stage on host
  await H.evaluate(() => { const S = __ink.S; S.boss.exposed = true; S.boss.hp = 1; S.boss.exposeT = 9; });
  await H.waitForTimeout(4500);
  await C.evaluate(() => __ink.cardAction(1, 'next'));
  await H.waitForTimeout(3200);
  await C.waitForTimeout(500);
  await C.screenshot({ path: 'o_c_phone.png' }); await H.screenshot({ path: 'o_h_puzzle.png' });
  // client taps to play the minigame
  for (let i = 0; i < 6; i++) { await C.mouse.click(430, 200); await C.waitForTimeout(300); }
  // host solves seg 0 by teleporting nib to lever
  await H.evaluate(() => { const S = __ink.S; const p = S.players[0]; const g = __ink.PZ.def().goal; p.x = g.x; p.y = g.y; });
  await H.waitForTimeout(800);
  await C.screenshot({ path: 'o_c_turn.png' });
  await H.waitForTimeout(1500);
  await C.screenshot({ path: 'o_c_myturn.png' }); await H.screenshot({ path: 'o_h_phone.png' });
  console.log('AFTER', JSON.stringify(await H.evaluate(() => ({ st: __ink.S.st, seg: __ink.S.pz.seg, mg: __ink.S.mg, wait: __ink.S.players.map(p => p.waiting) }))));
  console.log('C', JSON.stringify(await C.evaluate(() => ({ st: __ink.S.st, seg: __ink.S.pz && __ink.S.pz.seg, me: __ink.S.players[1].x }))));
  console.log('ERRORS', errs.slice(0, 10));
  await b.close();
})();
