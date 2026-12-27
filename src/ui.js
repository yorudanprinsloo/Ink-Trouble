// Menus, on-screen buttons and touch controls. Plain page elements on top of the 3D view.
import { G, NETX, VIEW, NAMES, req, H, clamp, maxHp } from './core.js';
import { NET } from './net.js';
import { LOCAL, onState } from './game.js';
import { STAGES, STORY, WORLDS } from './story.js';
import { BOSSES } from './boss.js';
import { bossOn, worldAt } from './run.js';
import { GAMES } from './party.js';
import { CARDS, PER } from './rush.js';
import { TWISTS } from './modes.js';
import { hintFor } from './adv.js';
import { cpuSays } from './cpu.js';
import { AU, SFX, MUS } from './audio.js';
import { V, project } from './view.js';
import { SHEETS, initScreen, syncScreen, autoFull } from './screen.js';
import { save, RANKS, rankOf, settle, fresh, gotPage, PAGES, pageGot } from './save.js';
import { HUB, HUBHTML, CPIC, initHub, openHub, sendLooks, pictures, stepPictures, mmss, nice } from './hub.js';

const $ = id => document.getElementById(id), root = $('ui');
export const mine = () => NETX.role === 'local' ? LOCAL.active : NETX.me;
const HT = '<svg class="ht" viewBox="0 0 32 32"><path d="M16 28C4 19 3 12 5 8c3-6 9-4 11 1 2-5 8-7 11-1 2 4 1 11-11 20z"/></svg>';
const three = (id, names) => `<span class="seg" id="${id}">${names.map((n, i) => `<button data-n="${i}">${n}</button>`).join('')}</span>`;
root.innerHTML = `
<section id="title" class="scr"><h1 class="logo"><small>Nib &amp; Smudge in</small>Ink Trouble</h1><div class="row"><button id="t-host" class="pri">Host a game</button><button id="t-join" class="pink">Join a game</button><button id="t-solo">Play solo</button><button id="t-how" class="small">How to play</button><button id="t-set" class="small">Settings</button></div><button id="t-fs" class="small" hidden></button></section>
<section id="host" class="scr mid dim" hidden><div class="card"><h2>Host a game</h2><div id="h-who"><p>Who do you want to be?</p><div class="row"><button id="h-nib" class="pri">Nib, who draws</button><button id="h-smu" class="pink">Smudge, who rubs out</button></div></div><div id="h-code" hidden><p>Tell your partner this room code:</p><div class="code" id="h-c"></div><p class="stat" id="h-s"></p><button id="h-inv" class="pri">Send invite</button></div><p></p><button class="small" data-back>Back</button></div></section>
<section id="solo" class="scr mid dim" hidden><div class="card"><h2>Play solo</h2><p>Who do you want to be? The computer plays the other one.</p><div class="row"><button id="o-nib" class="pri">Nib, who draws</button><button id="o-smu" class="pink">Smudge, who rubs out</button></div><p></p><button class="small" data-back>Back</button></div></section>
<section id="join" class="scr mid dim" hidden><div class="card"><h2>Join a game</h2><p>Type the 4 letters from your partner's phone.</p><div class="row"><input id="j-c" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Room code"><button id="j-go" class="pri">Join</button></div><p class="stat" id="j-s"></p><button class="small" data-back>Back</button></div></section>
<section id="how" class="scr mid dim" hidden><div class="card"><h2>How to play</h2><div class="legend"><b>Move</b><span>Slide your left thumb anywhere on the left side.</span><b>Nib</b><span>Tap INK to draw dotted things in. SPLOT drops an ink puddle in the air you can both stand on.</span><b>Smudge</b><span>Tap RUB to rub out grey pencil. DASH zooms through pink stuff and wipes it away.</span><b>Fights</b><span>You both shoot by yourselves. Smudge strips grey armour, then Nib's ink really hurts.</span><b>Down?</b><span>Touch your partner to bring them back.</span><b>Super</b><span>When the red button is full, BOTH press it.</span><b>Stars</b><span>Spend them on hats, colours, trails and charms under Dress up.</span></div><button class="pri" data-back>Got it</button></div></section>
${HUBHTML}
<section id="story" class="scr" hidden><div class="say"><img alt=""><div class="bub"><b></b><span></span><i>TAP</i></div></div><button id="s-skip" class="small" style="position:absolute;right:var(--r);top:var(--t)">Skip</button></section>
<section id="hud" class="scr" hidden>
 <div class="bar p0"><div class="face"></div><div class="hearts"></div></div><div class="bar p1"><div class="face"></div><div class="hearts"></div></div>
 <div id="mid"><span></span><div class="meter"><i></i><u style="left:34%"></u><u style="left:68%"></u></div></div><div id="hint"></div><div id="ban"></div><div id="pops"></div><div id="far"><i></i><div class="face"></div></div>
 <div id="stick" hidden><i></i></div>
 <button id="ba" class="pad">INK</button><button id="bs" class="pad">SPLOT</button><button id="bj" class="pad">JUMP</button><button id="bu" class="pad">SUPER</button>
 <div id="emo"><button aria-label="Heart">&#10084;&#65038;</button><button>Go!</button><button>Wait!</button></div><button id="swap" class="pri">Swap</button><button id="pause" aria-label="Pause">II</button>
 <div id="leaf"><h3></h3><p></p></div><div id="cards" hidden><h2>Pick a card</h2><div class="row"></div><p></p></div></section>
<section id="intro" class="scr mid" hidden><h3></h3><h2></h2><p></p></section>
<section id="done" class="scr mid" hidden><div class="card" style="position:relative"><div class="rank"></div><h2></h2><div id="d-b"></div><div id="d-e"></div><div class="row"><button id="d-go" class="pri">Next</button><button id="d-quit" class="small">Menu</button></div><p class="stat" id="d-w"></p></div></section>
<section id="paus" class="scr mid dim" hidden><div class="card"><h2>Paused</h2><p id="p-m"></p><div class="row"><button id="p-go" class="pri">Keep playing</button><button id="p-set" class="small">Settings</button><button id="p-fs" class="small" hidden></button><button id="p-quit" class="small">Quit to menu</button></div></div></section>
<section id="sets" class="scr mid dim" hidden><div class="card"><h2>Settings</h2><div class="legend"><b>Music</b>${three('z-mus', ['Off', 'Quiet', 'On'])}<b>Sounds</b>${three('z-sfx', ['Off', 'Quiet', 'On'])}<b id="z-b">Buzz</b>${three('z-buz', ['Off', 'On'])}</div><p class="small">On a computer: arrow keys to move, Space to jump, J to shoot, K for your move, Q for SUPER. Game controllers work too.</p><button class="pri" id="z-ok">Done</button></div></section>${SHEETS}
<div id="toast" hidden></div>`;
const q = (s, e = root) => e.querySelector(s), tap = (id, f) => { (typeof id === 'string' ? $(id) : id).addEventListener('click', e => { AU.init(); SFX.play('ui'); f(e); }); };
let face = {}, scr = 'title', toastT = 0;
export function setFaces(f) { face = f; ['.p0', '.p1'].forEach((s, i) => { q(s + ' .face').style.backgroundImage = `url(${f[i]})`; }); }
HUB.faces = (a, b) => { face[0] = a; face[1] = b; setFaces(face); };
function show(n) { scr = n; for (const s of ['title', 'solo', 'host', 'join', 'how', 'lobby', 'story', 'hud', 'intro', 'done', 'paus']) $(s).hidden = !(s === n || n === 'intro' && s === 'hud'); V.hub = n === 'lobby' ? HUB : null; syncScreen(!['story', 'intro', 'hud'].includes(n)); }
export const toast = t => { $('toast').textContent = t; $('toast').hidden = false; toastT = 3; };

