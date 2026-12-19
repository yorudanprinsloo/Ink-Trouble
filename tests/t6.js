const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 } });
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(300);
  console.log(await pg.evaluate(() => {
    const I = __ink; I.startLocal(); const S = I.S; S.stage = 3; I.PZ.start(1); S.pz.seg = 0; S.st = 'puzzle'; I.PZ.enterSeg();
    const k = I.keys; const log = []; let m = {};
    for (let i = 0; i < 600; i++) {
      for (const q in k) k[q] = false;
      const p = S.players[1]; k.ArrowRight = true;
      const D = I.PZ.def();
      const wallAhead = D.walls.some(w => I.PZ.wallUp(w) && w.x - p.x < 70 && w.x - p.x > 0);
      const blobAhead = D.blobs.some(bb => { if (S.pz.wt[bb.id] > 0) return false; const bp = I.PZ.blobPos(bb); return bp.x - p.x < 110 && bp.x - p.x > 0; });
      if ((wallAhead || blobAhead) && p.skillCd <= 0) k.ArrowDown = true;
      I.tick(1 / 60);
      if (p.x > 950 || i % 30 === 0) log.push([i, Math.round(p.x), Math.round(p.y), S.st, S.pz.seg, S.pz.pulled, p.onG ? 1 : 0].join(':'));
      if (log.length > 40) break;
    }
    return log.join(' ');
  }));
  await b.close();
})();
