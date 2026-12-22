// Drop-outs and rejoins between two linked browser tabs.
// Needs the game served on localhost:8123. Run: node tests/reconnect.cjs
const { chromium } = require('playwright');
const wait = ms => new Promise(r => setTimeout(r, ms));
const state = p => p.evaluate(() => { const G = __ink.G; return { st: G.st, kind: G.kind, stage: G.stage, paused: G.paused, title: !document.getElementById('title').hidden }; });
let bad = 0; const check = (name, ok, info) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(info)); };
(async () => {
  const br = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const join = async (g, code) => { await g.click('#t-join'); await g.fill('#j-c', code); await g.click('#j-go'); };
  const load = async p => { await p.goto('http://localhost:8123/index.html?net=bc'); await p.waitForFunction(() => window.__ink); await p.evaluate(() => { __ink.V.norender = true; }); };
  const start = async (h, c) => { await h.click(`[data-c="${c}"]`); await h.click('#l-go'); await wait(200); if (await h.isVisible('#s-skip')) await h.click('#s-skip'); await h.waitForFunction(() => __ink.G.st === 'play', null, { timeout: 15000 }); };
  const run = async (name, f) => {
    const cx = await br.newContext({ viewport: { width: 844, height: 390 } }), h = await cx.newPage(), g = await cx.newPage();
    for (const p of [h, g]) { p.on('pageerror', e => check(name + ' page error', false, e.message)); await load(p); }
    await h.click('#t-host'); await h.click('#h-nib'); const code = await h.textContent('#h-c'); await join(g, code); await h.waitForSelector('#l-go', { state: 'visible' });
    try { await f(h, g, code); } catch (e) { check(name, false, e.message); } await cx.close();
  };
  const same = async (name, h, g) => { await wait(1000); const a = await state(h), b = await state(g); check(name, b.st === 'play' && a.stage === b.stage && a.kind === b.kind, [a, b]); };
  await Promise.all([
    run('guest leaves the lobby, then rejoins a chapter in progress', async (h, g, code) => {
      await g.click('#l-quit'); await wait(200); await start(h, 1); await join(g, code); await same('guest leaves the lobby, then rejoins a chapter in progress', h, g);
    }),
    run('host changes chapter while the guest is away', async (h, g, code) => {
      await start(h, 1); await load(g); await h.waitForFunction(() => !__ink.NET.connected, null, { timeout: 20000 });
      await h.click('#p-quit'); await start(h, 2); await join(g, code); await same('host changes chapter while the guest is away', h, g);
    }),
    run('guest can leave when the host is gone', async (h, g) => {
      await start(h, 1); await h.close(); await g.waitForFunction(() => !__ink.NET.connected, null, { timeout: 20000 });
      await g.click('#p-quit'); await wait(5000); const s = await state(g); check('guest can leave when the host is gone', s.title && s.st === 'menu' && !s.kind, s);
    }),
    run('a late snapshot cannot undo a knock-out', async (h, g) => {
      await start(h, 2);
      await g.evaluate(() => { const N = __ink.NET, o = N.data.bind(N); let keep, done; N.data = d => { if (d[0] === 'sn' && !done) keep = structuredClone(d); o(d); if (!done && d[0] === 'ev' && d[1].some(e => e[0] === 'ouch' && e[2] <= 0)) { done = 1; o(keep); } }; });
      await h.evaluate(() => { __ink.G.p[1].hp = 1; __ink.R.hurt(1); }); await wait(500);
      const d = [await h.evaluate(() => __ink.G.p[1].down), await g.evaluate(() => __ink.G.p[1].down)]; check('a late snapshot cannot undo a knock-out', d[0] && d[1], d);
    })
  ]);
  await br.close(); process.exit(bad ? 1 : 0);
})();
