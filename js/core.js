// Ink Trouble — simulation core: world, players, boss fight rules. Host-authoritative.
'use strict';
const WW = 1100, WH = 540, G = 468, GRAV = 1900;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const NAMES = ['NIB', 'SMUDGE'];
// Three worlds, each told as one little story: solve a puzzle to get in, chase the runaway
// doodle, then fight it.
const WORLDS = ['THE INK DESK', 'THE MUSIC ROOM', 'THE CLOCK TOWER'];
const STAGES = [
  { w: 0, t: 'puzzle', i: 0, story: 'w1a' }, { w: 0, t: 'runner', i: 0, story: 'w1b' }, { w: 0, t: 'boss', i: 0, story: 'w1c' },
  { w: 1, t: 'puzzle', i: 1, story: 'w2a' }, { w: 1, t: 'runner', i: 1, story: 'w2b' }, { w: 1, t: 'boss', i: 1, story: 'w2c' },
  { w: 2, t: 'puzzle', i: 2, story: 'w3a' }, { w: 2, t: 'runner', i: 2, story: 'w3b' }, { w: 2, t: 'boss', i: 2, story: 'w3c' }];
// N = Nib, S = Smudge, B = this world's boss.
const STORY = {
  w1a: [['N', "Psst! Smudge! The cartoonist dozed off over his sketchbook..."], ['S', "...and Ol' Blotto just slammed us in the desk drawer. Rude!"], ['N', "Then we puzzle our way out. Take turns?"], ['S', "Deal. Whoever's waiting gets the pocket phone."]],
  w1b: [['S', "We're out! There goes Blotto, sloshing across the desk!"], ['N', "After him! You rub out the pencil walls..."], ['S', "...and you ink us a bridge over the gaps. Go go go!"]],
  w1c: [['B', "Nobody puts a cork in OL' BLOTTO!"], ['S', "I'll scrub off his pencil mask..."], ['N', "...and I'll ink him right on the nose!"]],
  w2a: [['S', "Blotto's corked! But hear that music? It's coming from the record shelf."], ['N', "Maestro Crankworth. He's locked himself in up there."], ['S', "Another puzzle, then. Your turn first!"]],
  w2b: [['N', "He's making a run for the music room, spitting notes everywhere!"], ['S', "Leave the pink blobs to me. You dodge 'em, Nib!"]],
  w2c: [['B', "Maestro Crankworth will play you OUT!"], ['N', "Smudge, mind the records."], ['S', "You mind the notes!"]],
  w3a: [['S', "Bong... bong... The clock tower. Old Tick-Tock's keeping the whole house awake."], ['N', "Then up through the gearworks we go."]],
  w3b: [['N', "It's nearly midnight! He's ringing the alarm and running for the top!"], ['S', "Fastest chase yet. Stick together, partner."]],
  w3c: [['B', "TICK... TOCK... NOBODY GOES TO BED!"], ['S', "Last one, partner."], ['N', "Let's put this clock to sleep. Together!"]]
};

let MODE = 'local';   // 'local' (both on one phone) | 'host' | 'client'
let ME = -1;          // player index this phone controls (-1 = both, one-phone mode)
const isAuth = () => MODE !== 'client';
const controls = i => ME === -1 || ME === i;

function mkPlayer(id) {
  return { id, x: 0, y: G, vx: 0, vy: 0, face: 1, onG: true, coyote: 0, jbuf: 0, hp: 3, down: false, inv: 0,
    fire: 0, skillCd: 0, dashT: 0, anim: Math.random() * 10, shootT: 0, dx: 0, dy: 0, prevOnG: true };
}
let S = null;
function newRun() {
  S = { st: 'howto', stage: 0, stT: 0, t: 0, paused: false, ready: [false, false],
    players: [mkPlayer(0), mkPlayer(1)], boss: null, bullets: [], shots: [], ledges: [], puddles: [],
    flood: { st: '', t: 0 }, pend: null, pz: null, rn: null, story: null, seen: {}, hints: {}, banner: null,
    startWorld: 0, stats: { time: 0, hits: [0, 0], revives: [0, 0], stageHits: [0, 0], stageTime: 0 }, mg: [0, 0], nextId: 1 };
}
newRun();