// ---------- Menus ----------
tap('t-host', () => { autoFull(); $('h-who').hidden = false; $('h-code').hidden = true; show('host'); }); tap('t-join', () => { autoFull(); $('j-s').textContent = ''; show('join'); });
tap('t-solo', () => { autoFull(); show('solo'); }); for (const [id, w] of [['o-nib', 0], ['o-smu', 1]]) tap(id, () => { NETX.role = 'local'; LOCAL.active = w; sendLooks(); H.menu(); }); tap('t-how', () => show('how'));
for (const [id, w] of [['h-nib', 0], ['h-smu', 1]]) tap(id, () => { NET.host(w); $('h-who').hidden = true; $('h-code').hidden = false; });
root.querySelectorAll('[data-back]').forEach(b => tap(b, () => { if (scr !== 'how') NET.leave(); show('title'); }));
tap('h-inv', () => { const url = /^https?:/.test(location.href) ? location.origin + location.pathname + '?room=' + NET.code : 'https://yorudanprinsloo.github.io/Ink-Trouble/?room=' + NET.code, text = 'Come play Ink Trouble with me! Room code: ' + NET.code; if (window.AndroidBridge && window.AndroidBridge.share) window.AndroidBridge.share(text + ' ' + url); else if (navigator.share) navigator.share({ text, url }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Invite copied. Paste it to your partner.'), () => toast('Your code is ' + NET.code)); });
const join = () => { const c = $('j-c').value.toUpperCase().trim(); if (c.length < 4) { $('j-s').textContent = 'The code has 4 letters.'; return; } $('j-c').blur(); NET.join(c); }; tap('j-go', join); $('j-c').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join(); });
NET.on = () => { for (const id of ['h-s', 'j-s']) { $(id).textContent = NET.status; $(id).classList.toggle('bad', NET.bad); } $('h-c').textContent = NET.code; pauseInfo(); if (!NET.connected && (G.kind || G.st === 'lobby' || G.st === 'story')) toast(NET.status); };
// ---------- Settings ----------
const LV = [0, 0.45, 1], old = save.get('mute', false) ? 0 : 2; const sets = () => { AU.setVol(LV[save.get('mus', old)], LV[save.get('sfx', old)]); for (const [id, k, v] of [['z-mus', 'mus', old], ['z-sfx', 'sfx', old], ['z-buz', 'buzz', 1]]) $(id).querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === save.get(k, v))); };
for (const [id, k] of [['z-mus', 'mus'], ['z-sfx', 'sfx'], ['z-buz', 'buzz']]) $(id).querySelectorAll('button').forEach((b, i) => tap(b, () => { save.set(k, i); sets(); if (k === 'buzz' && i) VIEW.buzz(mine(), 60); }));
if (!navigator.vibrate) $('z-b').hidden = $('z-buz').hidden = true; for (const id of ['t-set', 'p-set', 'l-set']) tap(id, () => { sets(); $('sets').hidden = false; }); tap('z-ok', () => { $('sets').hidden = true; }); sets();
VIEW.buzz = (who, ms) => { if (who === mine() && navigator.vibrate && save.get('buzz', 1)) try { navigator.vibrate(ms); } catch (e) { } };
G.diff = save.get('diff', 1); initHub(tap); const leave = () => { H.menu(); G.paused = false; NET.leave(); G.st = 'menu'; show('title'); MUS.start('title'); }; tap('l-quit', leave);
// A guest whose host is gone has nobody to ask, so quitting leaves the room.
const cutOff = () => NETX.role === 'client' && !NET.connected, quit = () => cutOff() ? leave() : req(mine(), 'quit');
const pauseInfo = () => { $('p-m').textContent = NET.role && !NET.connected ? NET.status : ''; $('p-go').hidden = cutOff(); $('p-quit').textContent = cutOff() ? 'Leave game' : 'Quit to menu'; };
$('story').addEventListener('click', e => { AU.init(); if (e.target.id === 's-skip') req(mine(), 'skip'); else if (G.story) { SFX.play('ui'); req(mine(), 'story', G.story.line); } });
tap('pause', () => req(mine(), 'pause', true)); tap('p-go', () => req(mine(), 'pause', false)); tap('p-quit', quit); tap('d-quit', quit); tap('d-go', () => { req(mine(), 'ready'); $('d-w').textContent = G.ready[0] && G.ready[1] ? '' : 'Waiting for your partner...'; });
tap('swap', () => { LOCAL.active = 1 - LOCAL.active; padNames(); }); [...$('emo').children].forEach((b, i) => tap(b, () => req(mine(), 'emote', i)));
window.onAppBack = () => { if (G.kind && G.st === 'play') req(mine(), 'pause', !G.paused); else if (G.st === 'menu' && scr === 'title' && window.AndroidBridge) window.AndroidBridge.exit(); else if (G.st === 'menu') { NET.leave(); show('title'); } };
window.onAppPause = () => { if (AU.ctx) AU.ctx.suspend(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (AU.ctx) AU.ctx.suspend(); if (G.kind && G.st === 'play') { req(mine(), 'pause', true); NET.t = 0; NET.tick(0); } } else if (AU.ctx) AU.ctx.resume(); });

