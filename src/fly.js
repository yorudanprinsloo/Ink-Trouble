// The flying chapter: two toy planes, wing to wing, through the rafters of the attic.
// Works like an escape (shared hearts, each phone flies its own plane), but you can go anywhere
// on the screen. x and y are where a plane is; everything else comes closer on z.
import { G, H, R, VIEW, NETX, ev, req, ctl, clamp, hyp, sfx, pop, perk, DIFF, NIB, SMUDGE } from './core.js';

export const FX = 8.4, FY0 = 1, FY1 = 8.6, ROLL = 0.5, HOLE = 2.2, BIGZ = -17;
const MIDY = 4.6;
// ---------- The course ----------
// star, ring (anyone), twin (one ring each, both at once: a heart), pillar, beam, ball (a gold or pink balloon
// that only its own friend can pop), toy (catch it in the net between you), plane, win (a wall with one hole for
// each friend), mill (turning arms), say (a hint), jack (he shows up in person)
export function course() {
  const ob = []; let z = 44; const go = n => { z += n; }, put = (t, x = 0, y = MIDY, o = {}) => { ob.push({ i: ob.length, t, x, y, z, ...o }); };
  const line = (n, f, gap = 4.5) => { for (let i = 0; i < n; i++) { const [x, y] = f(i, i / (n - 1)); put('star', x, y); go(gap); } }, say = s => put('say', 0, 0, { s });
  const balls = (rows, y0 = MIDY) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') put('ball', (i - (r.length - 1) / 2) * 2.5, y0 + ((rows.length - 1) / 2 - j) * 2.4, { c: +(c === 'p') }); }));
  const win = (gx, gy, px, py) => put('win', 0, 0, { to: [[gx, gy], [px, py]] }), twin = (x, y, x2 = -x, y2 = y) => { put('twin', x, y, { c: 0 }); put('twin', x2, y2, { c: 1 }); };
  // finding your wings
  say('Slide your thumb to fly. Follow the stars!'); line(7, i => [Math.sin(i * 0.8) * 4, 4.6]); go(8); line(6, (i, k) => [-3 + k * 6, 2 + k * 5]); go(12); put('ring', -3.6, 5); put('ring', 3.6, 5); go(16); put('ring', -4.5, 3); put('ring', 4.5, 6.5); go(16); put('ring', -2.4, 6.6); put('ring', 2.4, 2.8); go(20);
  // towers of blocks
  put('pillar', 0); go(5); line(3, i => [i % 2 ? 4 : -4, 4.6]); put('pillar', -5.4); put('pillar', 5.4); go(18); put('pillar', -2.7); put('pillar', 2.7); go(18); put('pillar', 0); put('pillar', -7.2); put('pillar', 7.2); go(22);
  // balloons
  say('Gold balloons are for Nib, pink ones are for Smudge. Line up to pop them!'); go(14); balls(['g...p']); go(16); balls(['.g.p.', 'g...p']); go(18); balls(['p...g'], 5.6); go(14); line(4, i => [-4.5 + i * 3, 3]); go(8); balls(['gpgpgpg', 'pgpgpgp', 'gpgpgpg']); go(30);
  say('One gold ring, one pink ring. Fly through them together for a heart!'); go(12); twin(-3.6, 5); go(20); twin(-4.6, 6.6, 2.6, 3); go(22);
  // beams
  put('beam', 0, 2.2); line(3, () => [0, 6.6]); go(6); put('beam', 0, 7); line(3, () => [0, 3]); go(6); put('beam', -4.6, MIDY, { w: 9 }); put('pillar', 6); go(22);
  // the net
  say('Teddy overboard! Catch it in the net between you.'); go(20); put('toy', 0, 5.6); go(26); put('toy', -2.4, 4); go(24); put('toy', 2.6, 6.4); go(22);
  put('plane', -4, 4); put('plane', 4, 5.4); go(14); put('plane', 0, 6.6); put('plane', -5, 2.6); put('plane', 5, 2.6); go(20);
  // a window each
  say('The gold window is for Nib, the pink one is for Smudge.'); go(26); win(-4, 5, 4, 5); go(24); win(-4.4, 2.8, 4.4, 6.4); go(30); win(3.8, 5.6, -3.8, 4); go(26);
  put('jack', 0, 0, { hp: 11 }); go(26);
  // second half: quicker, and all mixed up
  line(8, i => [Math.cos(i * 0.8) * 4.4, 4.7 + Math.sin(i * 0.8) * 2.7]); go(12); say('Mind the mobile! Slip between its arms.'); go(16); put('mill', 0, MIDY, { w: 0.05 }); go(26); put('mill', 0, MIDY, { w: -0.07 }); go(12); line(4, i => [i % 2 ? 3 : -3, 4.6]); go(14);
  put('pillar', -3.4); put('pillar', 3.4); balls(['g', 'p', 'g']); go(20); put('toy', 0, 4); go(22); put('toy', 3, 6); put('pillar', -7); go(22); twin(-5.4, 3); go(20); win(-5, 6.4, 0.6, 3); go(26); win(5, 3, -0.6, 6.2); go(26);
  put('beam', 0, 1.8); put('beam', 0, 7.4); put('plane', -3, 4.6); put('plane', 3, 4.6); go(18); balls(['p.g.p.g', '.p.g.p.', 'g.p.g.p']); go(22); put('toy', -3, 6.4); go(20); put('toy', 0, 3); go(22);
  put('mill', -4.6, MIDY, { w: 0.08 }); put('mill', 4.6, MIDY, { w: -0.08 }); go(26); put('plane', 0, 3); put('plane', -5, 6); put('plane', 5, 6); go(12); twin(3.6, 5.8, -3.6, 3.4); go(22); win(-1.4, 6.6, 1.4, 2.6); go(24); balls(['gpgpgpg', 'gpgpgpg', 'gpgpgpg']); go(28); put('toy', 0, 5); go(26);
  put('jack', 0, 0, { hp: 16, last: 1 }); go(24);
  say('Home we go!'); for (let k = 0; k < 4; k++) line(7, i => [Math.sin((i + k * 7) * 0.55) * 5 * (k % 2 ? -1 : 1), 4.7 + Math.cos((i + k * 7) * 0.4) * 2.4], 3); go(10); twin(-3, 5); go(30);
  return { ob, end: z };
}
export function loadFly() {
  G.L = null; const c = course(), n = DIFF[G.diff].run;
  G.fly = { ob: c.ob, end: c.end, go: 0, d: 0, sp: 14, t: 0, i0: 0, lives: n, max: n, close: 0, toys: 0, toyN: c.ob.filter(o => o.t === 'toy').length, boss: null, bul: [], shots: [] };
  G.p.forEach((p, i) => { Object.assign(p, { rx: i ? 3 : -3, ry: MIDY, fvx: 0, fvy: 0, cd: 0, dashT: 0, x: i ? 3 : -3, y: MIDY, z: 0, rd: 1, wantR: 0 }); });
}
const live = o => o.t === 'ball' || o.t === 'plane';
// Where a thing is when the pair have flown g far. Worked out from distance, so both phones agree.
export function posOf(o, g) {
  const a = Math.max(0, o.z - g);
  if (o.t === 'plane') return [clamp(o.x + Math.sin(a * 0.11 + o.i) * 2.4, -FX, FX), clamp(o.y + Math.cos(a * 0.09 + o.i) * 1.5, FY0, FY1)];
  if (o.t === 'toy') return [o.x + Math.sin(a * 0.09 + o.i) * 1.1, o.y + a * 0.05]; if (o.t === 'ball') return [o.x, o.y + Math.sin(g * 0.09 + o.i) * 0.22]; return [o.x, o.y];
}
export const millAt = (o, g) => o.i + g * o.w;
// Would a plane at x,y run into it? m makes it a bit bigger, for looking ahead.
export function blocks(o, x, y, id, g, m = 0) {
  if (o.t === 'pillar') return Math.abs(x - o.x) < 1.85 + m; if (o.t === 'beam') return Math.abs(y - o.y) < 1.15 + m && Math.abs(x - o.x) < (o.w || 40) / 2 + 0.5 + m;
  if (live(o)) { if (o.done) return false; const [a, b] = posOf(o, g); return hyp(x - a, y - b) < 1.4 + m; }
  if (o.t === 'win') { const [a, b] = o.to[id]; return hyp(x - a, y - b) > HOLE - 0.45 - m; }
  if (o.t === 'mill') { const dx = x - o.x, dy = y - o.y, r = millAt(o, g); for (let k = 0; k < 4; k++) { const c = Math.cos(r + k * Math.PI / 2), s = Math.sin(r + k * Math.PI / 2), al = dx * c + dy * s; if (al > 0 && al < 5.2 && Math.abs(dy * c - dx * s) < 0.85 + m) return true; } return hyp(dx, dy) < 1.2 + m; }
  return false;
}
export const jackAt = b => { const k = clamp(b.t / 1.6, 0, 1), e = 1 - (1 - k) * (1 - k); return [Math.sin(b.t * 0.8) * 4.4 * e, 4.4 + Math.sin(b.t * 1.27) * 1.7 * e, b.out ? BIGZ - b.out * 26 : BIGZ - (1 - e) * 30]; };
export const PATCH = [-1.7, 1.7]; // gold patch on his left, pink on his right

