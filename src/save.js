// What this phone remembers: chapters done, stars to spend, outfits, stickers and best scores.
import { G, NETX, LOCAL } from './core.js';
import { STAGES } from './story.js';
import { GAMES } from './party.js';
import { dayBefore } from './modes.js';

const KEY = 'inktrouble3'; let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
const put = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } };
export const save = { get: (k, v) => d[k] === undefined ? v : d[k], set(k, v) { d[k] = v; put(); }, add(k, n = 1) { d[k] = (d[k] || 0) + n; put(); return d[k]; }, wipe() { d = {}; } };
const mine = () => NETX.role === 'local' ? LOCAL.active : NETX.me;

// ---------- The Blank's story, one lost page in a time (three in every puzzle level) ----------
export const PAGES = [
  'A new sketchbook! First I draw a drop of ink with boots on. I call it Nib.', 'Nib looks lonely. So I draw a rubber with big feet. Smudge! They are friends at once.', 'I drew an ink bottle who hates sharing. Blotto makes me laugh, so he can stay.',
  'Now there is music! I drew a gramophone who thinks he is a genius.', 'He only knows four notes. I did not have the heart to tell him.', 'Nib and Smudge danced right off the edge of the paper. I had to draw more floor.',
  'It is very late. I drew a clock to tell me when to stop. I did not stop.', 'Tick-Tock says I have used up too many tomorrows. What a thing to say.', 'Halfway! Or is it? I never counted how many pages this book has.',
  'Hungry. I drew a kettle. He shouts a lot, but only because nobody ever says thank you.', 'I made a mistake today and rubbed it out. For a moment the white spot looked back at me.', 'The white spot is bigger. I am sure I never drew it.',
  'A jack-in-the-box, to cheer myself up. Nobody told him that a joke needs an ending.', 'I keep starting the ending and rubbing it out again. It is never good enough.', 'The white spot has no name. It only knows what I taught it: rub it out, start again.',
  'It is not wicked. It is every ending I was too scared to draw.', 'If you two are reading this: an ending does not have to be perfect. It only has to be drawn.', 'I am so tired. I will just rest my eyes. Look after the page for me, you two. Good night.'];

// ---------- Ranks ----------
export const RANKS = ['', 'C', 'B', 'A', 'A+'], rankOf = bumps => bumps < 3 ? 4 : bumps < 7 ? 3 : bumps < 14 ? 2 : 1;
const PRIZE = [0, 4, 8, 14, 22];

