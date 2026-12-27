// Doodle Rush: a tour of all six worlds. Four waves, then the boss, then on to the next world.
// Between waves each friend picks one of three cards that change the rules a little.
import { G, H, R, VIEW, ev, hyp, sfx, fx, perk, maxHp, onPad, onHurt, DIFF } from './core.js';
import { spawnFoe, onKill } from './foes.js';
import { startBoss, rand } from './boss.js';

export const CARDS = {
  heart: ['Extra heart', 'One more heart, and a full heal', 3], rapid: ['Quick hands', 'You shoot faster', 2], super: ['Super ink', 'SUPER fills up sooner', 2], reach: ['Big moves', 'Nib: bigger splots. Smudge: longer dashes', 1],
  thorn: ['Prickly', 'Whatever hits you gets hit right back', 2], bond: ['Best friends', 'Pick each other up from further away, with more hearts', 1], tough: ['Thick skin', 'Safe for longer after a bump', 2], swift: ['Quick feet', 'You run faster', 2],
  wind: ['Second wind', 'Get back up by yourself, once', 2], burst: ['Splash!', 'Your splot or dash pops doodles around you', 2], drip: ['Heart drip', 'Popped doodles sometimes drop a heart', 2], lucky: ['Lucky stars', 'Double points for what you pop', 1]
};
const COST = { sketch: 1, crab: 1, plane: 1.5, clip: 2.5, bomb: 2, horn: 2.5, shield: 4, toast: 1.2, pepper: 2, mouse: 1.2, soldier: 1.8, ghost: 2.4, twin: 2.6 };
const HOME = [['bomb', 'clip'], ['horn', 'plane'], ['clip', 'shield'], ['toast', 'pepper'], ['mouse', 'soldier'], ['ghost', 'twin']]; // who lives where
export const PER = 5; // the boss comes every fifth wave

// o: what is carried over from the world before
export function startRush(o) {
  const c = o || {}; G.rush = { wave: c.wave || 0, score: c.score || 0, wait: 2.6, q: [], t: 0, cards: null, hearts: [], bossUp: !!c.boss, lap: Math.floor((c.wave || 0) / (PER * 6)) };
  if (c.hp) G.p.forEach((p, i) => { p.hp = Math.min(maxHp(i), Math.max(1, c.hp[i])); }); if (c.boss) startBoss(G.world, 0.42 + 0.2 * G.rush.lap);
}
export function hostRush(dt) {
  const r = G.rush; hearts(dt); if (G.boss) return;
  if (r.lap && !r.told) { r.told = 1; ev('banner', 'ROUND ' + (r.lap + 1) + '! EVERYTHING HITS TWICE AS HARD!', 3); }
  if (r.cards) { r.cards.t += dt; if (r.cards.pick.every(k => k >= 0) || r.cards.t > 20) { for (const i of [0, 1]) if (r.cards.pick[i] < 0) R.card(i, 0); ev('cardz'); r.wait = 1.6; } return; }
  if (r.wait > 0) {
    r.wait -= dt; if (r.wait > 0) return; r.wave++; ev('banner', 'WAVE ' + r.wave); sfx('tele');
    let m = 3 + r.wave * 1.55 * (2 - DIFF[G.diff].rate); const pool = ['sketch', 'crab', ...HOME[G.world]]; if (r.wave > 1) pool.push('plane'); if (r.wave > 7) pool.push(...HOME[(G.world + 1) % 6]); if (r.wave > 13) pool.push('shield', 'bomb');
    r.q = []; let guard = 60; while (m > 0.9 && guard--) { const k = pool[Math.floor(Math.random() * pool.length)]; if (COST[k] > m + 0.5) continue; m -= COST[k]; r.q.push(k); } r.t = 0; return;
  }
  r.t -= dt; if (r.q.length && r.t <= 0 && G.foes.length < Math.min(16, 6 + r.wave * 0.4)) { r.t = 0.5; const f = spawnFoe(r.q.pop(), rand(-11, 11), 0, rand(-12, 6), { x0: -13, x1: 13, z0: -13.5, z1: 8.5 }, 'r'), k = 1 + 0.06 * Math.max(0, r.wave - 5); for (const o of G.foes) if (o === f || o.id === f.mate) { o.hp *= k; o.sh *= k; o.hot = Math.min(1.45, 1 + 0.012 * r.wave); } }
  if (!r.q.length && !G.foes.length) {
    r.score += 25 * r.wave; sfx('solve'); ev('banner', 'WAVE CLEARED! +' + 25 * r.wave); for (const p of G.p) if (p.down) ev('rev', p.id, 2, 0); else if (r.wave % 2 === 0) ev('heal', p.id, Math.min(maxHp(p.id), p.hp + 1));
    if (r.wave % PER === PER - 1) { r.wait = 1e9; ev('banner', 'BOSS WAVE!', 2.4); move(G.world, 1); } else if (r.wave % PER === 1 || r.wave % PER === 3) deal(); else r.wait = 2.6;
  }
}
const carry = boss => ({ wave: G.rush.wave, score: G.rush.score, hp: G.p.map(p => p.down ? 1 : p.hp), boss });
function move(w, boss) { const r = G.rush; r.go = 1.5; r.to = [w, boss]; }
// Called every step while the pair wait to be moved on (also after the boss is beaten)
export function rushTravel(dt) { const r = G.rush; if (!r || !r.to) return; r.go -= dt; if (r.go > 0) return; const [w, boss] = r.to; r.to = null; ev('stage', { ...G.last[1], ep: G.epoch + 1, w, seed: 1 + Math.floor(Math.random() * 1e6), perk: G.perk, sup: G.sup, carry: carry(boss) }); }
export function rushBoss() { const r = G.rush; r.wave++; r.score += 500; for (const p of G.p) if (p.down) ev('rev', p.id, 3, 0); r.beat = (r.beat || 0) + 1; ev('rwin', G.world); r.to = [(G.world + 1) % 6, 0]; r.go = 0; G.p.forEach(p => { p.hp = Math.min(maxHp(p.id), p.hp + 2); }); }
H.rwin = w => { G.beaten = w; VIEW.pop('+500', 0, 5, -8, 'gold'); };

