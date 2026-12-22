// Two browser tabs play the whole story together as host and guest, through the real menus.
// Needs the game served on localhost:8123. Run: node tests/two-phones.cjs [first stage] [last stage] [lag ms]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const [a, b] = [+(process.argv[2] || 0), +(process.argv[3] || 8)], lag = +(process.argv[4] || 0);
(async () => {
  const br = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const cx = await br.newContext({ viewport: { width: 844, height: 390 } });
  const src = fs.readFileSync(path.join(__dirname, 'walkthrough.mjs'), 'utf8').replace('export function walkthrough', 'window.__walk = function');
  const ps = [], errs = [];
  for (const n of ['host', 'guest']) {
    const p = await cx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.stack.slice(0, 300)));
    await p.goto('http://localhost:8123/index.html?net=bc'); await p.waitForFunction(() => window.__ink); await p.evaluate(src); ps.push(p);
  }
  const [h, g] = ps;
  await h.click('#t-host'); await h.click('#h-nib'); const code = await h.textContent('#h-c');
  await g.click('#t-join'); await g.fill('#j-c', code); await g.click('#j-go');
  await h.waitForSelector('#l-go', { state: 'visible' }); await h.click(`[data-c="${a}"]`); await h.click('[data-d="0"]'); await h.click('#l-go');
  for (const p of ps) await p.evaluate(lag => {
    const I = window.__ink, W = window.__walk(I.G); I.stop = true; I.V.norender = true; I.V.lock = 1; let ep = -1, q = [], fr = 0;
    if (lag) { const raw = I.NET.raw.bind(I.NET); I.NET.raw = (d, u) => { const c = structuredClone(d); setTimeout(() => raw(c, u), lag); }; }
    I.drive(dt => {
      const G = I.G, me = I.NETX.me, out = [{}, {}];
      if (G.kind === 'adv') { if (ep !== G.epoch) { ep = G.epoch; q = W.plan(G.world, me); window.__q = q; } if (G.st === 'play') out[me] = W.play(G.p[me], q); }
      else if (G.kind) out[me] = I.bot(G.p[me], dt);
      if (G.sup >= 100 && fr % 60 === 0) document.getElementById('bu').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
      return out;
    });
    setInterval(() => { fr++; I.step(1 / 60); if (fr % 4 === 0) { I.draw(1 / 15, 16); I.drawUI(1 / 15); } if (I.G.st === 'story' && fr % 20 === 0) document.querySelector('#story .bub').click(); }, 6);
  }, lag);
  const info = p => p.evaluate(() => { const G = __ink.G; return { st: G.st, k: G.kind, i: G.stage, t: +G.stageT.toFixed(0), p: G.p.map(p => [+p.x.toFixed(1), +p.y.toFixed(1), +(-p.z).toFixed(1), p.hp, p.down]), sig: Object.keys(G.sig).filter(k => G.sig[k]).join(), boss: G.boss && G.boss.hp, run: G.run && [+G.run.d.toFixed(0), G.run.lives], left: (window.__q || []).length }; });
  let last = '', fail = 0; const t0 = Date.now(); let at = t0;
  while (Date.now() - t0 < 560000) {
    await new Promise(r => setTimeout(r, 400)); const x = await info(h), y = await info(g), key = x.k + x.i + x.st;
    if (key !== last) { console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', x.k, x.i, 'host', x.st, 'guest', y.st, x.st === 'win' || x.st === 'lose' ? JSON.stringify([x, y]) : ''); last = key; at = Date.now(); }
    if (['win', 'lose', 'end'].includes(x.st) && await h.isVisible('#d-go')) { if (x.st === 'lose') fail++; if (x.st === 'win' && x.i >= b || x.st === 'end') break; await h.click('#d-go'); await g.click('#d-go'); }
    if (Date.now() - at > 130000) { console.log('STUCK', JSON.stringify([x, y])); fail = 99; break; }
    if (errs.length) break;
  }
  console.log('errors', errs, 'losses', fail); await br.close(); process.exit(errs.length || fail > 90 ? 1 : 0);
})();
