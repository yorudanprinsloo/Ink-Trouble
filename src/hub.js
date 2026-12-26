// The menu between games: chapters, party games, challenges, the wardrobe and the sticker book.
// The 3D scene shows on the left, this panel sits on the right. V.hub tells the view what to show.
import { G, NETX, LOCAL, VIEW, H, R, DIFF, NAMES, req, ev } from './core.js';
import { STAGES, WORLDS, KIND } from './story.js';
import { GAMES } from './party.js';
import { daily, today, dayBefore, TWISTS } from './modes.js';
import { save, STICKERS, PAGES, RANKS, pageGot, has, give } from './save.js';
import { HATS, COLS, COLP, TRAILS, CHARMS } from './wear.js';
import { picture, heroFace } from './portraits.js';
import { BOSSES } from './boss.js';
import { SFX } from './audio.js';

const $ = id => document.getElementById(id), mine = () => NETX.role === 'local' ? LOCAL.active : NETX.me;
export const HUB = { tab: 'story', chap: 0, g: 0, ch: 'daily', who: 0, sub: 'hat', bk: 'stk', pick: null, at: 0 };
export const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 2h4l.5 2.8 1.9.8L18.7 4 21 6.3l-1.6 2.3.8 1.9L23 11v3l-2.8.5-.8 1.9 1.6 2.3-2.3 2.3-2.3-1.6-1.9.8L14 23h-4l-.5-2.8-1.9-.8L5.3 21 3 18.7l1.6-2.3-.8-1.9L1 14v-3l2.8-.5.8-1.9L3 6.3 5.3 4l2.3 1.6 1.9-.8z"/></svg>';
const TABS = [['story', 'Story'], ['party', 'Party'], ['chal', 'Challenges'], ['dress', 'Dress up'], ['book', 'Stickers']];
export const HUBHTML = `<section id="lobby" class="scr" hidden><div id="top"><div id="tabs">${TABS.map(([k, t]) => `<button data-t="${k}">${t}</button>`).join('')}</div><span id="bank" aria-label="Your stars"></span><button id="l-set" class="ic" aria-label="Settings">${GEAR}</button><button id="l-quit" class="small">Leave</button></div>
<div id="strip"></div><div id="pan"><div id="pn"></div><div id="ft"><p id="ft-t"></p><div class="row"><span class="seg" id="l-diff">${DIFF.map((d, i) => `<button data-d="${i}">${d.name[0] + d.name.slice(1).toLowerCase()}</button>`).join('')}</span><button id="l-go" class="pri">Start</button></div></div></div></section>`;

// ---------- Outfits ----------
export const lookOf = i => save.get('look' + i, {});
export function sendLooks() { if (NETX.role === 'local') for (const i of [0, 1]) req(i, 'look', lookOf(i)); else req(NETX.me, 'look', lookOf(NETX.me)); }
R.look = (who, l) => ev('look', who, { hat: String(l.hat || ''), col: l.col | 0, trail: String(l.trail || ''), charm: String(l.charm || '') });
H.look = (who, l) => { G.look = G.look.map((q, i) => i === who ? l : q); VIEW.dress(who, l); HUB.faces(heroFace(0, G.look[0]), heroFace(1, G.look[1])); };
const slot = { hat: 'h_', col: 'c_', trail: 't_', charm: 'm_' }, shelf = { hat: HATS, trail: TRAILS, charm: CHARMS };
const idOf = (s, k) => slot[s] + (s === 'col' ? HUB.who + '_' : '') + k;
const price = (s, k) => s === 'col' ? COLP : shelf[s][k].p, boss = (s, k) => s === 'hat' ? HATS[k].b : undefined;
const owned = (s, k) => k === '' || s === 'col' && +k === 0 || (boss(s, k) !== undefined ? !!save.get('done' + (boss(s, k) * 3 + 2), 0) : has(idOf(s, k)));
const wear = (s, k) => { const l = { ...lookOf(HUB.who), [s]: s === 'col' ? +k : k }; save.set('look' + HUB.who, l); req(HUB.who, 'look', l); };
// What the 3D preview has on: the saved outfit, plus whatever is being tried on
export const tryOn = i => { const l = { ...lookOf(i) }; if (HUB.tab === 'dress' && HUB.who === i && HUB.pick !== null) l[HUB.sub] = HUB.sub === 'col' ? +HUB.pick : HUB.pick; return l; };