// ---------- Events that must reach the other phone (host -> client) ----------
let outEvents = [];
function fx(kind, x, y, a) { spawnFx(kind, x, y, a); if (MODE === 'host') outEvents.push(['fx', kind, Math.round(x), Math.round(y), a]); }
function sfx(name, id) { SFX.play(name, id); if (MODE === 'host') outEvents.push(['sfx', name, id]); }
function shake(a) { SHAKE = Math.max(SHAKE, a); if (MODE === 'host') outEvents.push(['shake', a]); }
function banner(txt, dur) { S.banner = { txt, t: dur || 2.4 }; }
function hintOnce(key, txt) { if (S.hints[key]) return; S.hints[key] = 1; banner(txt, 2.6); }
function nibSkillReady() { const nib = S.players[0]; nib.skillCd = 0; if (MODE === 'host' && !controls(0)) NET.send('ev', ['cd']); }

// ---------- Movement (runs on the phone that owns the player) ----------
function solidsNow() { return (S.pz && S.st === 'puzzle') ? PZ.solids() : []; }
function floorAt(x) { return (S.pz && S.st === 'puzzle') ? PZ.floorAt(x) : true; }
function allLedges() { return pendingLedges.length ? S.ledges.concat(pendingLedges.filter(p => !S.ledges.some(l => l.id === p.id))) : S.ledges; }
function maxX() { return S.boss && S.st === 'fight' ? S.boss.x - S.boss.bw / 2 - 6 : WW - 16; }

function movePlayer(p, inp, dt) {
  p.anim += dt; p.shootT = Math.max(0, p.shootT - dt);
  if (p.down) { // ghost: float up slowly, steer gently towards your partner
    p.vx = ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * 120; if (p.vx) p.face = Math.sign(p.vx);
    p.x = clamp(p.x + p.vx * dt, 20, maxX()); p.y = Math.max(190, p.y - 28 * dt); p.vy = 0; p.onG = false; p.dashT = 0;
    return;
  }
  p.skillCd = Math.max(0, p.skillCd - dt); if (MODE !== 'host' || controls(p.id)) p.inv = Math.max(0, p.inv - dt);
  const mv = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (p.dashT > 0) { p.dashT -= dt; p.vx = p.face * 1150; p.vy = 0; }
  else { const sp = inp.ax ? clamp(Math.abs(inp.ax) * 1.4, 0.5, 1) : 1; p.vx = approach(p.vx, mv * 275 * sp, (p.onG ? 2600 : 1700) * dt); if (mv) p.face = mv; }
  if (inp.jp) p.jbuf = 0.14; else p.jbuf -= dt;
  p.coyote = p.onG ? 0.1 : p.coyote - dt;
  if (p.jbuf > 0 && p.coyote > 0) { p.vy = -780; p.jbuf = 0; p.coyote = 0; p.onG = false; SFX.play('jump', p.id); spawnFx('dust', p.x, p.y); }
  if (p.dashT <= 0) { p.vy += GRAV * dt * (!inp.j && p.vy < 0 ? 2.2 : 1); p.vy = Math.min(p.vy, 1100); }
  if (inp.sp && p.skillCd <= 0) useSkill(p);
  const oldY = p.y;
  // horizontal with solids
  p.x += p.vx * dt; p.x = clamp(p.x, 16, maxX());
  const sol = solidsNow();
  for (const s of sol) if (overlap(p, s)) { if (s.erasable && p.dashT > 0) { PZ.eraseWall(s.id); continue; } p.x = p.vx > 0 || (p.x < s.x + s.w / 2) ? s.x - 13 : s.x + s.w + 13; p.vx = 0; }
  // vertical
  p.y += p.vy * dt; p.onG = false;
  for (const s of sol) if (overlap(p, s)) {
    if (s.erasable && p.dashT > 0) { PZ.eraseWall(s.id); continue; }
    if (p.vy >= 0 && oldY <= s.y + 1) { p.y = s.y; p.vy = 0; p.onG = true; } else if (p.vy < 0) { p.y = s.y + s.h + 51; p.vy = 0; }
  }
  if (p.y >= G && floorAt(p.x)) { p.y = G; p.vy = 0; p.onG = true; }
  if (!p.onG && p.vy >= 0) for (const L of allLedges()) {
    if (Math.abs(p.x - L.x) < L.w / 2 + 6 && oldY <= L.y + 1 && p.y >= L.y) { p.y = L.y; p.vy = 0; p.onG = true; break; }
  }
  if (p.onG && !p.prevOnG) { SFX.play('land', p.id); spawnFx('dust', p.x, p.y); }
  p.prevOnG = p.onG;
}
function overlap(p, s) { return p.x + 12 > s.x && p.x - 12 < s.x + s.w && p.y > s.y && p.y - 50 < s.y + s.h; }