// ---------- Every step ----------
export function stepFly(dt, inputs) {
  const F = G.fly, b = F.boss, host = NETX.role !== 'client', D = DIFF[G.diff]; F.t += dt; F.close = Math.max(0, F.close - dt * 0.5); F.sp = (14 + 5 * clamp(F.go / F.end, 0, 1)) * D.runSp * (G.mut.fast ? 1.2 : 1); F.d += F.sp * dt;
  const pg = F.go; if (!b) { F.go += F.sp * dt; if (F.nd !== undefined) { F.nd += F.sp * dt; F.go += clamp(F.nd - F.go, -3 * dt, 3 * dt); if (Math.abs(F.nd - F.go) > 4) F.go = F.nd; } }
  for (const p of G.p) {
    p.anim += dt; p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt); p.dashT = Math.max(0, p.dashT - dt); p.emoT = Math.max(0, p.emoT - dt); p.shootT = Math.max(0, p.shootT - dt);
    if (ctl(p.id)) pilot(p, inputs[p.id] || {}, dt, pg); else if (p.tx !== undefined) { const k = Math.min(1, dt * 14), x = p.rx, y = p.ry; p.rx += (p.tx - p.rx) * k; p.ry += (p.ty - p.ry) * k; p.fvx += ((p.rx - x) / dt - p.fvx) * 0.3; p.fvy += ((p.ry - y) / dt - p.fvy) * 0.3; if (p.shootT > 0) gun(p, dt, true); }
    p.x = p.rx; p.y = p.ry; p.z = 0; p.vx = p.vy = p.vz = 0; p.onG = true; p.face = Math.PI;
  }
  while (F.i0 < F.ob.length && F.ob[F.i0].z < F.go - 14) F.i0++;
  for (let i = F.shots.length - 1; i >= 0; i--) { const s = F.shots[i]; s.t += dt * 3.4; if (s.t >= 1) { F.shots.splice(i, 1); VIEW.fx(s.id ? 'crumb' : 'ink1', s.x1, s.y1, s.z1); VIEW.sfx('hit'); if (!s.cos) req(s.id, s.b ? 'fpatch' : 'fhit', s.b ? 0 : s.o); } }
  for (let i = F.bul.length - 1; i >= 0; i--) { const q = F.bul[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z > 5) F.bul.splice(i, 1); }
  if (b) { b.t += dt; if (b.out) b.out += dt; if (b.big !== null) b.big = Math.min(3, b.big + dt * 7.4); }
  if (host && G.st === 'play') { hostFly(dt, pg); if (F.go >= F.end) ev('clear'); }
}
function pilot(p, inp, dt, pg) {
  const F = G.fly, sp = 11 * (1 + 0.08 * perk(p.id, 'swift')), ax = (inp.x || 0) * sp, ay = -(inp.z || 0) * sp * 0.85, k = Math.min(1, dt * 9); let boost = 1;
  if ((inp.jp || inp.sk) && p.cd <= 0) { p.cd = 1.05; p.dashT = ROLL; p.rd = Math.abs(p.fvx) > 1 ? Math.sign(p.fvx) : p.id ? 1 : -1; VIEW.sfx('dash'); req(p.id, 'froll'); }
  if (p.dashT > 0) boost = 1.45; p.fvx += (ax * boost - p.fvx) * k; p.fvy += (ay * boost - p.fvy) * k; p.rx = clamp(p.rx + p.fvx * dt, -FX, FX); p.ry = clamp(p.ry + p.fvy * dt, FY0, FY1);
  if (G.st !== 'play') return; gun(p, dt, false);
  for (let i = F.i0; i < F.ob.length; i++) { // what did I just fly into?
    const o = F.ob[i], a0 = o.z - pg, a = o.z - F.go; if (a > 6) break; if (!(a0 > 0 && a <= 0) || o.done && live(o)) continue;
    if (o.t === 'star') { if (hyp(p.rx - o.x, p.ry - o.y) < 1.5 + perk(p.id, 'magnet')) { (o.got = o.got || {})[p.id] = 1; VIEW.sfx('coin'); VIEW.fx('star', o.x, o.y, 0); req(p.id, 'fstar', i); } }
    else if (o.t === 'ring' || o.t === 'twin') { if ((o.t === 'ring' || o.c === p.id) && hyp(p.rx - o.x, p.ry - o.y) < 1.9) { (o.got = o.got || {})[p.id] = 1; VIEW.sfx('cp'); VIEW.fx('star', o.x, o.y, 0); req(p.id, 'fring', i); } }
    else if (blocks(o, p.rx, p.ry, p.id, F.go)) { if (live(o) && p.dashT > 0) req(p.id, 'fhit', i, 9); else crash(p, o.t); } else if (o.t === 'win') VIEW.sfx('click');
  }
  for (const q of F.bul) if (Math.abs(q.z) < 0.8 && hyp(q.x - p.rx, q.y - p.ry) < q.r + 0.6 && p.dashT <= 0) crash(p, q.k);
}
const aimed = (p, x, y) => Math.abs(p.rx - x) < 1.7 && Math.abs(p.ry - y) < 1.8;
function gun(p, dt, cos) { // shoots by itself at whatever is straight ahead
  const F = G.fly, b = F.boss; p.fireT -= dt; if (p.fireT > 0) return; let s = null;
  if (b) { if (!b.out && b.big === null && b.t > 1.4 && b.hp[p.id] > 0) { const [x, y, z] = jackAt(b); if (aimed(p, x + PATCH[p.id], y - 0.6)) s = { b: 1, x1: x + PATCH[p.id], y1: y - 0.6, z1: z + 1.4 }; } }
  else for (let i = F.i0; i < F.ob.length; i++) { const o = F.ob[i], a = o.z - F.go; if (a > 52) break; if (a < 3 || o.done || !live(o) || o.t === 'ball' && o.c !== p.id || F.shots.some(q => q.o === i && q.id === p.id)) continue; const [x, y] = posOf(o, F.go + a * 0.3); if (aimed(p, x, y)) { s = { o: i, x1: x, y1: y, z1: -a * 0.7 }; break; } }
  if (!s) return; p.fireT = p.id === NIB ? 0.17 : 0.2; p.shootT = 0.2; F.shots.push({ ...s, id: p.id, cos, x0: p.rx, y0: p.ry, t: 0 }); VIEW.sfx('shoot', p.id);
}
const WHY = { ball: ['PINK ONES ARE FOR SMUDGE!', 'GOLD ONES ARE FOR NIB!'], win: ['GOLD WINDOW FOR NIB!', 'PINK WINDOW FOR SMUDGE!'], mill: ['FLY BETWEEN THE ARMS!', 'FLY BETWEEN THE ARMS!'] };
function crash(p, why) { if (p.inv > 0 || G.st !== 'play') return; p.inv = 1.7 + 0.9 * perk(p.id, 'tough'); if (WHY[why] && (why !== 'ball' || Math.random() < 0.6)) VIEW.pop(WHY[why][p.id], p.x, p.y + 1.8, -2, 'cream'); req(p.id, 'fcrash'); }
R.fcrash = who => { const F = G.fly; if (G.st !== 'play' || !F || F.lastC && F.t - F.lastC < 0.5) return; F.lastC = F.t; G.hits[who]++; ev('fouch', who, lostHeart(F.lives - 1)); if (F.lives <= 0) ev('lose'); };
H.fouch = (who, l) => { const F = G.fly, p = G.p[who]; if (!F) return; F.lives = l; F.close = 1; VIEW.sfx('hurt'); VIEW.shake(0.6); VIEW.buzz(who, 90); VIEW.pop('POW!', p.x, p.y + 1, 0, 'red'); VIEW.fx('hit', p.x, p.y, 0); };
R.fstar = (who, i) => { const o = G.fly && G.fly.ob[i]; if (o && !o.sc) { o.sc = 1; G.stars++; } };
R.fhit = (who, i, n = 1) => { const o = G.fly && G.fly.ob[i]; if (!o || o.done) return; o.hp = (o.hp === undefined ? o.t === 'plane' ? 2 : 1 : o.hp) - n; if (o.hp <= 0) ev('fpop', i); };
H.fpop = i => { const F = G.fly, o = F && F.ob[i]; if (!o || o.done) return; o.done = 1; const [x, y] = posOf(o, F.go), z = -(o.z - F.go); VIEW.sfx('poof'); VIEW.fx(o.t === 'plane' ? 'scrib' : o.c ? 'rub' : 'star', x, y, z); };
const gain = (i, n, txt) => { const F = G.fly; if (F.lives >= F.max) { G.stars += n; ev('fbonus', i, F.lives, txt + ' +' + n + ' STARS'); } else ev('fbonus', i, F.lives + 1, txt + ' +1 HEART'); };
R.fring = (who, i) => {
  const F = G.fly, o = F && F.ob[i]; if (!o) return; o.by = o.by || {}; if (o.by[who]) return; o.by[who] = 1; G.stars++; if (o.t !== 'twin') return;
  const m = F.ob.find(q => q.t === 'twin' && q !== o && q.z === o.z && q.by && q.by[1 - who]); if (m && !o.paid) { o.paid = m.paid = 1; gain(i, 3, 'TOGETHER!'); }
};
H.fbonus = (i, l, txt) => { const F = G.fly; if (!F) return; F.lives = l; VIEW.sfx('duet'); VIEW.pop(txt, 0, 6.6, -5, 'gold'); for (const p of G.p) VIEW.fx('star', p.x, p.y, 0); };

