// Shared game state, the event bus between the two phones, player movement and shots.
// Nothing in here touches the screen, so the rules can be tested without a browser.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
export const hyp = (x, z) => Math.hypot(x, z);
export const rng = seed => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const NAMES = ['NIB', 'SMUDGE'];
export const NIB = 0, SMUDGE = 1;
export const DIFF = [
  { name: 'CHILL', hp: 6, boss: 0.7, rate: 1.25, run: 8, runSp: 0.88 },
  { name: 'CLASSIC', hp: 4, boss: 1, rate: 1, run: 6, runSp: 1 },
  { name: 'BRUTAL', hp: 3, boss: 1.35, rate: 0.75, run: 4, runSp: 1.12 }];

const mkPlayer = id => ({ id, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: Math.PI, onG: true, wasG: true, gid: -1, coy: 0, jb: 0, hp: 4,
  down: false, downT: 0, inv: 0, cd: 0, padOk: true, dashT: 0, fireT: 0, shootT: 0, fly: false, held: 0, anim: id * 3, cp: 0, spin: 0, emo: 0, emoT: 0,
  lane: 0, rx: 0, ry: 0, rvy: 0, act: 0, aim: null, tgt: null, winds: 0, shotN: 0 });

export const G = {
  st: 'menu', kind: '', mode: 'story', stage: 0, diff: 1, seed: 1, time: 0, stT: 0, epoch: 0, paused: false,
  p: [mkPlayer(0), mkPlayer(1)], sig: {}, foes: [], bul: [], shots: [], pads: [], puds: [], L: null, boss: null, run: null, rush: null,
  sup: 0, supP: [-9, -9], stars: 0, starGot: {}, falls: [0, 0], hits: [0, 0], stageT: 0, story: null, ready: [false, false], nid: 1, tot: null,
  world: 0, look: [{}, {}], perk: [{}, {}], mut: {}, fly: null, party: null, goal: null, pages: {}
};
// Perks are small rule changes: from the charms each friend wears, and the cards picked in
// Doodle Rush. mut holds the twists of a challenge, such as low gravity.
export const perk = (i, k) => G.perk[i][k] || 0;
// Filling the SUPER button. Whoever has the charm for it helps the most.
export const gainSup = n => { G.sup = Math.min(100, G.sup + n * (1 + 0.35 * Math.max(perk(0, 'super'), perk(1, 'super')))); };
// In escapes the two of you share the hearts, so both spare hearts count. A second wind saves the last one.
export const runHp = () => DIFF[G.diff].run + perk(0, 'heart') + perk(1, 'heart');
export const lostHeart = l => { const p = l < 1 && G.p.find(q => q.winds < perk(q.id, 'wind')); if (!p) return l; p.winds++; pop('SECOND WIND!', 0, 5, -3, 'gold'); sfx('revive'); return 2; };
export const maxHp = i => G.mut.glass ? 2 : DIFF[G.diff].hp + perk(i, 'heart');
// role: 'local' (solo, the computer plays your partner), 'host' or 'client'.
export const NETX = { role: 'local', me: 0, out: [], sendReq: () => { } };
export const LOCAL = { active: 0 }; // solo: which friend is mine
export const meId = () => NETX.role === 'local' ? LOCAL.active : NETX.me;
export const isHost = () => NETX.role !== 'client';
export const ctl = i => NETX.role === 'local' || NETX.me === i;
export const nid = () => (NETX.role === 'client' ? 'c' : 'h') + (G.nid++);

// ev: something happened, tell both phones. req: ask the host to change something.
export const H = {}, R = {};
export const VIEW = { fx() { }, sfx() { }, shake() { }, pop() { }, buzz() { }, dress() { }, cards() { }, page() { } };
export function ev(name, ...a) { if (H[name]) H[name](...a); if (NETX.role === 'host') NETX.out.push([name, ...a]); }
export function req(who, name, ...a) { if (NETX.role === 'client') NETX.sendReq([name, ...a]); else if (R[name]) R[name](who, ...a); }
H.fx = (k, x, y, z, a) => VIEW.fx(k, x, y, z, a);
H.sfx = (n, id) => VIEW.sfx(n, id);
H.shake = a => VIEW.shake(a);
H.pop = (txt, x, y, z, c) => VIEW.pop(txt, x, y, z, c);
const r2 = v => Math.round(v * 100) / 100;
export const fx = (k, x, y, z, a) => ev('fx', k, r2(x), r2(y), r2(z), a);
export const sfx = (n, id) => ev('sfx', n, id);
export const pop = (t, x, y, z, c) => ev('pop', t, r2(x), r2(y), r2(z), c);

export function resetPlayers() {
  G.p.forEach((p, i) => { const keep = { anim: p.anim }; Object.assign(p, mkPlayer(i), keep, { hp: maxHp(i) }); delete p.tx; });
}
export const alive = () => G.p.filter(p => !p.down);