let pendingLedges = [];
function useSkill(p) {
  if (p.id === 0) { // Nib draws an ink ledge: above the head on the ground, under the feet in the air
    const inPz = S.st === 'puzzle';
    const L = { id: 'L' + (MODE === 'client' ? 'c' : 'h') + (S.nextId++), w: 130, life: inPz ? 6 : 5.5 };
    if (p.onG) { L.x = p.x + p.face * 12; L.y = p.y - 100; } else { L.x = p.x; L.y = p.y + 4; p.vy = 0; }
    L.y = clamp(L.y, 120, G - 24); L.x = clamp(L.x, 70, maxX() - 40);
    p.skillCd = inPz ? 1.0 : 4.5;
    addLedge(L); SFX.play('ledge'); spawnFx('inkburst', L.x, L.y);
  } else { // Smudge dashes and rubs things out
    p.dashT = 0.19; p.skillCd = 0.85; SFX.play('dash');
  }
}
function addLedge(L) {
  if (MODE === 'client') { pendingLedges.push(Object.assign({ born: performance.now() }, L)); NET.send('ev', ['ledge', L]); return; }
  S.ledges.push(L); while (S.ledges.length > 3) S.ledges.shift();
}

// ---------- Boss fight (authoritative side) ----------
function startBoss(i) {
  const d = BOSSES[i];
  S.boss = { def: i, x: d.x, bw: d.bw, hp: d.hp, maxHp: d.hp, phase: 1, anim: 0, atkT: 2.2, cur: null, ct: 0, tele: 0, last: '',
    flash: 0, exposed: false, exposeT: 0, arm: 0, mouth: 0, slam: 0, blast: 0, door: 0, rage: 0, deathT: 0,
    plates: d.armor.map(() => d.plateHp) };
  S.bullets = []; S.shots = []; S.ledges = []; S.puddles = []; S.flood = { st: '', t: 0 }; S.pend = null; S.pz = null;
  S.players.forEach((p, k) => { Object.assign(p, mkPlayer(k), { x: 130 + k * 110, hp: 3 }); });
  S.stats.stageHits = [0, 0]; S.stats.stageTime = 0; EPOCH++;
}
const bossDef = () => BOSSES[S.boss.def];
function alivePlayers() { return S.players.filter(p => !p.down); }
function randTarget() { const a = alivePlayers(); return a.length ? a[Math.floor(Math.random() * a.length)] : null; }
function spawnB(o) { o.id = S.nextId++; o.t = 0; S.bullets.push(o); return o; }

