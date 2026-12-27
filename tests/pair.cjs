// Two linked browser tabs, a host and a guest, for the tests that need two phones. The game runs in
// both at about eight times its normal speed, without drawing. Each tab only moves its own friend.
// Needs the game served on localhost:8123.
const { chromium } = require('playwright'), URL = 'http://localhost:8123/index.html?net=bc', wait = ms => new Promise(r => setTimeout(r, ms));
exports.wait = wait;
exports.pair = async (lag = 0) => {
  const br = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const cx = await br.newContext({ viewport: { width: 844, height: 390 } }), errs = [], open = async n => { const p = await cx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.stack.slice(0, 400))); await p.goto(URL); await p.waitForFunction(() => window.__ink); return p; };
  const h = await open('host'), o = { h, g: await open('guest'), errs, close: () => br.close() };
  const join = async () => { await o.g.click('#t-join'); await o.g.fill('#j-c', o.code); await o.g.click('#j-go'); };
  const drive = p => p.evaluate(async lag => {
    const I = window.__ink, G = I.G, { keyX, toyX, dotAt } = await import('/src/levels.js');
    // Only the host keeps track of who stands on which key, toy or dot. The guest's computer player has to feel it.
    const feel = dt => { const p = G.p[1]; for (const e of G.L.el) if (e.who === 1 && ['keys', 'bins', 'shelf', 'dots'].includes(e.t)) {
      let k = -1; if (p.onG && !p.down && Math.abs(p.y - e.top) < 0.5) { if (e.t === 'dots') e.seq.forEach(c => { const [x, z] = dotAt(e, c); if (Math.hypot(p.x - x, p.z - z) < 0.75) k = c; }); else if (Math.abs(p.z - e.z) < 0.85) for (let i = 0; i < (e.t === 'shelf' ? e.n : 4); i++) if (Math.abs(p.x - (e.t === 'shelf' ? toyX : keyX)(e, i)) < (e.t === 'shelf' ? 0.62 : 0.8)) k = i; }
      if (k !== e.on2) { e.on2 = k; e.for2 = 0; } e.for2 += dt; e.stepOn = e.for2 > 0.25 ? k : -1; e.fired = e.for2 > 0.6;
    } };
    I.stop = true; I.V.norender = true; I.V.lock = 1; let fr = 0;
    if (lag) { const raw = I.NET.raw.bind(I.NET); I.NET.raw = (d, u) => { const c = structuredClone(d); setTimeout(() => raw(c, u), lag / 8); }; }
    I.drive(dt => { const me = I.NETX.me, out = [{}, {}]; if (me && G.kind === 'adv') feel(dt); if (G.kind && !window.__still) out[me] = I.bot(G.p[me], dt); return out; });
    setInterval(() => {
      for (let i = 0; i < 3; i++) I.step(1 / 60); fr++; if (fr % 3 === 0) { I.draw(3 / 20, 50); I.drawUI(3 / 20); }
      if (fr % 7 === 0) { if (G.st === 'story') document.querySelector('#story .bub').click(); const c = document.querySelector('#cards:not([hidden]) [data-k]'); if (c && fr % 28 === 0) c.click(); if (G.sup >= 100 && fr % 21 === 0) document.getElementById('bu').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); }
    }, 6);
  }, lag);
  await h.click('#t-host'); await h.click('#h-nib'); o.code = await h.textContent('#h-c'); await join(); await h.waitForSelector('#l-go', { state: 'visible' }); await drive(h); await drive(o.g);
  // What a phone knows about the game right now
  o.info = p => p.evaluate(() => { const G = __ink.G, el = (G.L && G.L.el) || [], e = document.getElementById('d-go'); return { st: G.st, k: G.kind, i: G.stage, w: G.world, t: +G.stageT.toFixed(0), p: G.p.map(p => [+p.x.toFixed(1), +p.y.toFixed(1), +(-p.z).toFixed(1), p.hp, p.down]), sig: Object.keys(G.sig).filter(k => G.sig[k]).sort().join(), prog: el.filter(e => e.prog !== undefined || e.rd !== undefined).map(e => e.prog ?? e.rd).join(), foes: G.foes.length, boss: G.boss ? +G.boss.hp.toFixed(0) : null, run: G.run && [+G.run.d.toFixed(0), G.run.lives], fly: G.fly && [+G.fly.go.toFixed(0), G.fly.lives], sc: G.party && G.party.sc, pt: G.party && +G.party.t.toFixed(0), cup: G.party && G.party.cup && [G.party.cup.n, G.party.cup.wins], rush: G.rush && [G.rush.wave, G.rush.score], stars: G.stars, paused: G.paused, end: e.offsetParent !== null }; });
  o.both = () => Promise.all([o.info(h), o.info(o.g)]);
  o.over = (x, y) => ['win', 'lose', 'end'].includes(x.st) && x.st === y.st && x.end && y.end;
  // Start something from the menus: a chapter (0-17), or a mode by name
  o.start = async m => {
    if (typeof m === 'number') { await h.click('[data-t="story"]'); await h.click(`[data-v="${Math.floor(m / 3)}"]`); await h.click(`[data-c="${m}"]`); await h.click('[data-d="0"]'); }
    else { const game = m === 'cup' ? 7 : +m, party = game >= 0; await h.click(`[data-t="${party ? 'party' : 'chal'}"]`); await h.click(party ? `[data-g="${game}"]` : `[data-h="${m}"]`); } await h.click('#l-go');
  };
  o.next = async () => { await h.click('#d-go'); await o.g.click('#d-go'); await wait(400); };
  o.menu = () => Promise.all([h, o.g].map(p => p.waitForSelector('#l-go', { state: 'visible', timeout: 8000 })));
  o.home = async () => { await h.click('#d-quit'); await o.menu(); };
  // The guest's page is loaded again, as when a phone runs out of memory, and joins with the same code
  o.reload = async () => { await o.g.goto(URL); await o.g.waitForFunction(() => window.__ink); await drive(o.g); await join(); };
  return o;
};