// ---------- Solid things ----------
export const SPD = 7.2, GR = 28, JV = 11.6, PR = 0.42, PH = 1.5;
export function insideTop(s, x, z, m) {
  if (s.cyl) return hyp(x - s.cx, z - s.cz) < s.hw + m;
  return Math.abs(x - s.cx) < s.hw + m && Math.abs(z - s.cz) < s.hd + m;
}
export function solids() { return G.L ? (G.pads.length ? G.L.solid.concat(G.pads) : G.L.solid) : []; }
export function groundAt(x, y, z) {
  let best = -99; for (const s of solids()) if (s.on && s.top <= y + 0.5 && s.top > best && insideTop(s, x, z, 0.2)) best = s.top;
  return best;
}
function pushOut(p, s) {
  if (s.cyl) {
    const dx = p.x - s.cx, dz = p.z - s.cz, d = hyp(dx, dz) || 0.001, r = s.hw + PR;
    if (d < r) { p.x = s.cx + dx / d * r; p.z = s.cz + dz / d * r; } return;
  }
  const nx = clamp(p.x, s.cx - s.hw, s.cx + s.hw), nz = clamp(p.z, s.cz - s.hd, s.cz + s.hd);
  const dx = p.x - nx, dz = p.z - nz, d = hyp(dx, dz);
  if (d >= PR) return;
  if (d > 0.0001) { p.x = nx + dx / d * PR; p.z = nz + dz / d * PR; return; }
  const l = p.x - (s.cx - s.hw), r = s.cx + s.hw - p.x, b = p.z - (s.cz - s.hd), f = s.cz + s.hd - p.z, m = Math.min(l, r, b, f);
  if (m === l) p.x = s.cx - s.hw - PR; else if (m === r) p.x = s.cx + s.hw + PR; else if (m === b) p.z = s.cz - s.hd - PR; else p.z = s.cz + s.hd + PR;
}