// ---------- The panels ----------
const LITTLE = ['the', 'of', 'from', 'a', 'to', 'vs']; // OVER THE DESK becomes Over the Desk
export const nice = s => s.toLowerCase().split(' ').map((w, i) => i && LITTLE.includes(w) ? w : w.replace(/(^|-)([a-z])/g, (m, x, y) => x + y.toUpperCase())).join(' ').replace('the Blank', 'The Blank');
const pic = (p, c = '') => `<img class="${c}" data-p='${JSON.stringify(p)}' alt="">`;
const PICO = { turf: ['deco', 'inkwell'], stars: ['star', 1], potato: ['foe', 'bomb'], crumble: ['deco', 'block'], hockey: ['deco', 'pencils'], hand: ['deco', 'bell'], sumo: ['deco', 'drum'] };
const CH = { daily: { t: 'Daily Doodle', p: ['page', 1] }, rush: { t: 'Doodle Rush', p: ['foe', 'sketch'] }, endless: { t: 'Endless Escape', p: ['deco', 'rocket'] }, bossrush: { t: 'Boss Rush', p: ['boss', 0] } };
const PANE = {
  story() {
    const w = Math.floor(HUB.chap / 3), pg = [0, 1, 2].filter(k => pageGot(w * 3 + k)).length;
    return `<h2>${nice(WORLDS[w])}<small>Lost pages ${pg}/3</small></h2><div class="chs">${[0, 1, 2].map(j => { const i = w * 3 + j, r = save.get('rank' + i, 0), t = save.get('time' + i, 0), k = STAGES[i].k; return `<button class="ch${i === HUB.chap ? ' sel' : ''}" data-c="${i}"><small>${k === 'fly' ? 'Flight' : KIND[j]}${t ? ' · best ' + mmss(t) : ''}</small><b>${nice(STAGES[i].name)}</b><i class="rk r${r}">${r ? RANKS[r] : save.get('done' + i, 0) ? '★' : ''}</i></button>`; }).join('')}</div>`;
  },
  party: () => `<div class="gs">${[...GAMES.map((g, i) => [i, nice(g.name), PICO[g.k]]), [7, 'Ink Cup', ['cup', 1]]].map(([i, t, p]) => `<button class="gm${i === HUB.g ? ' sel' : ''}" data-g="${i}">${pic(p)}<b>${t}</b></button>`).join('')}</div>`,
  chal() {
    const b = { daily: save.get('dailyDay') === today() ? 'Done for today!' : streak() ? streak() + ' in a row' : 'New today', rush: save.get('rushWave', 0) ? 'Best: wave ' + save.get('rushWave', 0) : '', endless: save.get('bestRun', 0) ? 'Best: ' + save.get('bestRun', 0) + ' steps' : '', bossrush: save.get('bestBoss', 0) ? 'Best: ' + mmss(save.get('bestBoss', 0)) : '' };
    return `<div class="cs">${Object.entries(CH).map(([k, c]) => `<button class="gm wide${k === HUB.ch ? ' sel' : ''}" data-h="${k}">${pic(c.p)}<span><b>${c.t}</b><small>${b[k]}</small></span></button>`).join('')}</div>`;
  },
  dress() {
    const s = HUB.sub, l = lookOf(HUB.who), cur = String(l[s] ?? (s === 'col' ? 0 : '')), keys = s === 'col' ? COLS[HUB.who].map((_, i) => String(i)) : ['', ...Object.keys(shelf[s])];
    return `<div class="seg subs">${[['hat', 'Hats'], ['col', 'Colours'], ['trail', 'Trails'], ['charm', 'Charms']].map(([k, t]) => `<button data-s="${k}" class="${k === s ? 'sel' : ''}">${t}</button>`).join('')}${NETX.role === 'local' ? `<button data-w="${1 - HUB.who}" class="who${HUB.who}">${nice(NAMES[1 - HUB.who])} &#8250;</button>` : ''}</div><div class="its${s === 'charm' ? ' cm' : ''}">${keys.map(k => {
      const got = owned(s, k), on = cur === k, sel = HUB.pick === k, c = s === 'col' && COLS[HUB.who][k], tr = s === 'trail' && k && TRAILS[k];
      const art = !k && s !== 'col' ? '<u class="none"></u>' : c ? `<u class="dot" style="background:#${c[1].toString(16).padStart(6, '0')};border-color:#${c[3].toString(16).padStart(6, '0')}"></u>` : tr ? `<u class="tr">${[0, 1, 2, 3, 4].map(i => `<s style="background:#${tr.c[i % tr.c.length].toString(16).padStart(6, '0')}"></s>`).join('')}</u>` : s === 'charm' ? pic(CPIC[k]) : pic(['hat', k]);
      const nm = !k && s !== 'col' ? 'None' : c ? c[0] : shelf[s][k].t; return `<button class="it${on ? ' on' : ''}${sel ? ' sel' : ''}${got ? '' : ' no'}" data-i="${k}" aria-label="${nm}">${art}<b>${on ? '✓' : got ? '' : boss(s, k) !== undefined ? '?' : '★' + price(s, k)}</b>${s === 'charm' ? `<span>${nm}</span>` : ''}</button>`;
    }).join('')}</div>`;
  },
  book() {
    const got = save.get('stk', {}), n = STICKERS.filter(s => got[s.k]).length, np = PAGES.filter((_, i) => pageGot(i)).length;
    return `<div class="seg subs"><button data-b="stk" class="${HUB.bk === 'stk' ? 'sel' : ''}">Stickers ${n}/${STICKERS.length}</button><button data-b="pg" class="${HUB.bk === 'pg' ? 'sel' : ''}">Lost pages ${np}/18</button></div>` + (HUB.bk === 'stk' ? `<div class="its st">${STICKERS.map((s, i) => `<button class="it${got[s.k] ? '' : ' no'}${HUB.pick === String(i) ? ' sel' : ''}" data-i="${i}" aria-label="${s.t}">${pic(s.p)}</button>`).join('')}</div>` : `<div class="its pg">${PAGES.map((_, i) => `<button class="it${pageGot(i) ? '' : ' no'}${HUB.pick === String(i) ? ' sel' : ''}" data-i="${i}" aria-label="Page ${i + 1}"><em>${pageGot(i) ? i + 1 : '?'}</em></button>`).join('')}</div>`);
  }
};
export const CPIC = { heart: ['heart', 1], rapid: ['deco', 'pencils'], super: ['star', 2], reach: ['deco', 'pencil'], thorn: ['foe', 'sketch'], bond: ['wing', 1], tough: ['foe', 'shield'], swift: ['foe', 'mouse'], wind: ['hat', 'halo'], burst: ['hat', 'cork'], drip: ['deco', 'jar'], lucky: ['star', 1], magnet: ['foe', 'clip'] };
const streak = () => { const d = save.get('dailyDay'); return d === today() || d === dayBefore(today()) ? save.get('streak', 0) : 0; };
// The line under the panel, and what the big button does
const FOOT = {
  story: () => ['', 'Start', 1], party: () => [HUB.g > 6 ? 'Five random games in a row. Most wins takes the cup.' : GAMES[HUB.g].sub, 'Play', NETX.role === 'local'],
  chal() { const c = HUB.ch; if (c === 'daily') { const d = daily(today()); return [`<b>${nice(d.name)}, ${d.twists.map(t => nice(TWISTS[t][0])).join(' and ')}.</b> ${d.twists.map(t => TWISTS[t][1]).join(' ')}`, 'Play']; } return [{ rush: 'Wave after wave through all six worlds. Pick cards, beat bosses, and see how far you get.', endless: 'The road never stops. It gets faster and faster.', bossrush: 'All six bosses in a row, against the clock.' }[c], 'Play', 1]; },
  dress() {
    const s = HUB.sub, k = HUB.pick; if (k === null) return [{ hat: 'Tap a hat to try it on. Bosses leave you theirs when you beat them.', col: 'Tap a colour to try it on.', trail: 'A trail follows you when you run.', charm: 'A charm changes a small rule for you. Wear one at a time.' }[s], ''];
    const it = s === 'col' ? { t: COLS[HUB.who][k][0] } : k ? shelf[s][k] : { t: 'Nothing' }, got = owned(s, k), on = String(lookOf(HUB.who)[s] ?? (s === 'col' ? 0 : '')) === k, b = boss(s, k);
    return [`<b>${it.t}.</b> ` + (it.h || '') + (!got && b !== undefined ? ` Beat ${nice(BOSSES[b].name)} to get it.` : ''), got ? on ? '' : 'Wear it' : b !== undefined ? '' : 'Buy for ★ ' + price(s, k), 0, !got && b === undefined && save.get('bank', 0) < price(s, k)];
  },
  book() { const k = HUB.pick; if (k === null) return [HUB.bk === 'stk' ? 'Tap a sticker to see what it is for.' : 'Pages from the sketchbook, hidden in the puzzle chapters. Three in each.', '']; if (HUB.bk === 'stk') { const s = STICKERS[k], g = save.get('stk', {})[s.k]; return [`<b>${g ? s.t : 'Not yet.'}</b> ${s.h}`, '']; } return [pageGot(+k) ? `<b>Page ${+k + 1}.</b> ${PAGES[k]}` : `<b>Page ${+k + 1}.</b> Still lost somewhere in ${nice(WORLDS[Math.floor(k / 3)])}.`, '']; }
};
let queue = [];
export function drawHub(keep) {
  const t = HUB.tab, pn = $('pn'), y = keep ? pn.scrollTop : 0; document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('sel', b.dataset.t === t); b.classList.toggle('new', b.dataset.t === 'book' && save.get('newStk', 0) > 0); });
  if (!keep || keep === 1) { pn.innerHTML = PANE[t](); pn.className = 'p-' + t; pn.scrollTop = y; } $('bank').textContent = '★ ' + save.get('bank', 0);
  $('strip').innerHTML = t !== 'story' ? '' : WORLDS.map((w, i) => `<button data-v="${i}" class="face${Math.floor(HUB.chap / 3) === i ? ' sel' : ''}" aria-label="${nice(w)}">${pic(['boss', i])}</button>`).join('');
  const [txt, go, diff, poor] = FOOT[t](); $('ft-t').innerHTML = txt || (NETX.role === 'local' ? `You are ${nice(NAMES[mine()])}. The computer plays ${nice(NAMES[1 - mine()])}.` : `You are ${nice(NAMES[mine()])}. Either of you can press Start.`); $('ft').className = 'f-' + t; $('l-go').textContent = go; $('l-go').hidden = !go; $('l-go').disabled = !!poor; $('l-diff').hidden = !diff; document.querySelectorAll('#l-diff button').forEach(b => b.classList.toggle('sel', +b.dataset.d === G.diff));
  pictures($('lobby'));
}
// Fill in pictures a few at a time, so opening a page never stalls
export function pictures(root) { queue = [...root.querySelectorAll('img[data-p]')].concat(queue.filter(e => e.isConnected)); }
export function stepPictures() { for (let i = 0; i < 3 && queue.length; i++) { const e = queue.shift(); if (!e.isConnected || !e.dataset.p) { i--; continue; } e.src = picture(JSON.parse(e.dataset.p)); delete e.dataset.p; } }
export function openHub() { HUB.chap = Math.min(17, save.get('chap', 0)); HUB.who = mine(); HUB.pick = null; HUB.at = performance.now(); drawHub(); }
export function initHub(tap) {
  $('lobby').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.id === 'l-quit' || b.id === 'l-set') return; const d = b.dataset; SFX.play('ui'); let keep = 1;
    if (d.t) { HUB.tab = d.t; HUB.pick = null; keep = 0; if (d.t === 'book') save.set('newStk', 0); if (d.t === 'dress') HUB.who = mine(); } else if (d.v) { HUB.chap = d.v * 3 + Math.max(0, [0, 1, 2].findIndex(j => !save.get('done' + (d.v * 3 + j), 0))); } else if (d.c) HUB.chap = +d.c; else if (d.g) HUB.g = +d.g; else if (d.h) HUB.ch = d.h; else if (d.s) { HUB.sub = d.s; HUB.pick = null; keep = 0; } else if (d.w) { HUB.who = +d.w; HUB.pick = null; } else if (d.b) { HUB.bk = d.b; HUB.pick = null; keep = 0; }
    else if (d.d) { G.diff = +d.d; save.set('diff', G.diff); } else if (d.i !== undefined) { HUB.pick = d.i; if (HUB.tab === 'dress' && owned(HUB.sub, d.i)) wear(HUB.sub, d.i); VIEW.dress(HUB.who, tryOn(HUB.who)); } else if (b.id === 'l-go') { go(); return; }
    if (HUB.tab !== 'dress' || HUB.pick === null) [0, 1].forEach(i => VIEW.dress(i, NETX.role === 'local' ? lookOf(i) : G.look[i])); if (HUB.tab === 'story') save.set('chap', HUB.chap); drawHub(keep);
  });
}
function go() {
  const me = mine(), t = HUB.tab;
  if (t === 'story') req(me, 'start', 'story', HUB.chap, G.diff); else if (t === 'party') HUB.g > 6 ? req(me, 'start', 'cup', 0, G.diff) : req(me, 'start', 'party', HUB.g, G.diff);
  else if (t === 'chal') req(me, 'start', HUB.ch, HUB.ch === 'bossrush' ? 2 : 0, G.diff, HUB.ch === 'daily' ? today() : '');
  else if (t === 'dress' && HUB.pick !== null) { const s = HUB.sub, k = HUB.pick, p = price(s, k); if (!owned(s, k)) { if (save.get('bank', 0) < p) return; save.add('bank', -p); give(idOf(s, k)); SFX.play('buy'); } wear(s, k); drawHub(1); }
}