// Which tune plays: puzzle, escape and boss of each world
const T2 = [['title', 'chase', 'boss1'], ['music', 'chase', 'boss2'], ['tower', 'chase2', 'boss3'], ['kitchen', 'chase2', 'boss4'], ['attic', 'fly', 'boss5'], ['blank', 'chase3', 'boss6']];
const tuneOf = () => G.party ? 'party' : G.boss ? T2[G.boss.i][2] : V.wiping ? 'chase3' : G.run && G.run.endless ? T2[worldAt(G.run, G.run.d)][1] : T2[G.world][G.kind === 'adv' ? 0 : 1];
function introText() {
  const st = STAGES[G.stage], m = G.mode, w = G.world, solo = NETX.role === 'local', b = G.kind === 'boss' && BOSSES[w], how = b ? b.sub : G.kind === 'run' ? 'Slide left and right to change lanes. Smudge rubs out walls, Nib bridges pits.' : G.kind === 'fly' ? 'Slide your thumb to fly anywhere. ROLL spins you through danger.' : "Your moves open your partner's path, and theirs open yours. " + (solo ? 'The computer plays ' + NAMES[1 - LOCAL.active] + '.' : 'Talk to each other!');
  if (G.party) return [G.party.cup ? `INK CUP, GAME ${G.party.cup.n + 1} OF 5` : 'PARTY GAME', GAMES[G.party.g].name, GAMES[G.party.g].sub];
  if (m === 'rush') { const v = G.rush.wave; return ['DOODLE RUSH', G.boss ? BOSSES[w].name : WORLDS[w], G.boss ? 'BOSS WAVE!' : `Waves ${v + 1} to ${v + PER - 1}, and then a boss.` + (v ? '' : ' Stay together!')]; }
  if (m === 'endless') return ['HOW FAR CAN YOU GET?', 'ENDLESS ESCAPE', how]; if (m === 'daily') return ['DAILY DOODLE: ' + st.name, Object.keys(G.mut).map(k => TWISTS[k][0]).join(' + '), Object.keys(G.mut).map(k => TWISTS[k][1]).join(' ')];
  return [b ? 'BOSS FIGHT' : WORLDS[w], st.name, how];
}
onState.fn = s => {
  $('cards').hidden = true; if (s !== 'pause' && s !== 'ready') $('leaf').classList.remove('in');
  if (s === 'lobby') { show('lobby'); openHub(); MUS.start('title'); }
  else if (s === 'story' || s === 'line') { const o = G.story, L = STORY[o.id][o.line], b = L[0][0] === 'B', bi = b && L[0][1] ? +L[0][1] : o.w; show('story'); q('#story .say').classList.toggle('right', L[0] !== 'N'); q('#story img').src = b ? face[2 + bi] : face[L[0] === 'S' ? 1 : 0]; q('#story b').textContent = b ? BOSSES[bi].name : L[0] === 'S' ? 'SMUDGE' : 'NIB'; q('#story span').textContent = L[1]; if (s === 'story') MUS.start(o.id === 'end' ? 'ending' : 'puzzle'); }
  else if (s === 'intro') { show('intro'); $('intro').style.opacity = 1; const [a, b, c] = introText(); q('#intro h3').textContent = a; q('#intro h2').textContent = b; q('#intro p').textContent = c; MUS.start(tuneOf()); padNames(); }
  else if (s === 'play') { show('hud'); }
  else if (s === 'win' || s === 'lose' || s === 'end') { if (s === 'end') { show(''); SFX.play('fanfare'); } setTimeout(() => { if (G.st === s) results(s); }, s === 'end' ? 2800 : s === 'win' ? 1500 : 900); } // the ending is worth a look first
  else if (s === 'pause') { $('paus').hidden = !G.paused; if (!G.paused) $('sets').hidden = true; pauseInfo(); syncScreen(G.paused || scr !== 'hud'); }
  else if (s === 'ready') { $('d-w').textContent = G.ready[mine()] ? 'Waiting for your partner...' : G.ready[1 - mine()] ? 'Your partner is ready!' : ''; }
};
const rows = l => '<table>' + l.map(([a, b, c]) => `<tr><td>${a}</td><td${c === undefined ? ' colspan="2"' : ''}>${b}</td>${c === undefined ? '' : `<td>${c}</td>`}</tr>`).join('') + '</table>';
function results(s) {
  const got = settle(s), m = G.mode, T = G.stageT, P = G.party, title = t => { q('#done h2').textContent = t; }, body = h => { $('d-b').innerHTML = h; }, rk = q('#done .rank'), bad = G.falls[0] + G.falls[1] + G.hits[0] + G.hits[1];
  show('done'); $('done').classList.toggle('dim', s === 'lose'); $('done').classList.toggle('fin', s === 'end' && m === 'story'); $('d-w').textContent = ''; rk.textContent = ''; $('d-go').textContent = 'Next'; const who = `<tr><td></td><th>NIB</th><th>SMUDGE</th></tr>`;
  if (P) { const c = P.cup; title(P.win < 0 ? "It's a draw!" : nice(NAMES[P.win]) + ' wins!'); body(`<table>${who}<tr><td>${GAMES[P.g].to ? 'Points' : 'Score'}</td><td>${P.sc[0]}</td><td>${P.sc[1]}</td></tr>${c ? `<tr><td>Cup</td><td>${'★'.repeat(c.wins[0]) || '-'}</td><td>${'★'.repeat(c.wins[1]) || '-'}</td></tr>` : ''}</table>` + (c && c.n === 4 ? `<p><b>${c.wins[0] === c.wins[1] ? 'You share the Ink Cup!' : nice(NAMES[c.wins[0] > c.wins[1] ? 0 : 1]) + ' takes the Ink Cup!'}</b></p>` : '')); $('d-go').textContent = c ? c.n < 4 ? 'Next game' : 'Done' : 'Again'; }
  else if (m === 'rush' && s === 'lose') { title('Rubbed out!'); body(rows([['Wave', G.rush.wave], ['Score', G.rush.score], ['Best score', save.get('rush', 0)]])); $('d-go').textContent = 'Play again'; }
  else if (m === 'endless' && s === 'lose') { title('What a run!'); body(rows([['Steps', Math.floor(G.run.d)], ['Best', save.get('bestRun', 0)], ['Stars', G.stars]])); $('d-go').textContent = 'Play again'; }
  else if (s === 'win') {
    title(G.kind === 'boss' ? 'A knockout!' : G.kind === 'run' || G.kind === 'fly' ? 'You got away!' : 'What a team!'); if (m !== 'daily') rk.textContent = RANKS[rankOf(bad)]; else $('d-go').textContent = 'Done';
    body(`<table>${who}<tr><td>Bumps</td><td>${G.hits[0]}</td><td>${G.hits[1]}</td></tr>${G.kind === 'adv' ? `<tr><td>Tumbles</td><td>${G.falls[0]}</td><td>${G.falls[1]}</td></tr>` : ''}<tr><td>Time</td><td colspan="2">${mmss(T)}</td></tr>${G.kind === 'adv' ? `<tr><td>Stars</td><td colspan="2">${G.stars} of ${G.L.stars}</td></tr>` : ''}</table>`);
  } else if (s === 'lose') { title('So close!'); const p = G.boss ? 1 - G.boss.hp / G.boss.max : G.run ? G.run.d / G.run.end : G.fly ? G.fly.go / G.fly.end : 0; body(`<p>${G.boss ? 'You wore down ' + Math.round(p * 100) + '% of ' + BOSSES[G.world].name + '.' : 'You made it ' + Math.round(p * 100) + '% of the way.'}</p><div class="meter" style="margin-bottom:1em"><i style="width:${p * 100}%"></i></div>`); $('d-go').textContent = 'Try again'; }
  else if (m === 'bossrush') { title('Six down!'); body(rows([['Your time', mmss(G.tot.t)], ['Best time', mmss(save.get('bestBoss', G.tot.t))], ['Bumps', G.tot.hits[0] + G.tot.hits[1]]])); rk.textContent = '♥'; $('d-go').textContent = 'Done'; }
  else { title('The End'); body('<p>The page is full again, and everybody is back where they belong. You did it together.</p>'); $('d-go').textContent = 'Back to the desk'; }
  const all = got.reduce((a, g) => a + g[1], 0), st = fresh.splice(0); $('d-e').innerHTML = (got.length ? `<ul class="earn">${got.map(([t, v]) => `<li>${t}<b>+${v}</b></li>`).join('')}<li class="sum">Stars for you<b>★ ${all}</b></li></ul>` : '') + st.slice(0, 3).map(k => `<div class="nst"><img data-p='${JSON.stringify(k.p)}' alt=""><span>New sticker<b>${k.t}</b></span></div>`).join(''); pictures($('d-e')); if (s === 'end' || P && P.cup && P.cup.n === 4) SFX.play('cheer'); else if (st.length) SFX.play('solve');
}
// A lost page: its text slides in at the side for a while. The sticker book keeps it.
VIEW.page = n => { const id = G.world * 3 + n, isNew = !pageGot(id); if (G.mode !== 'story') return; gotPage(G.world, n); if (isNew) { q('#leaf h3').textContent = 'Page ' + (id + 1); q('#leaf p').textContent = PAGES[id]; $('leaf').classList.add('in'); clearTimeout(leafT); leafT = setTimeout(() => $('leaf').classList.remove('in'), 9000); } }; let leafT = 0;
// Doodle Rush: pick one of three
VIEW.cards = () => {
  const c = G.rush && G.rush.cards, box = $('cards'); box.hidden = !c; if (!c) return; const m = mine(), my = c.pick[m]; q('.row', box).innerHTML = c.list[m].map((k, i) => `<button class="cd${my === i ? ' sel' : my >= 0 ? ' off' : ''}" data-k="${i}"><img data-p='${JSON.stringify(CPIC[k])}' alt=""><b>${CARDS[k][0]}</b><span>${CARDS[k][1]}</span></button>`).join('');
  q('p', box).textContent = my >= 0 ? 'Waiting for ' + nice(NAMES[1 - m]) + '...' : c.pick[1 - m] >= 0 ? nice(NAMES[1 - m]) + ' has picked.' : ''; q('h2', box).textContent = my >= 0 ? 'Good choice!' : 'Pick a card'; pictures(box);
};
$('cards').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { SFX.play('ui'); req(mine(), 'card', +b.dataset.k); } });