// ---------- One player's movement. Runs on the phone that owns the player. ----------
export function movePlayer(p, inp, dt) {
  p.anim += dt; p.shootT = Math.max(0, p.shootT - dt); p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt); p.emoT = Math.max(0, p.emoT - dt); p.stun = Math.max(0, (p.stun || 0) - dt);
  let mx = inp.x || 0, mz = inp.z || 0; const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  const L = G.L;
  if (p.down) {
    p.downT += dt; p.x += mx * 3.5 * dt; p.z += mz * 3.5 * dt; p.vy = 0; p.vx = mx; p.vz = mz; p.onG = false; p.gid = -1;
    p.y = approach(p.y, Math.max(groundAt(p.x, 60, p.z), L.floorY(p.z)) + 1.1, 3 * dt); if (m > 0.1) p.face = Math.atan2(mx, mz);
    if (L.clampP) L.clampP(p); return;
  }
  if (p.held > 0) { p.held -= dt; mx = mz = 0; inp = {}; if (p.held <= 0) { req(p.id, 'hurt'); req(p.id, 'unclip'); } }
  const sol = solids();
  // ride moving things
  const g = p.gid >= 0 && L.el[p.gid];
  if (p.onG && g && g.on && g.mv) {
    if (g.da) { const rx = p.x - g.cx, rz = p.z - g.cz, c = Math.cos(g.da), s = Math.sin(g.da); p.x = g.cx + rx * c + rz * s; p.z = g.cz - rx * s + rz * c; p.face += g.da; }
    p.x += g.dx; p.z += g.dz; p.y = g.top;
  }
  if (p.onG && g && g.on && g.t === 'belt') p.z -= g.bv * dt;
  if (p.dashT > 0) { p.dashT -= dt; p.vx = Math.sin(p.face) * 19; p.vz = Math.cos(p.face) * 19; p.vy = 0; if (p.dashT <= 0) { p.vx *= 0.35; p.vz *= 0.35; } }
  else if (!p.fly && !(p.stun > 0)) {
    const sp = SPD * (1 + 0.08 * perk(p.id, 'swift')) * (p.boost || 1), ac = (p.onG ? 70 : 38) * dt, tx = mx * sp, tz = mz * sp, dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz);
    if (d <= ac) { p.vx = tx; p.vz = tz; } else { p.vx += dx / d * ac; p.vz += dz / d * ac; }
    if (m > 0.15) { let a = Math.atan2(mx, mz) - p.face; a = Math.atan2(Math.sin(a), Math.cos(a)); p.face += a * Math.min(1, dt * 16); }
  }
  p.jb = inp.jp ? 0.14 : p.jb - dt; p.coy = p.onG ? 0.11 : p.coy - dt;
  if (p.jb > 0 && p.coy > 0 && !p.fly) { p.vy = JV; p.jb = p.coy = 0; p.onG = false; VIEW.sfx('jump', p.id); VIEW.fx('dust', p.x, p.y, p.z); }
  if (inp.sk && p.cd <= 0 && !p.fly && !(p.stun > 0)) useSkill(p);
  if (p.dashT <= 0) p.vy = Math.max(-26, p.vy - GR * (G.mut.moon && !p.fly ? 0.6 : 1) * dt * (!inp.j && p.vy > 0 && !p.fly ? 1.9 : 1));
  const oy = p.y;
  p.x += p.vx * dt; p.z += p.vz * dt;
  if (L.clampP) L.clampP(p);
  for (const s of sol) {
    if (!s.on || p.y > s.top - 0.42 || p.y + PH < s.bot) continue;
    if (s.pencil && p.id === SMUDGE && p.dashT > 0 && insideTop(s, p.x, p.z, PR + 0.3)) { req(p.id, 'erase', s.i); continue; }
    pushOut(p, s);
  }
  p.y += p.vy * dt; p.onG = false; p.gid = -1;
  let land = null;
  for (const s of sol) {
    if (!s.on || !insideTop(s, p.x, p.z, 0.2)) continue;
    if (p.vy <= 0 && oy >= s.top - 0.45 && p.y <= s.top + 0.02) { if (!land || s.top > land.top || s.t === 'pad' && hyp(p.x - s.cx, p.z - s.cz) < hyp(p.x - land.cx, p.z - land.cz)) land = s; }
    else if (p.vy > 0 && oy + PH <= s.bot + 0.05 && p.y + PH > s.bot) { p.vy = 0; p.y = s.bot - PH; }
  }
  if (land) {
    p.y = land.top; p.vy = 0; p.onG = true; p.fly = false; p.gid = land.i === undefined ? -1 : land.i; if (land.i !== undefined) p.padOk = true;
    if (!p.wasG) { VIEW.sfx('land', p.id); VIEW.fx('dust', p.x, p.y, p.z); }
  }
  p.wasG = p.onG;
  L.touch(p, dt);
  if (p.y < L.floorY(p.z) - 9) { VIEW.fx('splash', p.x, L.floorY(p.z) - 8, p.z); VIEW.sfx('splat'); if (L.onFall) { L.onFall(p); return; } req(p.id, 'fell'); if (L.holes) req(p.id, 'hurt'); L.respawn(p); }
}
// Party games swap in their own version of the special button.
export const SKILL = { party: null, hurt() { } };
function useSkill(p) {
  if (G.party && SKILL.party) { SKILL.party(p); return; }
  if (p.id === NIB) { // a quick ink puddle in the air: stand on it, both of you
    if (!p.padOk) return; p.padOk = false; p.cd = 1.2;
    const up = p.onG, y = up ? p.y + 1.7 : p.y - 0.12, f = up ? 1.7 : 0.2;
    const big = perk(p.id, 'reach') ? 1 : 0, pad = { id: nid(), cx: p.x + Math.sin(p.face) * f, cz: p.z + Math.cos(p.face) * f, top: y, big };
    if (!up) p.vy = Math.max(p.vy, 0);
    addPad(pad); req(p.id, 'pad', pad.id, r2(pad.cx), r2(pad.cz), r2(y), big); VIEW.sfx('ledge');
  } else { p.dashT = perk(p.id, 'reach') ? 0.27 : 0.2; p.cd = 0.9; p.inv = Math.max(p.inv, p.dashT + 0.04); VIEW.sfx('dash'); if (perk(p.id, 'burst')) req(p.id, 'dashd', r2(p.x), r2(p.z)); }
}
function addPad(q) { if (G.pads.some(o => o.id === q.id)) return; const w = q.big ? 1.65 : 1.15; G.pads.push(Object.assign({ hw: w, hd: w, cyl: true, bot: q.top - 0.3, on: true, t: 0, life: q.big ? 7 : 4 }, q)); VIEW.fx('ink', q.cx, q.top, q.cz); }
export const onPad = { fn() { } }; // the host hears about every new puddle (one card makes them burst)
R.pad = (who, id, x, z, y, big) => { ev('pad', id, x, z, y, big); onPad.fn(who, x, z); };
H.pad = (id, cx, cz, top, big) => addPad({ id, cx, cz, top, big });
export function stepPads(dt) { for (let i = G.pads.length - 1; i >= 0; i--) { const q = G.pads[i]; q.t += dt; q.life -= dt; if (q.life <= 0) G.pads.splice(i, 1); } }