// ---------- Stickers: k, name, how to get it, picture, and the test ----------
const n = k => save.get(k, 0), world = w => [0, 1, 2].every(j => n('done' + (w * 3 + j))), pages = () => Object.keys(n('pages') || {}).length, aplus = () => STAGES.filter((s, i) => n('rank' + i) >= 4).length, own = p => Object.keys(n('own') || {}).filter(k => k.startsWith(p)).length;
const BN = ['Corked', 'Off the record', 'Time for bed', 'Off the boil', 'Back in the box', 'The end is drawn'], BW = ["Ol' Blotto", 'Maestro Crankworth', 'Old Tick-Tock', 'Baron Von Boil', 'Jolly Jack', 'The Blank'], WN = ['Tidy desk', 'Encore', 'On the hour', 'Clean plates', 'Toys away', 'A full page'], WD = ['inkwell', 'horn', 'cog', 'teapot', 'teddy', 'pencils'];
export const STICKERS = [
  ...BN.map((t, i) => ({ k: 'b' + i, t, h: `Beat ${BW[i]}.`, p: ['boss', i], f: () => n('done' + (i * 3 + 2)) })),
  ...WN.map((t, i) => ({ k: 'w' + i, t, h: `Finish every chapter of world ${i + 1}.`, p: ['deco', WD[i]], f: () => world(i) })),
  { k: 'a1', t: 'Top marks', h: 'Get an A+ in any chapter.', p: ['txt', 'A+'], f: () => aplus() > 0 }, { k: 'a6', t: 'Star pupils', h: 'Get an A+ in six chapters.', p: ['txt', 'A+'], c: 1, f: () => aplus() > 5 }, { k: 'a18', t: 'Perfect picture', h: 'Get an A+ in all eighteen chapters.', p: ['hat', 'crown'], f: () => aplus() > 17 },
  { k: 'p1', t: 'What is this?', h: 'Find a lost page. They hide in the puzzle chapters.', p: ['page', 1], f: () => pages() > 0 }, { k: 'p9', t: 'Half a story', h: 'Find nine lost pages.', p: ['page', 2], f: () => pages() > 8 }, { k: 'p18', t: 'The whole story', h: 'Find all eighteen lost pages.', p: ['page', 3], f: () => pages() > 17 },
  { k: 'end', t: 'Good morning!', h: 'Watch the ending.', p: ['star', 1], f: () => n('ended') }, { k: 'br1', t: 'Tough nuts', h: 'Beat a boss on Brutal.', p: ['foe', 'shield'], f: () => n('brutal') }, { k: 'brs', t: 'Six of the best', h: 'Finish a Boss Rush.', p: ['foe', 'bomb'], f: () => n('bestBoss') },
  { k: 'ru10', t: 'Doodle patrol', h: 'Reach wave 10 in Doodle Rush.', p: ['foe', 'sketch'], f: () => n('rushWave') > 9 }, { k: 'ru30', t: 'Round the world', h: 'Reach wave 30 in Doodle Rush.', p: ['foe', 'crab'], f: () => n('rushWave') > 29 }, { k: 'en1', t: 'Quick march', h: 'Run 1000 steps in the Endless Escape.', p: ['foe', 'mouse'], f: () => n('bestRun') >= 1000 }, { k: 'en3', t: 'Never look back', h: 'Run 3000 steps in the Endless Escape.', p: ['deco', 'rocket'], f: () => n('bestRun') >= 3000 },
  { k: 'da1', t: 'Doodle of the day', h: 'Win a Daily Doodle.', p: ['foe', 'plane'], f: () => n('dailyN') > 0 }, { k: 'da7', t: 'Every single day', h: 'Win the Daily Doodle seven days in a row.', p: ['hat', 'flower'], f: () => n('streakTop') > 6 },
  { k: 'pa1', t: 'Party time', h: 'Play a party game.', p: ['hat', 'party'], f: () => n('partyN') > 0 }, { k: 'pa7', t: 'Life of the party', h: 'Play all seven party games.', p: ['hat', 'jester'], f: () => GAMES.every(g => n('g_' + g.k)) }, { k: 'cup', t: 'Ink Cup', h: 'Win an Ink Cup.', p: ['cup', 1], f: () => n('cups') > 0 },
  { k: 'five', t: 'High five', h: 'Both send a heart while you stand close together.', p: ['heart', 1], f: () => n('fives') > 0 }, { k: 'rev', t: 'Got your back', h: 'Pick your partner up ten times.', p: ['wing', 1], f: () => n('revs') > 9 }, { k: 'duet', t: 'In step', h: 'Hit ten pairs of double pads together.', p: ['foe', 'horn'], f: () => n('duets') > 9 },
  { k: 'stomp', t: 'Boing!', h: 'Bounce on 25 doodles.', p: ['foe', 'toast'], f: () => n('stomps') > 24 }, { k: 'pop', t: 'Spring clean', h: 'Pop 500 doodles.', p: ['foe', 'ghost'], f: () => n('pops') > 499 }, { k: 'sup', t: 'Super team', h: 'Use the team SUPER ten times.', p: ['star', 2], f: () => n('supers') > 9 },
  { k: 'rich', t: 'Star jar', h: 'Collect 500 stars.', p: ['deco', 'jar'], f: () => n('starsAll') > 499 }, { k: 'hats', t: 'Hat stand', h: 'Own six hats.', p: ['hat', 'top'], f: () => own('h_') > 5 }, { k: 'clean', t: 'Not a scratch', h: 'Win an escape without a single bump.', p: ['hat', 'halo'], f: () => n('clean') }];
export const fresh = []; // stickers won since the last results screen
export function award() { const got = n('stk') || {}; for (const s of STICKERS) if (!got[s.k] && s.f()) { got[s.k] = 1; fresh.push(s); save.set('stk', got); save.add('newStk'); } return fresh; }
export const has = k => !!(n('own') || {})[k];
export const give = k => { const o = { ...(n('own') || {}), [k]: 1 }; save.set('own', o); };
export const earn = v => { save.add('bank', v); save.add('starsAll', v); };