// ---------- Host: hints, the net and Jolly Jack ----------
export const netOn = o => { const [a, b] = G.p, [x, y] = posOf(o, o.z), dx = b.rx - a.rx, dy = b.ry - a.ry, l2 = dx * dx + dy * dy || 1, u = ((x - a.rx) * dx + (y - a.ry) * dy) / l2; return u > 0.1 && u < 0.9 && hyp(a.rx + dx * u - x, a.ry + dy * u - y) < 1.7 && l2 > 5; };
const shootJ = (k, x, y, tx, ty, o = {}) => ev('fbul', { k, x: r2(x), y: r2(y), z: BIGZ + 2, vx: r2((tx - x) / 1.25), vy: r2((ty - y) / 1.25), vz: -(BIGZ + 2) / 1.25, r: k === 'marb' ? 0.75 : 0.5, ...o }), r2 = v => Math.round(v * 100) / 100;
H.fbul = q => { if (G.fly) { G.fly.bul.push({ ...q, t: 0 }); VIEW.sfx(q.k === 'marb' ? 'splat' : 'dash'); } };
function hostFly(dt, pg) {
  const F = G.fly, b = F.boss;
  if (!b) for (let i = F.i0; i < F.ob.length; i++) {
    const o = F.ob[i], a = o.z - F.go; if (a > 60) break; if (o.saw || !(a <= (o.t === 'say' ? 4 : 0))) continue; o.saw = 1;
    if (o.t === 'say') ev('fsay', o.s); else if (o.t === 'toy') { if (netOn(o)) { F.toys++; ev('fnet', i, F.toys); if (F.toys % 3 === 0) gain(i, 4, 'RESCUE!'); else G.stars += 2; } } else if (o.t === 'jack') { ev('fjack', o.hp, o.last ? 1 : 0); return; }
  }
  if (!b || b.out) { if (b && b.out > 1.6) ev('fbye'); return; }
  if (b.t < 1.5) return; const D = DIFF[G.diff], [x, y] = jackAt(b);
  if (b.big !== null) {
    if (b.big > 1) { if (b.big < 2.4 && G.p.some(p => p.dashT <= 0) && !b.miss) { b.miss = 1; const p = G.p.find(q => q.dashT <= 0); if (p.inv <= 0) R.fcrash(p.id); if (G.st === 'play') ev('fbig', 0, b.last ? 6 : 4); } }
    else if (b.big > -7 && G.p.every(p => F.t - (p.rollT ?? -9) < 0.8)) ev('fback'); return;
  }
  if (b.hp[0] <= 0 && b.hp[1] <= 0) { ev('fbig', 1, 0); return; }
  b.cool = (b.cool ?? 0.6) - dt; if (b.cool > 0) return; b.n = (b.n || 0) + 1; b.cool = (b.last ? 1.15 : 1.5) * D.rate; const p = G.p[b.n % 2], q = G.p[(b.n + 1) % 2];
  if (b.n % 3 === 0) { for (const s of [-1, 0, 1]) shootJ('card', x, y, p.rx + s * 3, p.ry, { c: s + 1 }); } else { shootJ('marb', x, y + 1.5, p.rx, p.ry, { c: b.n % 4 }); if (b.last) shootJ('card', x, y, q.rx, q.ry, { c: b.n % 3 }); }
}
H.fsay = s => { if (G.fly) G.fly.hint = [s, G.fly.t + 4]; };
H.fnet = (i, n) => { const F = G.fly, o = F && F.ob[i]; if (!o) return; o.done = 1; F.toys = n; const [x, y] = posOf(o, F.go); VIEW.sfx('duet'); VIEW.pop('CAUGHT!', x, y + 1.6, 0, 'gold'); VIEW.fx('star', x, y, 0); };
H.fjack = (hp, last) => { const F = G.fly; if (!F) return; F.boss = { t: 0, hp: [hp, hp], max: hp, last, out: 0, big: null }; F.bul = []; VIEW.sfx('spawn'); H.banner('JOLLY JACK!', 1.8); H.fsay('Line up with the patch in your own colour!'); };
R.fpatch = who => { const b = G.fly && G.fly.boss; if (!b || b.out || b.big !== null || b.hp[who] <= 0) return; ev('fp', who, b.hp[who] - 1); };
H.fp = (who, n) => { const b = G.fly && G.fly.boss; if (!b) return; b.hp[who] = n; b.hit = 0.08; if (n <= 0) { const [x, y, z] = jackAt(b); VIEW.sfx('plate'); VIEW.fx(who ? 'rub' : 'ink', x + PATCH[who], y - 0.6, z + 1.6); VIEW.pop('PATCH OFF!', x, y + 2.4, z, 'gold'); } };
H.fbig = (on, hp) => { const b = G.fly && G.fly.boss; if (!b) return; b.miss = 0; if (on) { b.big = BIGZ; G.p.forEach(p => { p.cd = 0; }); H.banner('GIANT MARBLE!', 2.2); H.fsay('Roll together when it is close!'); VIEW.sfx('tele'); } else { b.big = null; b.hp = [hp, hp]; VIEW.pop('TOO SLOW! AGAIN!', 0, 6, -5, 'red'); } };
R.froll = who => { ev('fspin', who); };
H.fspin = who => { const p = G.p[who]; if (G.fly) p.rollT = G.fly.t; if (!ctl(who)) { p.dashT = ROLL; p.rd = Math.abs(p.fvx) > 1 ? Math.sign(p.fvx) : who ? 1 : -1; } };
H.fback = () => { const F = G.fly, b = F && F.boss; if (!b) return; b.big = null; b.out = 0.01; F.bul = []; const [x, y, z] = jackAt(b); VIEW.sfx('ko'); VIEW.shake(1); VIEW.fx('boom', 0, 4, -8); VIEW.pop(b.last ? 'STRIKE! BYE BYE, JACK!' : 'RIGHT BACK AT HIM!', 0, 6, -6, 'gold'); if (F.lives < F.max) F.lives++; };
H.fbye = () => { if (G.fly) G.fly.boss = null; };

