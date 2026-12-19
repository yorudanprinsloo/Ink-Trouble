const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 860, height: 400 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(300);
  const res = await pg.evaluate(() => {
    const I = __ink, out = [];
    const run = (pi, seg, bot, secs) => {
      I.startLocal(); const S = I.S; S.stage = pi === 0 ? 1 : 3; I.PZ.start(pi); S.pz.seg = seg; S.st = 'puzzle'; I.PZ.enterSeg();
      let t = 0, oops0 = 0; const k = I.keys; let mem = {};
      while (t < secs && S.st === 'puzzle' && S.pz.seg === seg) {
        for (const q in k) k[q] = false;
        bot(S, k, mem, t); I.tick(1 / 60); t += 1 / 60;
      }
      return { log: (mem.log || []).slice(0, 16).join(','), pi, seg, solved: S.st !== 'puzzle' || S.pz.seg !== seg, t: Math.round(t * 10) / 10, oops: S.pz.oops.slice(), pos: S.players.map(p => [Math.round(p.x), Math.round(p.y)]) };
    };
    // Nib bridge bot: walk right, jump at the edge, place a ledge under feet while falling.
    const bridge = (S, k, m) => {
      const p = S.players[0]; k.KeyD = true;
      const edge = !I.PZ.floorAt(p.x + 30) || (p.onG && S.ledges.some(L => Math.abs(p.y - L.y) < 2 && p.x > L.x + L.w / 2 - 25));
      if (p.onG && edge) k.KeyW = true; else if (!p.onG && p.vy > 0 && p.skillCd <= 0 && p.y > 300) k.KeyS = true; else if (!p.onG && p.vy < 0) k.KeyW = true;
    };
    // Nib climb bot: build a staircase up near the spikes, then bridge to the shelf.
    const climb = (S, k, m, t) => {
      const p = S.players[0];
      const shelf = I.PZ.def().solids.find(s => s.shelf);
      if (!m.ph) m.ph = 'walk';
      if (m.ph === 'walk') { if (p.x < 440) { k.KeyD = true; if (p.onG && Math.abs(p.vx) < 5 && t - (m.jt || 0) > 0.3) { k.KeyW = true; m.jt = t; } else if (!p.onG && p.vy < 0) k.KeyW = true; } else if (p.onG) { m.ph = 'up'; } }
      else if (m.ph === 'up') {
        if (p.onG) { if (p.y > shelf.y - 10) { if (!m.placed && p.skillCd <= 0) { k.KeyS = true; m.placed = 1; } else if (m.placed) { k.KeyW = true; m.placed = 0; } } else m.ph = 'across'; }
        else { k.KeyW = true; if (p.vy > 0 && p.x < S.ledges[S.ledges.length - 1].x - 20) k.KeyD = true; }
        if (p.onG && p.y <= shelf.y + 2) m.ph = 'across';
      } else {
        k.KeyD = true;
        const onLedgeEnd = p.onG && S.ledges.some(L => Math.abs(p.y - L.y) < 2 && p.x > L.x + L.w / 2 - 25);
        if (onLedgeEnd) k.KeyW = true; else if (!p.onG && p.vy > 0 && p.skillCd <= 0 && p.y > shelf.y - 20 && p.x < shelf.x) k.KeyS = true; else if (!p.onG && p.vy < 0) k.KeyW = true;
      }
    };
    // Smudge bot: walk right, dash when something is ahead.
    const smudge = (S, k, m, t) => { if (!m.log) m.log = []; if (Math.floor(t * 4) !== m.lt) { m.lt = Math.floor(t * 4); m.log.push(Math.round(S.players[1].x)); }
      const p = S.players[1]; k.ArrowRight = true;
      const D = I.PZ.def();
      const wallAhead = D.walls.some(w => I.PZ.wallUp(w) && w.x - p.x < 70 && w.x - p.x > 0);
      const blobAhead = D.blobs.some(bb => { if (S.pz.wt[bb.id] > 0) return false; const bp = I.PZ.blobPos(bb); return bp.x - p.x < 110 && bp.x - p.x > 0; });
      const blockAhead = D.solids.some(s => s.inky && s.x - p.x < 60 && s.x - p.x > 0);
      if ((wallAhead || blobAhead) && p.skillCd <= 0) k.ArrowDown = true;
      if (blockAhead && p.onG && !m.j) { k.ArrowUp = true; m.j = 1; } else if (!p.onG && p.vy < 0) k.ArrowUp = true; else m.j = 0;
    };
    out.push(run(0, 0, climb, 40)); out.push(run(0, 1, smudge, 30)); out.push(run(0, 2, bridge, 30)); out.push(run(0, 3, smudge, 30));
    out.push(run(1, 0, smudge, 30)); out.push(run(1, 1, bridge, 30)); out.push(run(1, 2, smudge, 30)); out.push(run(1, 3, climb, 40));
    return out;
  });
  res.forEach(r => console.log(JSON.stringify(r)));
  console.log('ERRORS', errs.slice(0, 5));
  await b.close();
})();