function updateBoss(b, dt) {
  const d = bossDef();
  b.anim += dt; ['flash', 'arm', 'mouth', 'slam', 'blast', 'door', 'tele'].forEach(k => b[k] = Math.max(0, b[k] - dt));
  if (b.exposed) { b.exposeT -= dt; if (b.exposeT <= 0) { b.exposed = false; b.plates = d.armor.map(() => d.plateHp); fx('sketch', b.x + d.core.ox, G + d.core.oy); sfx('ledge'); } }
  if (b.rage > 0) { b.rage -= dt; return; }
  if (b.cur) {
    const A = d.attacks[b.cur];
    if (b.ct < 0) { b.ct += dt; b.tele = 0.05; if (b.ct >= 0) b.ct = 0; return; }
    const pt = b.ct; b.ct += dt; if (pt === 0) A.run(b, 0.0001, -1);
    A.run(b, b.ct, pt);
    if (b.ct >= A.dur) { b.cur = null; b.atkT = b.phase === 2 ? 0.9 + Math.random() * 0.6 : 1.4 + Math.random() * 0.7; }
  } else {
    b.atkT -= dt;
    if (b.atkT <= 0) {
      const list = d.atk[b.phase].filter(a => a !== b.last);
      const name = list[Math.floor(Math.random() * list.length)];
      b.cur = name; b.last = name; b.ct = -d.attacks[name].tele; sfx('tele');
    }
  }
}
function damageBoss(b, n) {
  b.hp -= n; b.flash = 0.06;
  if (b.phase === 1 && b.hp <= b.maxHp / 2) { b.phase = 2; b.rage = 1.3; b.cur = null; S.flood = { st: '', t: 0 }; S.pend = null; shake(10); banner(bossDef().name + ' IS FURIOUS!', 2); sfx('slam'); }
  if (b.hp <= 0) { b.hp = 0; S.st = 'ko'; S.stT = 0; S.bullets = []; S.flood = { st: '', t: 0 }; S.pend = null; sfx('ko'); shake(14); }
}
function shotTarget(p) {
  const b = S.boss, d = bossDef();
  const bird = S.bullets.filter(q => q.kind === 'bird').sort((a, c) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, c.x, c.y))[0];
  if (bird && dist(p.x, p.y - 30, bird.x, bird.y) < 380) return bird;
  if (p.id === 1) {
    let best = null, bd = 260;
    for (const q of S.bullets) if (q.pink) { const dd = Math.min(dist(p.x, p.y - 30, q.x, q.y), dist(S.players[0].x, S.players[0].y - 30, q.x, q.y) + 40); if (dd < bd) { bd = dd; best = q; } }
    if (best) return best;
    if (!b.exposed) { const i = b.plates.findIndex(h => h > 0); if (i >= 0) return { x: b.x + d.armor[i].ox, y: G + d.armor[i].oy }; }
  }
  return { x: b.x + d.core.ox, y: G + d.core.oy };
}
function fire(p, dt) {
  p.fire -= dt;
  if (p.fire > 0 || p.down || p.dashT > 0 || S.st !== 'fight') return;
  p.fire = p.id === 0 ? 0.15 : 0.19;
  const tg = shotTarget(p), ox = p.id === 0 ? p.x + p.face : p.x + 30 * p.face, oy = p.id === 0 ? p.y - 76 : p.y - 50;
  const a = Math.atan2(tg.y - oy, tg.x - ox) + (Math.random() - 0.5) * 0.05, sp = p.id === 0 ? 820 : 760;
  S.shots.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, o: p.id, life: 1.6 });
  p.shootT = 0.1; if (tg.x > p.x !== p.face > 0 && Math.abs(p.vx) < 10) p.face = tg.x > p.x ? 1 : -1;
  SFX.play('shoot', p.id);
}
function updateShots(dt) {
  const b = S.boss, d = bossDef();
  for (let i = S.shots.length - 1; i >= 0; i--) {
    const s = S.shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    let gone = s.life <= 0 || s.x > WW + 20 || s.y < -20 || s.y > H_ALL;
    if (!gone) for (let j = S.bullets.length - 1; j >= 0; j--) {
      const q = S.bullets[j]; if (!(q.pink && s.o === 1) && q.kind !== 'bird') continue;
      if (dist(s.x, s.y, q.x, q.y) < q.r + 8) {
        if (q.kind === 'bird') { q.hp--; q.flash = 0.08; if (q.hp <= 0) { S.bullets.splice(j, 1); fx('pop', q.x, q.y); sfx('plate'); } else sfx('hit'); }
        else { S.bullets.splice(j, 1); fx('erase', q.x, q.y); sfx('erase'); }
        gone = true; break;
      }
    }
    if (!gone && b && S.st === 'fight') {
      if (!b.exposed) for (let k = 0; k < d.armor.length; k++) {
        if (b.plates[k] <= 0) continue; const a = d.armor[k];
        if (dist(s.x, s.y, b.x + a.ox, G + a.oy) < a.r + 6) {
          gone = true;
          if (s.o === 1) { b.plates[k]--; fx('crumb', s.x, s.y); sfx('crumb');
            if (b.plates[k] <= 0) { fx('plate', b.x + a.ox, G + a.oy); sfx('plate');
              if (b.plates.every(h => h <= 0)) { b.exposed = true; b.exposeT = d.exposeTime; sfx('exposed'); fx('text', b.x + d.core.ox, G + d.core.oy - 90, 'BARE! INK IT!'); hintOnce('bare', 'ARMOUR GONE! NIB, INK IT NOW!'); } }
          } else { fx('tink', s.x, s.y); sfx('tink'); hintOnce('tink', 'SMUDGE: RUB OFF THE GREY PENCIL ARMOUR!'); }
          break;
        }
      }
      if (!gone && (b.exposed || s.o === 0) && dist(s.x, s.y, b.x + d.core.ox, G + d.core.oy) < d.core.r) {
        gone = true;
        if (b.exposed) { damageBoss(b, s.o === 0 ? 1 : 0.25); fx(s.o === 0 ? 'splat' : 'crumb', s.x, s.y); sfx('hit'); }
        else { fx('tink', s.x, s.y); sfx('tink'); }
      }
    }
    if (gone) S.shots.splice(i, 1);
  }
}
let H_ALL = 700;
function stepBullets(dt, auth) {
  for (let i = S.bullets.length - 1; i >= 0; i--) {
    const q = S.bullets[i]; q.t += dt; q.flash = Math.max(0, (q.flash || 0) - dt);
    switch (q.kind) {
      case 'note': if (!q.straight) { q.x += q.vx * dt; q.y = q.y0 + Math.sin(q.t * q.freq + q.ph) * q.amp; if (q.t < 0.4) q.y = q.y + (1 - q.t / 0.4) * ((G - 300) - q.y); break; }
      // fallthrough for straight notes
      case 'drop': q.x += q.vx * dt; q.y += q.vy * dt; break;
      case 'blot': case 'gear': q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; break;
      case 'record':
        if (!q.rolling) { q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y >= G - q.r) { q.y = G - q.r; q.rolling = 1; q.vx = q.roll; q.vy = 0; } }
        else { q.x += q.vx * dt; if (q.bounce) { q.vy += 1400 * dt; q.y += q.vy * dt; if (q.y >= G - q.r) { q.y = G - q.r; q.vy = -420; } } }
        break;
      case 'wave': q.x += q.vx * dt; break;
      case 'bird': {
        const tg = S.players[q.tgt]; const live = tg && !tg.down;
        if (q.t < q.life - 0.8 && live) { const a = Math.atan2(tg.y - 30 - q.y, tg.x - q.x); q.vx = approach(q.vx, Math.cos(a) * 230, 400 * dt); q.vy = approach(q.vy, Math.sin(a) * 230, 400 * dt); }
        else { q.vy -= 500 * dt; q.vx -= 100 * dt; }
        q.x += q.vx * dt; q.y += q.vy * dt; break; }
    }
    if (!auth) continue;
    let gone = q.x < -80 || q.x > WW + 80 || q.y > G + 40 || q.y < -200 || (q.kind === 'bird' && q.t > q.life + 1.5);
    if ((q.kind === 'blot' || q.kind === 'gear') && q.y >= G - 6) {
      gone = true;
      if (q.kind === 'blot') { S.puddles.push({ x: q.x, w: 96, life: 5, t: 0 }); fx('splash', q.x, G); sfx('splat'); } else { fx('pop', q.x, G - 10); sfx('tink'); }
    }
    if (q.kind === 'drop' && q.y >= G - 4) { gone = true; fx('splash', q.x, G); }
    if (gone) S.bullets.splice(i, 1);
  }
}
function hurt(p) {
  if (p.inv > 0 || p.down || p.dashT > 0) return;
  p.hp--; p.inv = 1.5; S.stats.hits[p.id]++; S.stats.stageHits[p.id]++;
  shake(6); sfx('hurt'); fx('pow', p.x, p.y - 40);
  const kb = [-p.face * 220, -380];
  if (controls(p.id)) { p.vx = kb[0]; p.vy = kb[1]; } else NET.send('ev', ['kb', kb]);
  if (p.hp <= 0) { p.down = true; p.hp = 0; sfx('down'); hintOnce('down' + p.id, (p.id ? NAMES[0] : NAMES[1]) + ': TOUCH YOUR PARTNER TO REVIVE!'); }
}
function playerBox(p) { return { l: p.x - 12, r: p.x + 12, t: p.y - 46, b: p.y - 2 }; }
function circleHits(q, p) { const B = playerBox(p); const nx = clamp(q.x, B.l, B.r), ny = clamp(q.y, B.t, B.b); return dist(nx, ny, q.x, q.y) < q.r * 0.85; }

