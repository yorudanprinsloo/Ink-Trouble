// Which stage a mode starts with, the daily challenge and its twists. No graphics in here.
import { G, rng } from './core.js';
import { STAGES, WORLDS } from './story.js';
import { cupList } from './party.js';

export const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const dayBefore = s => { const [y, m, d] = s.split('-').map(Number); return today(new Date(y, m - 1, d - 1)); };
// A twist changes one rule for the day
export const TWISTS = {
  moon: ['MOON JUMP', 'Everything floats. Jumps go twice as high.', ['adv', 'run']], fast: ['DOUBLE QUICK', 'The whole chapter runs a lot faster.', ['run', 'fly']], film: ['SILENT FILM', 'All in black and white, like the very first cartoons.', ['adv', 'run', 'boss', 'fly']],
  glass: ['GLASS HEARTS', 'Two hearts each. Look after each other!', ['boss', 'adv']], swarm: ['DOODLE SWARM', 'Every doodle has brought a friend.', ['adv']], dark: ['LANTERN LIGHT', 'You only see what is close to you two.', ['adv', 'run', 'boss']], big: ['BIG HEADS', 'It was a very big lunch.', ['adv', 'boss', 'run']]
};
export function daily(day) {
  let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) | 0; const r = rng(h); r(); const i = Math.floor(r() * STAGES.length), k = STAGES[i].k, all = Object.keys(TWISTS).filter(t => TWISTS[t][2].includes(k)), a = all.splice(Math.floor(r() * all.length), 1)[0], b = r() < 0.4 && all.length ? all[Math.floor(r() * all.length)] : null;
  return { day, i, k, w: STAGES[i].w, name: STAGES[i].name, world: WORLDS[STAGES[i].w], twists: b ? [a, b] : [a], seed: (h >>> 0) % 1e6 + 1 };
}
// The charm each friend wears changes a small rule for them. Challenges and party games play without.
const charms = () => G.look.map(l => l && l.charm ? { [l.charm]: 1 } : {});
const rand6 = () => Math.floor(Math.random() * 6);
// What the host tells both phones when a stage starts
export function stageInfo(i) {
  const m = G.mode, st = STAGES[i] || STAGES[0], o = { ep: G.epoch + 1, mode: m, i, kind: st.k, seed: 1 + Math.floor(Math.random() * 1e6), diff: G.diff, w: st.w, perk: charms(), mut: {} };
  if (m === 'rush') Object.assign(o, { kind: 'rush', w: rand6() });
  else if (m === 'endless') Object.assign(o, { kind: 'run', w: rand6(), endless: 1 });
  else if (m === 'daily') { const d = daily(G.day || today()); Object.assign(o, { i: d.i, kind: d.k, w: d.w, seed: d.seed, day: d.day, diff: 1, perk: [{}, {}], mut: Object.fromEntries(d.twists.map(t => [t, 1])) }); }
  else if (m === 'party') Object.assign(o, { kind: 'party', perk: [{}, {}], i: 0, g: i });
  else if (m === 'cup') { const c = G.cup && G.cup.n < 5 ? G.cup : { n: 0, wins: [0, 0], list: cupList(o.seed) }; Object.assign(o, { kind: 'party', perk: [{}, {}], i: 0, g: c.list[c.n], cup: c }); }
  return o;
}