// ---------- Cards ----------
function deal() {
  const list = [0, 1].map(i => { const all = Object.keys(CARDS).filter(k => perk(i, k) < CARDS[k][2]), out = []; while (out.length < 3 && all.length) out.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]); return out; }); ev('cards', list);
}
H.cards = list => { if (G.rush) { G.rush.cards = { list, pick: [-1, -1], t: 0 }; G.bul = []; VIEW.sfx('turn'); VIEW.cards(); } };
R.card = (who, i) => { const c = G.rush && G.rush.cards; if (!c || c.pick[who] >= 0 || !c.list[who][i]) return; ev('card', who, i, c.list[who][i]); };
H.card = (who, i, k) => { const c = G.rush && G.rush.cards; if (!c) return; c.pick[who] = i; G.perk = G.perk.map((q, j) => j === who ? { ...q, [k]: (q[k] || 0) + 1 } : q); const p = G.p[who]; if (k === 'heart') p.hp = maxHp(who); if (k === 'wind') p.winds = 0; VIEW.sfx('solve'); VIEW.pop(CARDS[k][0].toUpperCase() + '!', p.x, p.y + 2.4, p.z, 'gold'); VIEW.fx('star', p.x, p.y + 1, p.z); VIEW.cards(); };
H.cardz = () => { if (G.rush) G.rush.cards = null; VIEW.cards(); };
export function botCards(p, dt) { const c = G.rush && G.rush.cards; if (c && c.pick[p.id] < 0 && c.t > 1.4 + p.id * 0.3) R.card(p.id, Math.floor(Math.random() * c.list[p.id].length)); }

// ---------- What the cards do ----------
function burst(who, x, z, n, r) { fx('ring', x, 0.4, z, r); for (const f of [...G.foes]) if (f.st !== 'in' && hyp(f.x - x, f.z - z) < r) { if (f.sh > 0) f.sh = Math.max(0.1, f.sh - n); else { f.hp -= n; f.fl = 0.1; if (f.hp <= 0) { f.hp = 0.5; for (const w of [who, 1 - who]) if (G.foes.includes(f)) R.df(w, f.id, 1, 1); } } } }
onPad.fn = (who, x, z) => { if (perk(who, 'burst')) burst(who, x, z, 2 + perk(who, 'burst'), 3.4); };
R.dashd = (who, x, z) => { if (perk(who, 'burst')) burst(who, x, z, 2 + perk(who, 'burst'), 3); };
onHurt.fn = who => { const n = perk(who, 'thorn'), p = G.p[who]; if (n && !p.down) burst(who, p.x, p.z, 3 * n, 3.4); };
onKill.fn = (f, who) => { const n = Math.max(perk(0, 'drip'), perk(1, 'drip')); if (n && G.rush && Math.random() < 0.07 * n && G.rush.hearts.length < 3) ev('hdrop', G.nid++, Math.round(f.x * 10) / 10, Math.round(f.z * 10) / 10); };
H.hdrop = (id, x, z) => { if (G.rush) G.rush.hearts.push({ id, x, z, t: 0 }); };
H.hgot = (id, who) => { const r = G.rush; if (!r) return; r.hearts = r.hearts.filter(h => h.id !== id); if (who >= 0) VIEW.sfx('revive'); };
function hearts(dt) { const r = G.rush; for (const h of [...r.hearts]) { h.t += dt; const p = G.p.find(q => !q.down && q.hp < maxHp(q.id) && hyp(q.x - h.x, q.z - h.z) < 1.1 && q.y < 2); if (p) { ev('heal', p.id, p.hp + 1); ev('hgot', h.id, p.id); } else if (h.t > 12) ev('hgot', h.id, -1); } }
export const snapRush = () => [G.rush.wave, G.rush.score];
export function applyRush(a) { G.rush.wave = a[0]; G.rush.score = a[1]; for (const h of G.rush.hearts) h.t += 0.04; if (G.rush.cards) G.rush.cards.t += 0.04; }
export const saveRush = () => { const r = G.rush; return [r.wave, r.score, r.cards, r.hearts]; };
export function resumeRush([w, s, c, h]) { Object.assign(G.rush, { wave: w, score: s, hearts: h }); if (c) { H.cards(c.list); G.rush.cards.pick = c.pick; VIEW.cards(); } }