// ---------- Touch, keys and buttons ----------
const I = { x: 0, z: 0, j: false, jp: 0, sk: 0, at: 0, atH: false, lc: 0, id: null, ax: 0, ay: 0 }, keys = {};
const stick = $('stick'), knob = q('i', stick);
addEventListener('pointerdown', e => { AU.init(); if (e.target.closest('button,input,.card,#story,#lobby') || !$('paus').hidden) return; if (e.clientX < innerWidth * 0.5 && I.id === null && G.kind) { I.id = e.pointerId; I.ax = e.clientX; I.ay = e.clientY; I.lane = e.clientX; stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = 'translate(-50%,-50%)'; } });
addEventListener('pointermove', e => { if (e.pointerId !== I.id) return; let dx = e.clientX - I.ax, dy = e.clientY - I.ay; const R0 = Math.max(34, innerHeight * 0.13), d = Math.hypot(dx, dy); if (d > R0 * 1.35) { const k = (d - R0 * 1.35) / d; I.ax += dx * k; I.ay += dy * k; stick.style.left = I.ax + 'px'; stick.style.top = I.ay + 'px'; dx = e.clientX - I.ax; dy = e.clientY - I.ay; } const m = Math.min(1, d / R0), dd = Math.hypot(dx, dy) || 1, k2 = m < 0.16 ? 0 : m; I.x = dx / dd * k2; I.z = dy / dd * k2; knob.style.transform = `translate(calc(-50% + ${dx / dd * m * R0 * 0.8}px),calc(-50% + ${dy / dd * m * R0 * 0.8}px))`; if (G.kind === 'run') { const s = innerWidth * 0.055; if (Math.abs(e.clientX - I.lane) > s) { I.lc = Math.sign(e.clientX - I.lane); I.lane = e.clientX; } } });
const up = e => { if (e.pointerId === I.id) { I.id = null; I.x = I.z = 0; stick.hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const pad = (id, dn, upF) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('on'); dn(); }); const f = () => { b.classList.remove('on'); upF && upF(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('contextmenu', e => e.preventDefault()); };
pad('bj', () => { I.jp = 0.1; I.j = true; }, () => { I.j = false; }); pad('bs', () => { I.sk = 0.1; }); pad('ba', () => { I.at = 0.25; I.atH = true; }, () => { I.atH = false; }); pad('bu', () => req(mine(), 'super'));
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.code; if (!keys[k]) { if (k === 'Space') I.jp = 0.1; if (k === 'KeyK' || k === 'ShiftLeft') I.sk = 0.1; if (k === 'KeyJ' || k === 'KeyF') I.at = 0.25; if (k === 'KeyE' && !$('swap').hidden && !$('hud').hidden) $('swap').click(); if (k === 'KeyQ') req(mine(), 'super'); if (/^Digit[123]$/.test(k) && G.rush && G.rush.cards) req(mine(), 'card', +k[5] - 1); if (k === 'Escape' && G.kind && G.st === 'play') req(mine(), 'pause', !G.paused); if (k === 'ArrowLeft' || k === 'KeyA') I.lc = -1; if (k === 'ArrowRight' || k === 'KeyD') I.lc = 1; if ((k === 'ArrowUp' || k === 'KeyW') && G.kind === 'run') I.jp = 0.1; } keys[k] = 1; if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
// A game controller: left stick to move, A jump, X shoot, B your move, Y SUPER, Start to pause
const PB = []; function padRead() {
  let g = null; try { g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); } catch (e) { } if (!g) return null; const dn = i => !!(g.buttons[i] && g.buttons[i].pressed), hit = i => { const v = dn(i), h = v && !PB[i]; PB[i] = v; return h; }; let x = g.axes[0] || 0, z = g.axes[1] || 0; if (Math.hypot(x, z) < 0.22) x = z = 0; if (dn(14)) x = -1; if (dn(15)) x = 1; if (dn(12)) z = -1; if (dn(13)) z = 1;
  if (hit(0)) I.jp = 0.1; if (hit(1)) I.sk = 0.1; if (hit(2)) I.at = 0.25; if (hit(3)) req(mine(), 'super'); if (hit(9) && G.kind && G.st === 'play') req(mine(), 'pause', !G.paused); const l = Math.abs(x) > 0.6 ? Math.sign(x) : 0; if (l && l !== PB.l) I.lc = l; PB.l = l; return { x, z, j: dn(0), at: dn(2) };
}
export function readInput(dt) {
  const gp = padRead(); let x = I.x || (gp ? gp.x : 0), z = I.z || (gp ? gp.z : 0); const k = (a, b) => (keys[a] || keys[b] ? 1 : 0), kx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), kz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); if (kx || kz) { x = kx; z = kz; }
  const o = { x, z, j: I.j || !!keys.Space || !!(gp && gp.j), jp: I.jp > 0, sk: I.sk > 0, at: I.at > 0 || I.atH || !!keys.KeyJ || !!keys.KeyF || !!(gp && gp.at), lc: V.look > 0.5 ? -I.lc : I.lc }; I.jp = I.sk = 0; I.at = Math.max(0, I.at - dt); I.lc = 0; return o;
}
function padNames() { const i = mine(); $('ba').textContent = i ? 'RUB' : 'INK'; $('bs').textContent = G.kind === 'run' ? (i ? 'RUB' : 'BRIDGE') : i || G.party ? 'DASH' : 'SPLOT'; $('swap').textContent = 'Swap to ' + (i ? 'Nib' : 'Smudge'); }