// ---------- The other phone ----------
export const packFly = p => ['f', r2(p.rx), r2(p.ry), p.shootT > 0 ? 1 : 0];
export const snapFly = () => { const F = G.fly, b = F.boss; return [r2(F.go), F.lives, F.toys, b ? [r2(b.t), b.hp, b.big === null ? null : r2(b.big), b.out ? 1 : 0] : 0]; };
export function applyFly(a) { const F = G.fly; if (!F) return; F.nd = a[0] + (F.boss ? 0 : F.sp * 0.05); F.toys = a[2]; const b = F.boss, s = a[3]; if (b && s) { if (Math.abs(b.t - s[0]) > 0.25) b.t = s[0]; b.hp = s[1]; if (b.big !== null && s[2] !== null && Math.abs(b.big - s[2]) > 1) b.big = s[2]; } }
export const saveFly = () => { const F = G.fly, b = F.boss; return { go: F.go, lives: F.lives, toys: F.toys, done: F.ob.filter(o => o.done).map(o => o.i), boss: b && { t: b.t, hp: b.hp, max: b.max, last: b.last, out: b.out, big: b.big } }; };
export function resumeFly(o) { const F = G.fly; F.go = F.nd = o.go; F.d = o.go; F.lives = o.lives; F.toys = o.toys; o.done.forEach(i => { F.ob[i].done = 1; }); F.boss = o.boss; G.p.forEach(p => { p.inv = 2; }); }