function hazards(dt) {
  const smudge = S.players[1];
  if (smudge.dashT > 0 && !smudge.down) { // eraser dash wipes pink stuff and puddles
    for (let j = S.bullets.length - 1; j >= 0; j--) { const q = S.bullets[j]; if (q.pink && dist(smudge.x, smudge.y - 25, q.x, q.y) < 50 + q.r) { S.bullets.splice(j, 1); fx('erase', q.x, q.y); sfx('erase'); } }
    if (smudge.y >= G - 2) for (let j = S.puddles.length - 1; j >= 0; j--) { const u = S.puddles[j]; if (Math.abs(u.x - smudge.x) < u.w / 2 + 20) { S.puddles.splice(j, 1); fx('erase', u.x, G - 4); sfx('erase'); } }
  }
  for (const p of S.players) {
    if (p.down) continue;
    for (let j = S.bullets.length - 1; j >= 0; j--) {
      const q = S.bullets[j];
      if (q.kind === 'wave') { if (Math.abs(p.x - q.x) < q.w * 0.75 && p.y > G - q.h + 8) hurt(p); continue; }
      if (circleHits(q, p)) { const had = p.inv <= 0 && p.dashT <= 0; hurt(p); if (had && ['blot', 'drop', 'note', 'gear'].includes(q.kind)) S.bullets.splice(j, 1); }
    }
    const grounded = p.y >= G - 2;
    if (grounded) for (const u of S.puddles) if (Math.abs(p.x - u.x) < u.w / 2 - 6 && u.t > 0.15) hurt(p);
    if (S.flood.st === 'on' && grounded) hurt(p);
    if (S.pend && circleHits({ x: S.pend.x, y: S.pend.y, r: S.pend.r + 6 }, p)) hurt(p);
  }
  for (let j = S.puddles.length - 1; j >= 0; j--) { const u = S.puddles[j]; u.t += dt; if (u.t > u.life) S.puddles.splice(j, 1); }
  if (S.flood.st) S.flood.t += dt;
}
function revives() {
  const [a, b] = S.players;
  if (a.down !== b.down) {
    const g = a.down ? a : b, l = a.down ? b : a;
    if (dist(g.x, g.y - 30, l.x, l.y - 30) < 58) {
      g.down = false; g.hp = 2; g.inv = 2; S.stats.revives[l.id]++; sfx('revive'); fx('text', g.x, g.y - 70, 'REVIVED!');
      if (controls(g.id)) g.vy = -300; else NET.send('ev', ['rev']);
    }
  }
  if (a.down && b.down && S.st === 'fight') { S.st = 'lose'; S.stT = 0; sfx('lose'); }
}
function updateLedges(dt) { for (let i = S.ledges.length - 1; i >= 0; i--) { S.ledges[i].life -= dt; if (S.ledges[i].life <= 0) S.ledges.splice(i, 1); } }