// ---------- After a stage: work out what was won. Gives lines for the results screen. ----------
export function settle(s) { // s: 'win', 'lose' or 'end'
  const out = [], m = G.mode, T = G.goal || {}, i = G.stage, line = (t, v) => { if (v > 0) { out.push([t, v]); earn(v); } };
  for (const [k, v] of Object.entries({ revs: T.rev, duets: T.duet, stomps: T.stomp, supers: T.supers, fives: T.five, pops: G.kills })) if (v) save.add(k, v); G.goal = null;
  if (m === 'party' || m === 'cup') {
    const P = G.party; if (P && s === 'win') { const me = mine(), won = P.win === me; save.add('partyN'); save.add('g_' + P.k); if (won) save.add('wins'); line(won ? 'You won' : 'Good game', won ? 8 : 5); if (m === 'cup' && P.cup.n === 4) { const [a, b] = P.cup.wins, top = a === b ? -1 : a > b ? 0 : 1; if (top === me) save.add('cups'); line(top === me ? 'The Ink Cup is yours' : 'Cup finished', top === me ? 25 : 15); } }
  } else if (m === 'rush') { if (s === 'lose') { save.set('rush', Math.max(n('rush'), G.rush.score)); save.set('rushWave', Math.max(n('rushWave'), G.rush.wave)); line('Waves', G.rush.wave * 2); } }
  else if (m === 'endless') { if (s === 'lose') { save.set('bestRun', Math.max(n('bestRun'), Math.floor(G.run.d))); line('Stars found', G.stars); line('Steps', Math.floor(G.run.d / 100)); } }
  else if (m === 'daily') { if (s === 'win' && n('dailyDay') !== G.day) { save.set('streak', n('dailyDay') === dayBefore(G.day) ? n('streak') + 1 : 1); save.set('streakTop', Math.max(n('streakTop'), n('streak'))); save.set('dailyDay', G.day); save.add('dailyN'); line('Daily Doodle', 25); line(n('streak') + ' days in a row', Math.min(25, (n('streak') - 1) * 5)); } else if (s === 'win') line('Again, for fun', 5); }
  else if (s === 'win') {
    const bumps = G.falls[0] + G.falls[1] + G.hits[0] + G.hits[1], r = rankOf(bumps), old = n('rank' + i), first = !n('done' + i); if (G.kind !== 'boss') line('Stars found', G.stars); line('Rank ' + RANKS[r], PRIZE[r]); if (first) line('First time through', 10); if (r > old) save.set('rank' + i, r); const t = n('time' + i); if (!t || G.stageT < t) save.set('time' + i, Math.round(G.stageT * 10) / 10);
    save.set('done' + i, 1); if (G.kind === 'boss' && G.diff === 2) save.add('brutal'); if (G.kind === 'run' && !G.hits[0] && !G.hits[1]) save.add('clean'); if (m === 'story') save.set('chap', Math.min(17, i + 1));
  } else if (s === 'end') { if (m === 'bossrush') { const t = Math.round(G.tot.t * 10) / 10, b = n('bestBoss'); if (!b || t < b) save.set('bestBoss', t); line('Six bosses in a row', 40); } else { save.add('ended'); line(n('ended') > 1 ? 'The end, again' : 'The end', 50); } }
  award(); return out;
}
export const gotPage = (world, k) => { const p = { ...(n('pages') || {}) }, id = world * 3 + k; if (p[id]) return; p[id] = 1; save.set('pages', p); earn(5); award(); };
export const pageGot = id => !!(n('pages') || {})[id];
// Coming back from the nine-chapter game: give the stars and stickers for what was already done, once,
// and open the menu on the first new world.
if (!d.six) { const k = STAGES.filter((s, i) => n('done' + i)).length; save.set('six', 1); if (k && d.bank === undefined) { earn(k * 15); award(); fresh.length = 0; if (n('done8') && n('chap') === 8) save.set('chap', 9); } }