// ---------- Hearts ----------
export function hurtMe(p, kx, kz) { // called on the phone that owns the player
  if (p.inv > 0 || p.down || p.dashT > 0 || G.st !== 'play') return false;
  p.inv = 1.4 + 0.9 * perk(p.id, 'tough'); p.vy = 7; p.vx = (kx || 0) * 8; p.vz = (kz || 0) * 8; p.fly = false; p.onG = false; req(p.id, 'hurt'); return true;
}
export const onHurt = { fn() { } }; // the host hears about every hit (the prickly card answers back)
R.hurt = who => {
  const p = G.p[who]; if (p.down || G.st !== 'play') return; if (G.party) { SKILL.hurt(who); return; } G.hits[who]++;
  ev('ouch', who, Math.max(0, p.hp - (G.rush && G.rush.lap ? 2 : 1))); onHurt.fn(who); // the second time round the worlds everything hits harder
};
H.ouch = (who, hp) => {
  const p = G.p[who]; p.hp = hp; VIEW.buzz(who, hp <= 0 ? 160 : 60); VIEW.shake(0.35); VIEW.sfx('hurt'); VIEW.pop('POW!', p.x, p.y + 1.6, p.z, 'red'); VIEW.fx('hit', p.x, p.y + 0.8, p.z);
  if (hp <= 0) { p.down = true; p.downT = 0; p.held = 0; VIEW.sfx('down'); }
};
H.rev = (who, hp, by) => { const p = G.p[who]; if (by && G.goal) G.goal.rev++; p.down = false; p.hp = hp; p.inv = 2; p.vy = 5; p.y = Math.max(p.y - 0.8, groundAt(p.x, 60, p.z)); VIEW.sfx('revive'); VIEW.pop(by ? 'THANKS!' : 'BACK UP!', p.x, p.y + 2, p.z, 'gold'); VIEW.fx('star', p.x, p.y + 1, p.z); };
export function hostRevive(dt) {
  const [a, b] = G.p;
  if (a.down !== b.down) { const g = a.down ? a : b, l = a.down ? b : a, bond = perk(l.id, 'bond'); if (g.downT > 0.6 && hyp(g.x - l.x, g.z - l.z) < 1.7 + 2 * bond && Math.abs(g.y - l.y) < 3) ev('rev', g.id, Math.min(maxHp(g.id), 2 + 2 * bond), 1); }
  for (const p of G.p) if (p.down) { if (!ctl(p.id)) p.downT += dt; if (p.downT > 2.6 && p.winds < perk(p.id, 'wind')) { p.winds++; ev('rev', p.id, Math.min(maxHp(p.id), 2), 0); } }
}
R.fell = who => { G.falls[who]++; };
R.emote = (who, k) => ev('emote', who, k);
H.emote = (who, k) => {
  const p = G.p[who], q = G.p[1 - who]; p.emo = k; p.emoT = 2; VIEW.sfx('ui'); VIEW.pop(['<3', 'GO!', 'WAIT!', 'HELP!'][k], p.x, p.y + 2.2, p.z, k ? 'cream' : 'red');
  if (k === 0 && q.emoT > 0 && q.emo === 0 && Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 4) { if (G.goal) G.goal.five++; VIEW.pop('HIGH FIVE!', (p.x + q.x) / 2, p.y + 2.8, (p.z + q.z) / 2, 'gold'); VIEW.fx('star', (p.x + q.x) / 2, p.y + 1.6, (p.z + q.z) / 2); VIEW.sfx('revive'); }
};

// ---------- Shots. Each phone flies its own and reports what they hit. ----------
export const HITS = {}; // kind -> { pos(target) -> [x,y,z] or null, hit(who, target) }
export function fireAt(p, t, cosmetic, n = 1) {
  const o = [p.x + Math.sin(p.face) * 0.5, p.y + 1.0, p.z + Math.cos(p.face) * 0.5];
  G.shots.push({ o: p.id, x: o[0], y: o[1], z: o[2], t, n, life: 1.2, cos: cosmetic, a: 0 });
  p.shootT = 0.16; VIEW.sfx('shoot', p.id);
}
export function stepShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.life -= dt; s.a += dt;
    const q = s.cos ? s.t : HITS[s.t.k] && HITS[s.t.k].pos(s.t);
    if (q) { s.lx = q[0]; s.ly = q[1]; s.lz = q[2]; } else if (s.lx === undefined) { G.shots.splice(i, 1); continue; }
    const dx = s.lx - s.x, dy = s.ly - s.y, dz = s.lz - s.z, d = Math.hypot(dx, dy, dz), st = 34 * dt;
    if (d <= st || s.life <= 0) { if (q && !s.cos && s.life > 0) HITS[s.t.k].hit(s.o, s.t, s.n); if (s.life > 0) VIEW.fx(s.o ? 'crumb' : 'ink1', s.lx, s.ly, s.lz); G.shots.splice(i, 1); continue; }
    s.x += dx / d * st; s.y += dy / d * st; s.z += dz / d * st;
  }
}
