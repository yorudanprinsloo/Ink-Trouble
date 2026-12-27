// Full screen. Android, Mac and iPad can be asked for it. Safari on iPhone can't, but it folds its bars
// away when a page scrolls. So on iPhone the menus sit on a tall empty page: one swipe up scrolls it, the
// bars go, and the page is held still again for the game. A Home Screen icon opens with no bars at all.
const el = document.documentElement, $ = id => document.getElementById(id);
const inFull = () => document.fullscreenElement || document.webkitFullscreenElement, mode = m => matchMedia(`(display-mode:${m})`).matches;
const can = !!((el.requestFullscreen && document.fullscreenEnabled) || (el.webkitRequestFullscreen && document.webkitFullscreenEnabled));
const apple = /Mac|iP(hone|ad|od)/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, ipad = apple && can, iphone = apple && !can;
// Nothing to hide: the Android app, opened from a Home Screen icon, or shown inside another page on an iPhone.
const app = () => !!window.AndroidBridge || (iphone && window.parent !== window) || navigator.standalone === true || mode('standalone') || (mode('fullscreen') && !inFull());

const svg = (d, c = 'fsi') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const GROW = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', SHRINK = 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', UP = 'M12 21V4M5 11l7-7 7 7', SHARE = 'M8 10H5v11h14V10h-3M12 15V3M8 6.5L12 3l4 3.5';
export const SHEETS = `
<section id="swipe" class="scr mid dim" hidden><div class="sw">${svg(UP, 'big')}<h2>Swipe up</h2><p>Slide one finger up the screen and the bars fold away.</p><p id="sw-tip" hidden>Still there? Tap the button at the left end of the address bar, then Hide Toolbar.</p><div class="row"><button id="sw-home" class="small">Add to Home Screen</button><button id="sw-no" class="small">Not now</button></div></div></section>
<section id="home" class="scr mid dim" hidden><div class="card"><h2>${ipad ? 'Full screen' : 'Add it to your Home Screen'}</h2>${ipad ? '<div class="row now"><button id="hm-go" class="pri">Go full screen now</button><span>Dragging down can close it, so this works better:</span></div>' : ''}<ol><li>Tap Share ${svg(SHARE)} in the browser. It may be behind the &bull;&bull;&bull; button.</li><li>Tap Add to Home Screen, then Add.</li><li>Open Ink Trouble from its new icon.</li></ol><p>The icon always opens with no bars. It keeps its own progress, separate from the browser.</p><button id="hm-ok" class="small">Got it</button></div></section>`;

let menu = true, bare = false, low = Infinity, keepOut = false, say = () => { }, t1 = 0, t2 = 0;
const sheet = id => { for (const s of ['swipe', 'home']) $(s).hidden = s !== id; $('ui').classList.toggle('veil', !!id); $('sw-tip').hidden = true; };

const enter = () => Promise.resolve(el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT)).then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } });
const go = () => { keepOut = false; enter().catch(() => say('This browser would not go full screen.')); };
// Android goes full screen by itself when a game is chosen, unless the player has just left it.
export const autoFull = () => { if (/Android/i.test(navigator.userAgent) && can && !keepOut && !inFull() && !app()) enter().catch(() => { }); };
const press = () => { if (inFull()) { keepOut = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else if (iphone) sheet('swipe'); else if (ipad) sheet('home'); else go(); };

// Called with true while a menu is up and false in play, and by itself whenever the screen changes.
export function syncScreen(m = menu) {
  menu = m; const inBar = iphone && !app(), h = innerHeight, wide = innerWidth > h;
  if (inBar) {
    if (wide && !(document.activeElement && document.activeElement.tagName === 'INPUT')) low = Math.min(low, h);
    const was = bare, arm = () => wide && menu && !bare; bare = wide && (h >= Math.min(screen.width, screen.height) - 4 || (scrollY > 20 && h >= low + 25));
    if (arm() && !el.classList.contains('swipe')) { el.classList.add('tall'); if (scrollY > 6000) scrollTo(0, 0); }
    el.classList.toggle('swipe', arm()); if (bare && !was && scrollY > 20) { sheet(); say('Full screen! Tap the top edge to get the bars back.'); }
  }
  const on = !!inFull(); for (const id of ['t-fs', 'p-fs']) {
    const b = $(id), html = on ? svg(SHRINK) + 'Leave full screen' : inBar ? svg(UP) + (id === 't-fs' ? 'Swipe up for full screen' : 'Full screen') : svg(GROW) + 'Full screen'; b.hidden = app() || !(can || iphone) || (inBar && bare); if (b.dataset.k !== html) { b.dataset.k = b.innerHTML = html; b.classList.toggle('up', inBar && !on); }
  }
}
export function initScreen(tap, toast) {
  say = toast; for (const id of ['t-fs', 'p-fs']) tap(id, press); tap('sw-no', () => sheet()); tap('sw-home', () => sheet('home')); tap('hm-ok', () => sheet()); if (ipad) tap('hm-go', () => { sheet(); go(); });
  // Safari can report the old size for a moment, so look again shortly after.
  const again = () => { syncScreen(); clearTimeout(t1); t1 = setTimeout(syncScreen, 350, undefined); }; for (const k of ['resize', 'orientationchange']) addEventListener(k, again); for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, again); if (window.visualViewport) visualViewport.addEventListener('resize', again);
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, () => { if ($('swipe').hidden) return; clearTimeout(t2); t2 = setTimeout(() => { syncScreen(); $('sw-tip').hidden = bare || scrollY < 20; }, 1200); }, { passive: true });
  // iOS 27 can open a Home Screen game that starts sideways a strip too short, until the phone is turned.
  if (apple && navigator.standalone) setTimeout(() => { if (innerWidth > innerHeight && innerHeight < Math.min(screen.width, screen.height) - 30 && screen.width < 500) say('Empty strip at the edge? Turn your phone upright and back once.'); }, 1500);
  syncScreen();
}