// ---------- The computer as co-pilot ----------
export function botFly(p, dt) {
  const F = G.fly, q = G.p[1 - p.id], inp = { x: 0, z: 0 }, s = p.id ? 1 : -1, b = F.boss; let tx = s * 3.2, ty = MIDY;
  const steer = () => { const dx = tx - p.rx, dy = ty - p.ry; inp.x = clamp(dx * 0.9, -1, 1); inp.z = clamp(-dy * 1.05, -1, 1); return inp; };
  if (b) {
    if (b.out) return steer(); const [x, y] = jackAt(b);
    if (b.big !== null) { tx = s * 1.6; ty = MIDY; const near = F.t - (q.rollT ?? -9) < 0.45 && b.big > -7; if (near || b.big > -3.4) inp.jp = true; return steer(); }
    if (b.hp[p.id] > 0) { tx = clamp(x + PATCH[p.id], -FX, FX); ty = y - 0.6; } else { tx = clamp(q.rx + s * 4, -FX, FX); ty = clamp(q.ry + 1.5, FY0, FY1); }
    for (const u of F.bul) { const t = -u.z / u.vz; if (t < -0.05 || t > 0.6) continue; const X = u.x + u.vx * t, Y = u.y + u.vy * t, d = hyp(X - p.rx, Y - p.ry); if (d < u.r + 1.5) { tx = p.rx + (p.rx - X || s * 0.4) / (d || 0.4) * 3; ty = p.ry + (p.ry - Y || 0.3) / (d || 0.4) * 3; if (t < 0.12 && d < u.r + 0.7) inp.jp = true; } } return steer();
  }
  p.think = (p.think || 0) - dt; if (p.think <= 0 || !p.aimAt) { // pick the safest, most useful spot in the sky a few times a second
    p.think = 0.12; let best = 1e9; const near = []; for (let i = F.i0; i < F.ob.length; i++) { const o = F.ob[i], a = o.z - F.go; if (a > F.sp * 1.9) break; if (a > -0.3 && o.t !== 'say') near.push([o, Math.max(0, a)]); }
    const want = near.find(([o]) => o.t === 'win' || o.t === 'toy' || o.t === 'twin' && o.c === p.id), w = want && want[0];
    for (let X = -7.7; X < 8; X += 1.1) for (let Y = 1.4; Y < 8.6; Y += 0.9) {
      let c = hyp(X - p.rx, Y - p.ry) * 0.25 + Math.abs(X - s * 3.2) * 0.06 + Math.abs(Y - MIDY) * 0.05 + (hyp(X - q.rx, Y - q.ry) < 2.2 ? 1.6 : 0);
      for (const [o, a] of near) {
        const g = o.z, late = hyp(X - p.rx, Y - p.ry) / 9 > a / F.sp + 0.1 ? 0.5 : 1; if (['pillar', 'beam', 'win', 'mill', 'ball', 'plane'].includes(o.t) && blocks(o, X, Y, p.id, g, 0.35)) { const mine = o.t === 'ball' && o.c === p.id || o.t === 'plane'; c += mine ? (a > 14 ? -0.8 : 3) : (60 - a) * late; }
        else if (o.t === 'star' && !o.got && hyp(X - o.x, Y - o.y) < 1.3) c -= 0.9; else if (o.t === 'ring' && hyp(X - o.x, Y - o.y) < 1.4 && Math.sign(o.x) === s) c -= 2;
      }
      if (w) { if (w.t === 'toy') { const [a, b2] = posOf(w, w.z); c += hyp(X - clamp(a + s * 2.8, -FX, FX), Y - b2) * 1.3; } else { const [a, b2] = w.t === 'win' ? w.to[p.id] : [w.x, w.y]; c += hyp(X - a, Y - b2) * 1.6; } }
      if (c < best) { best = c; p.aimAt = [X, Y]; }
    }
  }
  [tx, ty] = p.aimAt; const hit = F.ob.slice(F.i0, F.i0 + 40).find(o => live(o) && !o.done && o.z - F.go < 2.5 && o.z - F.go > 0 && blocks(o, p.rx, p.ry, p.id, F.go, 0.1)); if (hit) inp.jp = true; return steer();
}