// ---------- Stage flow (authoritative) ----------
function startStage(i, skipStory) {
  S.stage = i; S.stT = 0; S.banner = null; pendingLedges = [];
  const st = STAGES[i];
  if (st.story && !skipStory && !S.seen[st.story]) { S.seen[st.story] = 1; S.st = 'story'; S.story = { k: st.story, line: 0, t: 0 }; S.boss = null; S.rn = null; S.pz = null; MUS.start('title'); return; }
  if (st.t === 'runner') { S.boss = null; S.pz = null; S.bullets = []; S.shots = []; S.ledges = []; S.puddles = []; RN.start(st.i); S.st = 'rintro'; MUS.start('chase'); }
  else if (st.t === 'boss') { S.rn = null; startBoss(st.i); S.st = 'intro'; MUS.start(BOSSES[st.i].tune); }
  else { S.boss = null; S.rn = null; S.bullets = []; S.shots = []; S.puddles = []; S.ledges = []; PZ.start(st.i); S.st = 'pintro'; MUS.start('puzzle'); }
  saveProgress();
}
function simStep(dt, inputs) {
  if (S.paused) return;
  S.stT += dt;
  if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }
  const ps = S.players;
  switch (S.st) {
    case 'intro': if (S.stT > 2.6) { S.st = 'fight'; S.stT = 0; hintOnce('start', 'SMUDGE STRIPS ARMOUR - NIB DOES DAMAGE!'); }
      ps.forEach(p => { if (controls(p.id)) movePlayer(p, {}, dt); });
      break;
    case 'fight':
      S.t += dt; S.stats.time += dt; S.stats.stageTime += dt;
      ps.forEach(p => { if (controls(p.id)) movePlayer(p, inputs[p.id], dt); else remoteTick(p, dt); fire(p, dt); });
      updateBoss(S.boss, dt); stepBullets(dt, true); updateShots(dt); updateLedges(dt); hazards(dt); revives();
      break;
    case 'ko':
      S.boss.deathT += dt; S.boss.anim += dt; updateLedges(dt);
      ps.forEach(p => { if (controls(p.id)) movePlayer(p, inputs[p.id], dt); else remoteTick(p, dt); });
      if (S.boss.deathT > 0.2 && Math.random() < 0.3) { const d = bossDef(); fx('splat', S.boss.x + (Math.random() - 0.5) * d.bw, G - Math.random() * d.bh); }
      if (S.stT > 3.2) { S.st = 'win'; S.stT = 0; }
      break;
    case 'story': S.story.t += dt; if (S.story.t > 4.2) storyNext(); break;
    case 'rintro': if (S.stT > 3.2) { S.st = 'run'; S.stT = 0; } break;
    case 'run': RN.update(dt, inputs); break;
    case 'pintro': if (S.stT > 2.4) { S.st = 'puzzle'; S.stT = 0; PZ.enterSeg(); } break;
    case 'puzzle': S.stats.time += dt; PZ.update(dt, inputs); updateLedges(dt); break;
    case 'pturn': ps.forEach(p => remoteTick(p, dt)); if (S.stT > 1.6) { S.st = 'puzzle'; S.stT = 0; PZ.enterSeg(); } break;
  }
}
// Smooth the partner's reported position on the host.
function remoteTick(p, dt) { p.anim += dt; p.shootT = Math.max(0, p.shootT - dt); if (p.tx !== undefined) { p.x += (p.tx - p.x) * Math.min(1, dt * 18); p.y += (p.ty - p.y) * Math.min(1, dt * 18); } }