// ---------- Heads-up display ----------
const txt = (e, t) => { if (e.textContent !== t) e.textContent = t; }, hid = (e, v) => { if (e.hidden !== v) e.hidden = v; }; const els = { mid: q('#mid span'), bar: q('#mid .meter'), fill: q('#mid i'), ticks: root.querySelectorAll('#mid u'), hint: $('hint'), ban: $('ban'), far: $('far'), pops: $('pops') }; let hs = ['', ''];
export function drawUI(dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true; stepPictures();
  if (G.st === 'intro' && G.stT > 1.7) $('intro').style.opacity = 0;
  const on = !!G.kind, m = mine(), P = G.party; if (on && G.st === 'play' && MUS.name && MUS.name !== tuneOf()) MUS.start(tuneOf()); MUS.rate = G.boss && G.st === 'play' ? 1 + G.boss.ph * 0.05 : P && P.T > 0 && P.T < 10 ? 1.16 : G.run && G.run.endless ? 1 + Math.min(0.2, G.run.d / 30000) : 1; $('danger').style.opacity = on && G.st === 'play' && !G.run && !G.fly && !P && (G.p[m].hp <= 1 || V.near > 0.1) ? 0.3 + 0.12 * Math.sin(performance.now() / 160) : 0; if ($('hud').hidden) { els.pops.textContent = ''; V.pops.length = 0; return; }
  const me = G.p[m], fly = G.fly, run = G.run || fly;
  [0, 1].forEach(i => {
    let h, n = 0, k; if (P) { const to = GAMES[P.g].to; k = 'P' + P.sc[i] + (to ? '/' + to : ''); h = to && to < 4 ? '<b class="sc">' + Array.from({ length: to }, (_, j) => `<u class="${j < P.sc[i] ? 'on' : ''}"></u>`).join('') + '</b>' : `<b class="sc">${P.sc[i]}</b>`; } else { const c = run ? (i === m ? run.lives : -1) : Math.max(0, G.p[i].hp); n = run ? run.max : maxHp(i); k = c + '/' + n; h = c < 0 ? '' : Array.from({ length: Math.max(n, c) }, (_, j) => j < c ? HT : HT.replace('ht', 'ht off')).join(''); }
    if (hs[i] !== k) { hs[i] = k; q('.p' + i + ' .hearts').innerHTML = h; } q('.p' + i).classList.toggle('me', i === m);
  });
  const b = G.boss, rb = G.run && bossOn(), bar = (t, v, c) => { txt(els.mid, t); if (v !== undefined) { els.fill.style.width = clamp(v, 0, 1) * 100 + '%'; els.fill.style.background = `var(--${c})`; } }, end = G.run && G.run.endless; hid(els.bar, !(b || run) || !!end && !rb); els.ticks.forEach(t => hid(t, !b));
  if (P) bar(P.T > 0 && G.st === 'play' ? mmss(Math.ceil(P.T)) : GAMES[P.g].name); else if (b) bar(b.fin ? 'DRAW THE ENDING! BOTH PRESS SUPER!' : BOSSES[b.i].name, b.hp / b.max, b.bare > 0 ? 'gold' : 'red'); else if (rb && run.d > rb.z - 4) bar('TAP TO DRIVE HIM BACK!', rb.hp / 24, 'gold');
  else if (fly) bar(fly.boss ? 'JOLLY JACK' : '★ ' + G.stars + '   TEDDIES ' + fly.toys + ' / ' + fly.toyN, fly.boss ? (fly.boss.hp[0] + fly.boss.hp[1]) / fly.boss.max / 2 : fly.go / fly.end, fly.boss ? 'red' : 'blue'); else if (end) bar(Math.floor(run.d) + ' STEPS   ★ ' + G.stars); else if (run) bar('RUN!   ★ ' + G.stars, run.d / run.end, 'blue');
  else if (G.rush) bar('WAVE ' + G.rush.wave + ' ★ ' + G.rush.score); else bar(G.L ? '★ ' + G.stars + ' / ' + G.L.stars : '');
  const h = G.st !== 'play' ? '' : P ? (P.rd === 0 && G.stageT < 7 ? GAMES[P.g].sub : '') : G.kind === 'adv' ? cpuSays(m) || hintFor(m) : fly && fly.hint && fly.hint[1] > fly.t ? fly.hint[0] : G.L && G.L.holes && G.stageT < 9 ? (m ? 'When the floor is rubbed out, stay on what is left. Nib can ink it back in.' : 'When the floor is rubbed out, INK it back in!') : ''; txt(els.hint, h); hid(els.hint, !h || !$('cards').hidden); const bn = G.banner && G.banner.until > G.time ? G.banner.t : G.supP[1 - m] > G.time - 2.5 && G.sup >= 100 ? 'HIT SUPER!' : ''; txt(els.ban, $('cards').hidden ? bn : '');
  const fight = !!(b || G.rush), hot = !!me.tgt; hid($('ba'), !!(run || fight || P)); $('ba').classList.toggle('hot', hot); hid($('bu'), !fight); hid($('bs'), !!fly); txt($('bj'), fly ? 'ROLL' : 'JUMP'); if (fight) { $('bu').style.setProperty('--k', G.sup + '%'); $('bu').classList.toggle('hot', G.sup >= 100); } $('bs').style.opacity = !run && (me.cd > 0 || (m === 0 && !P && !me.padOk)) ? 0.5 : 0.94; hid($('swap'), !(NETX.role === 'local' && G.kind === 'adv')); hid($('emo'), NETX.role === 'local');
  // arrow to a partner who is out of view
  const o = G.p[1 - m]; let fr = true; if (!run && G.st === 'play') { const [x, y, f] = project(o.x, o.y + 1, o.z), W = innerWidth, Hh = innerHeight; if (!f || x < 10 || x > W - 10 || y < 0 || y > Hh) { fr = false; let dx = x - W / 2, dy = y - Hh / 2; if (!f) { dx = -dx; dy = Math.abs(dy) + 200; } const k = Math.min((W / 2 - 60) / Math.abs(dx || 1), (Hh / 2 - 60) / Math.abs(dy || 1)); const fx = W / 2 + dx * k; let fy = Hh / 2 + dy * k; if (!els.hint.hidden && Math.abs(fx - els.hint.offsetLeft) < els.hint.offsetWidth / 2 + 26) fy = Math.min(fy, els.hint.offsetTop - 26); els.far.style.left = fx + 'px'; els.far.style.top = fy + 'px'; q('i', els.far).style.transform = `rotate(${Math.atan2(dy, dx)}rad) translate(calc(var(--u)*2.1),-50%)`; q('.face', els.far).style.backgroundImage = `url(${face[1 - m]})`; } } hid(els.far, fr);
  for (let i = V.pops.length - 1; i >= 0; i--) { const p = V.pops[i]; if (!p.el) { p.el = document.createElement('div'); p.el.className = 'pop'; p.el.textContent = p.txt === '<3' ? '♥' : p.txt; p.w = p.txt.length * innerHeight * 0.0165 + 20; p.el.style.color = `var(--${p.c === 'cream' ? 'paper' : p.c || 'paper'})`; els.pops.append(p.el); } p.t += dt; const [x, y, f] = project(p.x, p.y + p.t * 1.2, p.z), s = p.t < 0.15 ? 0.4 + p.t * 5.3 : p.t < 0.25 ? 1.2 - (p.t - 0.15) * 2 : 1; p.el.style.transform = `translate(${clamp(x, p.w, innerWidth - p.w)}px,${clamp(y, 60, innerHeight - 40)}px) translate(-50%,-50%) scale(${s}) rotate(${(i % 2 ? 1 : -1) * 4}deg)`; p.el.style.opacity = f ? clamp((1.3 - p.t) * 4, 0, 1) : 0; if (p.t > 1.3) { p.el.remove(); V.pops.splice(i, 1); } }
}
initScreen(tap, toast); NET.met = sendLooks;
const room = /[?&]room=([a-z]{4})/i.exec(location.search); if (room) { $('j-c').value = room[1].toUpperCase(); show('join'); $('j-s').textContent = 'Tap Join to hop into the room.'; }
