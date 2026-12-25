// Checks the full screen button as an iPhone, an iPad, an Android phone and a computer would see it.
// Serve the folder on port 8123 first. Safari itself can't run here, so its folding bars are played by
// making the page taller after a real finger swipe has scrolled it.
const { chromium } = require('playwright');
const URL = 'http://localhost:8123/', SHOTS = process.argv[2];
const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1', mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', android: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' };
const NO_API = () => { for (const k of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) delete Element.prototype[k]; };
// Playwright forgets the screen size when the page is resized, so it is fixed here.
const PHONE = () => { for (const [k, v] of [['width', 402], ['height', 874]]) Object.defineProperty(Screen.prototype, k, { get: () => v }); };
const TOUCH = () => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 });
let bad = 0; const ok = (name, v, got) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + name + (v ? '' : '  got ' + JSON.stringify(got))); };

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (o, ...init) => { const c = await br.newContext(o), p = await c.newPage(); p.setDefaultTimeout(15000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); for (const f of init) await p.addInitScript(f); await p.goto(URL); await p.waitForFunction(() => window.__ink && (__ink.V.norender = true)); p.cdp = await c.newCDPSession(p); return p; };
  const see = (p, id) => p.evaluate(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return !e.hidden && r.width > 0 && getComputedStyle(e).visibility === 'visible'; }, id);
  const st = p => p.evaluate(() => ({ y: scrollY, swipe: document.documentElement.classList.contains('swipe'), full: !!document.fullscreenElement, cv: [document.getElementById('c').clientWidth, document.getElementById('c').clientHeight], label: document.getElementById('t-fs').textContent, toast: document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent }));
  const swipe = async (p, x, y, dy) => { const t = (type, yy) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }); await t('touchStart', y); for (let i = 1; i <= 8; i++) { await t('touchMove', y + dy * i / 8); await p.waitForTimeout(16); } await t('touchEnd'); await p.waitForTimeout(250); };
  const full = (p, want) => p.waitForFunction(w => !!document.fullscreenElement === w && /Leave/.test(document.getElementById('t-fs').textContent) === w, want, { timeout: 8000 }).then(() => 1, () => 0);
  const shot = async (p, n) => { if (!SHOTS) return; await p.evaluate(async () => { await document.fonts.ready; __ink.V.norender = false; await new Promise(r => setTimeout(r, 1200)); __ink.V.norender = true; }); await p.screenshot({ path: `${SHOTS}/${n}.png` }); };

  const iphone = async () => {
    const p = await open({ viewport: { width: 874, height: 307 }, screen: { width: 402, height: 874 }, isMobile: true, hasTouch: true, userAgent: UA.iphone, deviceScaleFactor: SHOTS ? 2 : 1 }, NO_API, TOUCH, PHONE);
    let s = await st(p); ok('iPhone: title offers the swipe', await see(p, 't-fs') && s.swipe && /Swipe up/.test(s.label), s); await shot(p, 'iphone-title');
    await p.tap('#t-fs'); ok('iPhone: button opens the swipe sheet', await see(p, 'swipe') && !(await see(p, 'title')), 0); await shot(p, 'iphone-swipe');
    await swipe(p, 300, 250, -180); s = await st(p); ok('iPhone: a finger really scrolls the page', s.y > 60, s);
    await p.waitForTimeout(1300); ok('iPhone: tip appears if the bars stay', await see(p, 'sw-tip'), 0); await shot(p, 'iphone-tip');
    await p.tap('#sw-home'); ok('iPhone: Home Screen steps open', await see(p, 'home'), 0); await shot(p, 'iphone-home'); await p.tap('#hm-ok');
    await swipe(p, 300, 250, -180); await p.setViewportSize({ width: 874, height: 402 }); await p.waitForTimeout(500); s = await st(p);
    ok('iPhone: bars gone, picture fills the screen', s.cv[1] === 402 && !s.swipe && !(await see(p, 't-fs')) && /Full screen/.test(s.toast), s); await shot(p, 'iphone-full');
    const y0 = s.y; await swipe(p, 200, 300, -200); s = await st(p); ok('iPhone: page holds still afterwards', s.y === y0 && y0 > 60, [y0, s.y]);
    // A browser may use up one tap to stop a page that is still gliding.
    for (let i = 0; i < 4 && !(await see(p, 'solo')); i++) { await p.tap('#t-solo'); await p.waitForTimeout(300); } await p.tap('#o-nib'); await p.tap('#l-go'); await p.waitForSelector('#s-skip', { state: 'visible' }); await p.tap('#s-skip'); await p.waitForFunction(() => __ink.G.st === 'play', null, { timeout: 30000 });
    const z0 = await p.evaluate(() => __ink.G.p[0].z); await swipe(p, 200, 300, -90); s = await st(p); const z1 = await p.evaluate(() => __ink.G.p[0].z); ok('iPhone: the thumb walks and does not scroll', s.y === y0 && z1 < z0 - 0.05, [s.y, y0, z0, z1]);
    await p.setViewportSize({ width: 874, height: 307 }); await p.waitForTimeout(500); s = await st(p); ok('iPhone: bars back in play, no interruption', !s.swipe && s.cv[1] === 307 && !(await see(p, 'swipe')), s);
    await p.tap('#pause'); await p.waitForFunction(() => __ink.G.paused); s = await st(p); ok('iPhone: pause offers it again', s.swipe && await see(p, 'p-fs'), s); await shot(p, 'iphone-pause');
    await p.tap('#p-fs'); await swipe(p, 300, 250, -180); await p.setViewportSize({ width: 874, height: 402 }); await p.waitForTimeout(500); s = await st(p);
    ok('iPhone: back to full screen, still paused', !s.swipe && s.cv[1] === 402 && await see(p, 'paus') && !(await see(p, 'swipe')) && await p.evaluate(() => __ink.G.paused), s);
    ok('iPhone: no page errors', !p.errs.length, p.errs); await p.context().close();
  };
  const icon = async () => {
    const p = await open({ viewport: { width: 874, height: 402 }, screen: { width: 402, height: 874 }, isMobile: true, hasTouch: true, userAgent: UA.iphone }, NO_API, TOUCH, PHONE, () => Object.defineProperty(navigator, 'standalone', { value: true })); const s = await st(p);
    ok('Home Screen icon: no button and no scrolling', !(await see(p, 't-fs')) && !s.swipe && await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), s); await p.context().close();
  };
  const ipad = async () => {
    const p = await open({ viewport: { width: 1180, height: 746 }, screen: { width: 820, height: 1180 }, hasTouch: true, userAgent: UA.mac, deviceScaleFactor: SHOTS ? 2 : 1 }, TOUCH); await shot(p, 'ipad-title');
    await p.tap('#t-fs'); ok('iPad: sheet with both ways', await see(p, 'home') && await see(p, 'hm-go'), 0); await shot(p, 'ipad-sheet'); await p.tap('#hm-go'); ok('iPad: goes full screen', await full(p, true), await st(p));
    await p.tap('#t-solo'); await p.tap('#solo [data-back]'); await p.tap('#t-fs'); ok('iPad: leaves again', await full(p, false), await st(p)); ok('iPad: no page errors', !p.errs.length, p.errs); await p.context().close();
  };
  const mac = async () => {
    const p = await open({ viewport: { width: 1280, height: 720 }, userAgent: UA.mac }, () => { delete Element.prototype.requestFullscreen; delete Document.prototype.exitFullscreen; });
    await p.click('#t-fs'); ok('Older Mac Safari: goes full screen', await full(p, true), await st(p)); await p.click('#t-fs'); ok('Older Mac Safari: leaves again', await full(p, false), await st(p)); await p.context().close();
  };
  const android = async () => {
    const p = await open({ viewport: { width: 915, height: 340 }, screen: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: UA.android }, TOUCH);
    await p.tap('#t-solo'); ok('Android: choosing a game goes full screen', await full(p, true), await st(p)); await p.tap('#solo [data-back]'); await p.tap('#t-fs'); ok('Android: button leaves', await full(p, false), await st(p));
    await p.tap('#t-solo'); await p.waitForTimeout(1500); const s = await st(p); ok('Android: does not force it again', !s.full, s); await p.context().close();
    const q = await open({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, userAgent: UA.android }, () => { window.AndroidBridge = {}; }); ok('Android app: no button', !(await see(q, 't-fs')), 0); await q.context().close();
  };
  await Promise.all([iphone(), icon().then(ipad), mac().then(android)]); await br.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