// Taps on shared cards (ready / next / retry) from either phone.
function cardAction(who, act) {
  if (!isAuth()) { NET.send('ev', ['act', act]); return; }
  if (act === 'ready' && S.st === 'howto') { if (MODE === 'local') S.ready = [true, true]; else S.ready[who] = true; sfx('ui'); if (S.ready[0] && S.ready[1]) startStage((S.startWorld || 0) * 3); }
  else if (act === 'story' && S.st === 'story' && S.story.t > 0.4) storyNext();
  else if (act === 'next' && (S.st === 'win' || S.st === 'pdone' || S.st === 'rdone')) { sfx('ui'); if (S.stage + 1 >= STAGES.length) { S.st = 'end'; S.stT = 0; MUS.start('title'); saveProgress(); } else startStage(S.stage + 1); }
  else if (act === 'retry' && S.st === 'lose') { sfx('ui'); startStage(S.stage); }
  else if (act === 'pause') { S.paused = !S.paused; }
  else if (act === 'world' && S.st === 'howto') { S.startWorld = ((S.startWorld || 0) + 1) % (unlockedWorlds()); sfx('ui'); }
  else if (act === 'mg') { /* handled by net layer */ }
}
function storyNext() { S.story.line++; S.story.t = 0; if (S.story.line >= STORY[S.story.k].length) startStage(S.stage, true); }
function unlockedWorlds() { try { return Math.min(3, (JSON.parse(localStorage.getItem('inktrouble') || '{}').world || 0) + 1); } catch (e) { return 1; } }
function saveProgress() {
  try { const sv = JSON.parse(localStorage.getItem('inktrouble') || '{}'); sv.world = Math.max(sv.world || 0, STAGES[S.stage].w + (S.st === 'end' ? 1 : 0)); localStorage.setItem('inktrouble', JSON.stringify(sv)); } catch (e) { }
}
