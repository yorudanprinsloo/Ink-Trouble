// Ink Trouble — co-op puzzle rooms. Players take turns: one solves their part while the other
// waits with the pocket phone, then the turn passes back. The last room needs both at once.
'use strict';
const PIT_Y = G + 90;
const LV = {
  nibClimb(d) {
    if (d === 3) return { who: 0, title: 'NIB: CLIMB THE GEAR TOWER, MIND THE SPIKY COGS',
      solids: [{ x: 250, y: G - 90, w: 100, h: 90 }, { x: 900, y: 130, w: 200, h: 22, shelf: 1 }, { x: 560, y: 300, w: 70, h: 22, spiky: 1 }, { x: 720, y: 220, w: 60, h: 22, spiky: 1 }],
      spikes: [{ x: 380, w: WW - 380 }], pits: [], walls: [], blobs: [],
      stars: [[300, G - 160], [520, 250], [820, 150]], goal: { x: 1010, y: 130, kind: 'lever' }, starts: [{ x: 170, y: G }, { x: 60, y: G }] };
    const shelfY = d === 1 ? 190 : 150;
    return { who: 0, title: 'NIB: DRAW LEDGES AND CLIMB TO THE LEVER',
      solids: [{ x: 280, y: G - 80, w: 110, h: 80 }, { x: 860, y: shelfY, w: 240, h: 22, shelf: 1 }].concat(d === 2 ? [{ x: 600, y: 250, w: 70, h: 22, spiky: 1 }] : []),
      spikes: [{ x: d === 1 ? 480 : 430, w: WW - (d === 1 ? 480 : 430) }], pits: [], walls: [], blobs: [],
      stars: d === 1 ? [[330, G - 150], [560, 290], [760, 200]] : [[330, G - 150], [520, 300], [740, 170]], goal: { x: 990, y: shelfY, kind: 'lever' }, starts: [{ x: 170, y: G }, { x: 60, y: G }] };
  },
  smudgeMaze(d) {
    if (d === 3) return { who: 1, title: 'SMUDGE: RUB THROUGH THE GEARWORKS, WATCH THE BLOBS', wallTime: 3,
      solids: [{ x: 430, y: G - 70, w: 60, h: 70, inky: 1 }, { x: 800, y: G - 70, w: 60, h: 70, inky: 1 }], spikes: [], pits: [],
      walls: [{ id: 'w0', x: 330, y: 110, w: 26, h: G - 110 }, { id: 'w1', x: 560, y: 110, w: 26, h: G - 110 }, { id: 'w2', x: 700, y: 110, w: 26, h: G - 110 }, { id: 'w3', x: 930, y: 110, w: 26, h: G - 110 }],
      blobs: [{ id: 'b0', x1: 600, x2: 690, y: G - 22, sp: 2.4, ax: 'x' }, { id: 'b1', x1: 860, x2: 920, y: G - 22, sp: 2.8, ax: 'x' }, { id: 'b2', x1: G - 170, x2: G - 22, x: 380, sp: 2, ax: 'y' }],
      stars: [[460, G - 110], [640, G - 30], [830, G - 110]], goal: { x: 1040, y: G, kind: 'button' }, starts: [{ x: 60, y: G }, { x: 170, y: G }] };
    const walls = [{ id: 'w0', x: 330, y: 110, w: 26, h: G - 110 }, { id: 'w1', x: 620, y: 110, w: 26, h: G - 110 }, { id: 'w2', x: 900, y: 110, w: 26, h: G - 110 }];
    if (d === 2) walls.push({ id: 'w3', x: 470, y: 110, w: 26, h: G - 110 });
    return { who: 1, title: 'SMUDGE: DASH TO RUB OUT THE PENCIL WALLS', wallTime: d === 1 ? 5 : 3.5,
      solids: [{ x: d === 1 ? 450 : 760, y: G - 70, w: 60, h: 70, inky: 1 }], spikes: [], pits: [], walls,
      blobs: d === 1 ? [{ id: 'b0', x1: 680, x2: 860, y: G - 22, sp: 1.3, ax: 'x' }] : [{ id: 'b0', x1: 650, x2: 880, y: G - 22, sp: 1.6, ax: 'x' }, { id: 'b1', x1: 520, x2: 600, y: G - 22, sp: 2.2, ax: 'x' }],
      stars: d === 1 ? [[480, G - 110], [760, G - 30], [960, G - 30]] : [[400, G - 30], [690, G - 30], [790, G - 110]], goal: { x: 1030, y: G, kind: 'button' }, starts: [{ x: 60, y: G }, { x: 170, y: G }] };
  },
  nibBridge(d) {
    if (d === 3) return { who: 0, title: 'NIB: TWO PITS AND A PILLAR. BRIDGE, HOP, BRIDGE!',
      solids: [{ x: 600, y: G - 120, w: 70, h: 120 }, { x: 760, y: 150, w: 70, h: 22, spiky: 1 }], spikes: [], pits: [{ x1: 280, x2: 600 }, { x1: 670, x2: 930 }], walls: [], blobs: [],
      stars: [[420, G - 120], [635, G - 190], [820, G - 80]], goal: { x: 1010, y: G, kind: 'lever' }, starts: [{ x: 170, y: G }, { x: 60, y: G }] };
    const x2 = d === 1 ? 820 : 910;
    return { who: 0, title: 'NIB: JUMP, THEN TAP LEDGE TO BRIDGE THE PIT',
      solids: d === 2 ? [{ x: 560, y: 150, w: 70, h: 22, spiky: 1 }] : [], spikes: [], pits: [{ x1: 300, x2 }], walls: [], blobs: [],
      stars: d === 1 ? [[420, G - 90], [600, G - 200], [780, G - 110]] : [[430, G - 90], [640, G - 190], [850, G - 120]], goal: { x: 1000, y: G, kind: 'lever' }, starts: [{ x: 170, y: G }, { x: 60, y: G }] };
  },
  smudgeRush(d) {
    if (d === 3) return { who: 1, title: 'SMUDGE: THE GEARS ARE SPINNING FAST. DASH, DASH, DASH!', wallTime: 1.6,
      solids: [], spikes: [], pits: [], walls: [250, 380, 510, 640, 770, 900].map((x, i) => ({ id: 'w' + i, x, y: 110, w: 26, h: G - 110 })),
      blobs: [{ id: 'b0', x1: G - 170, x2: G - 22, x: 445, sp: 2.4, ax: 'y' }, { id: 'b1', x1: G - 170, x2: G - 22, x: 705, sp: 2.9, ax: 'y' }],
      stars: [[315, G - 30], [575, G - 30], [835, G - 120]], goal: { x: 1040, y: G, kind: 'button' }, starts: [{ x: 60, y: G }, { x: 160, y: G }] };
    const xs = d === 1 ? [300, 450, 600, 750] : [280, 420, 560, 700, 840];
    return { who: 1, title: 'SMUDGE: KEEP DASHING, THE WALLS COME BACK FAST!', wallTime: d === 1 ? 2.4 : 1.8,
      solids: [], spikes: [], pits: [], walls: xs.map((x, i) => ({ id: 'w' + i, x, y: 110, w: 26, h: G - 110 })),
      blobs: d === 1 ? [{ id: 'b0', x1: G - 170, x2: G - 22, x: 525, sp: 1.8, ax: 'y' }] : [{ id: 'b0', x1: G - 170, x2: G - 22, x: 490, sp: 2, ax: 'y' }, { id: 'b1', x1: G - 170, x2: G - 22, x: 770, sp: 2.4, ax: 'y' }],
      stars: d === 1 ? [[375, G - 30], [675, G - 30], [825, G - 120]] : [[350, G - 30], [630, G - 30], [910, G - 30]], goal: { x: 1040, y: G, kind: 'button' }, starts: [{ x: 60, y: G }, { x: 170, y: G }] };
  },
  finale(d) {
    const nibLeft = d !== 2, shelfX = nibLeft ? 70 : WW - 270, plateX = nibLeft ? 970 : 130;
    const walls = nibLeft ? [{ id: 'w0', x: plateX - 90, y: 110, w: 26, h: G - 110 }] : [{ id: 'w0', x: plateX + 64, y: 110, w: 26, h: G - 110 }];
    if (d >= 2) walls.push({ id: 'w1', x: nibLeft ? plateX - 160 : plateX + 134, y: 110, w: 26, h: G - 110 });
    return { who: 2, title: 'TOGETHER: BOTH PLATES AT ONCE OPENS THE DOOR', wallTime: d === 1 ? 4 : d === 2 ? 3 : 2.4,
      solids: [{ x: shelfX, y: d === 3 ? 160 : 200, w: 200, h: 22, shelf: 1 }], spikes: [], pits: [], walls, blobs: [],
      plates: [{ x: shelfX + 100, y: d === 3 ? 160 : 200, who: 0 }, { x: plateX, y: G, who: 1 }], door: { x: 550 },
      stars: [], goal: null, starts: [{ x: 470, y: G }, { x: 630, y: G }] };
  }
};
const PUZZLES = [
  { name: 'THE DESK DRAWER', segs: [['nibClimb', 1], ['smudgeMaze', 1], ['nibBridge', 1], ['smudgeRush', 1], ['finale', 1]] },
  { name: 'THE RECORD SHELF', segs: [['smudgeMaze', 2], ['nibBridge', 2], ['smudgeRush', 2], ['nibClimb', 2], ['finale', 2]] },
  { name: 'THE GEARWORKS', segs: [['nibClimb', 3], ['smudgeMaze', 3], ['nibBridge', 3], ['smudgeRush', 3], ['finale', 3]] }
];

const PZ = {
  cache: null, cacheKey: '',
  start(pi) {
    S.pz = { pi, seg: 0, t: 0, wt: {}, got: {}, door: 0, plates: [0, 0], inDoor: [0, 0], oops: [0, 0], pulled: 0 };
  },
  def() {
    const key = S.pz.pi + ':' + S.pz.seg;
    if (key !== this.cacheKey) { const [fn, d] = PUZZLES[S.pz.pi].segs[S.pz.seg]; this.cache = LV[fn](d); this.cacheKey = key; }
    return this.cache;
  },
  active(i) { const w = this.def().who; return w === 2 || w === i; },
  enterSeg() {
    const D = this.def(); S.ledges = []; pendingLedges = []; S.pz.wt = {}; S.pz.got = {}; S.pz.pulled = 0;
    S.players.forEach((p, i) => {
      Object.assign(p, mkPlayer(i), { x: D.starts[i].x, y: D.starts[i].y, hp: 3, waiting: !this.active(i), face: 1 });
      if (p.waiting) { p.x = i === 0 ? 50 : 50; p.face = 1; }
    });
    banner(D.title, 3.2); EPOCH++;
  },
  wallUp(w) { return !(S.pz.wt[w.id] > 0); },
  solids() {
    const D = this.def(), out = D.solids.slice();
    for (const w of D.walls) if (this.wallUp(w)) out.push(Object.assign({ erasable: true }, w));
    return out;
  },
  floorAt(x) { for (const p of this.def().pits) if (x > p.x1 && x < p.x2) return false; return true; },
  blobPos(b) {
    const k = 0.5 + 0.5 * Math.sin(S.pz.t * b.sp + b.id.length);
    return b.ax === 'x' ? { x: b.x1 + (b.x2 - b.x1) * k, y: b.y } : { x: b.x, y: b.x1 + (b.x2 - b.x1) * k };
  },
  eraseWall(id) {
    if (S.pz.wt[id] > 0) return;
    const D = this.def(); S.pz.wt[id] = id[0] === 'b' ? 3 : (D.wallTime || 4);
    const w = D.walls.find(q => q.id === id) || D.blobs.find(q => q.id === id);
    if (w) { const pos = id[0] === 'b' ? this.blobPos(w) : { x: w.x + 13, y: G - 140 }; spawnFx('erase', pos.x, pos.y); spawnFx('crumbs', pos.x, pos.y); }
    SFX.play('erase');
    if (MODE === 'client') NET.send('ev', ['erase', id, S.pz.seg]);
  },
  // Hazards and goal for a player simulated on this phone.
  checkLocal(p) {
    const D = this.def();
    let oops = p.y > PIT_Y;
    for (const s of D.spikes) if (p.onG && p.y >= G - 2 && p.x > s.x - 4 && p.x < s.x + s.w + 4) oops = true;
    for (const s of D.solids) if (s.spiky && p.x + 12 > s.x && p.x - 12 < s.x + s.w && p.y > s.y - 6 && p.y - 50 < s.y + s.h + 10) oops = true;
    for (const b of D.blobs) {
      if (S.pz.wt[b.id] > 0) continue;
      const bp = this.blobPos(b);
      if (dist(bp.x, bp.y, p.x, p.y - 25) < 40) { if (p.id === 1 && p.dashT > 0) this.eraseWall(b.id); else oops = true; }
    }
    if (oops) {
      spawnFx('text', p.x, Math.min(p.y, G) - 60, 'OOPS!'); SFX.play('oops');
      Object.assign(p, { x: D.starts[p.id].x, y: D.starts[p.id].y, vx: 0, vy: 0, dashT: 0 });
      if (MODE === 'client') NET.send('ev', ['oops']); else S.pz.oops[p.id]++;
    }
    D.stars.forEach((st, i) => {
      if (S.pz.got['s' + i] || dist(p.x, p.y - 25, st[0], st[1]) > 34) return;
      S.pz.got['s' + i] = 1; SFX.play('coin'); spawnFx('text', st[0], st[1] - 30, '\u2605 ' + this.starCount() + '/' + D.stars.length);
      if (MODE === 'client') NET.send('ev', ['star', 's' + i, S.pz.seg]);
      if (this.starCount() === D.stars.length) { SFX.play('exposed'); banner(D.goal.kind === 'lever' ? 'ALL STARS! NOW PULL THE LEVER!' : 'ALL STARS! NOW PRESS THE BUTTON!', 2); }
    });
    if (D.goal && !S.pz.pulled && this.unlocked() && Math.abs(p.x - D.goal.x) < 40 && p.y > D.goal.y - 90 && p.y <= D.goal.y + 4) {
      if (MODE === 'client') { NET.send('ev', ['goal', S.pz.seg]); S.pz.pulled = 1; } else this.goal();
    }
  },
  starCount() { return Object.keys(S.pz.got || {}).length; },
  unlocked() { return this.starCount() >= this.def().stars.length; },
  goal() {
    if (S.pz.pulled && S.st !== 'puzzle') return;
    S.pz.pulled = 1; sfx('lever');
    fx('text', this.def().goal.x, this.def().goal.y - 70, this.def().goal.kind === 'lever' ? 'CLUNK!' : 'DING!');
    this.nextSeg();
  },
  nextSeg() {
    if (S.pz.seg + 1 >= PUZZLES[S.pz.pi].segs.length) { S.st = 'pdone'; S.stT = 0; sfx('ko'); return; }
    S.pz.seg++; S.st = 'pturn'; S.stT = 0; sfx('turn');
  },
  // Runs on every phone for the players it controls.
  localPlayers(dt, inputs) {
    for (const p of S.players) {
      if (!controls(p.id)) continue;
      if (p.waiting || S.pz.inDoor[p.id]) { p.anim += dt; continue; }
      movePlayer(p, inputs[p.id] || {}, dt); this.checkLocal(p);
    }
  },
  // Authoritative update (host / one phone).
  update(dt, inputs) {
    const D = this.def(); S.pz.t += dt;
    for (const id in S.pz.wt) if (S.pz.wt[id] > 0) {
      S.pz.wt[id] -= dt;
      if (S.pz.wt[id] <= 0) {
        const w = D.walls.find(q => q.id === id);
        if (w && S.players.some(p => !p.waiting && overlap(p, w))) S.pz.wt[id] = 0.15; // don't re-sketch on top of someone
        else if (w) spawnFx('sketch', w.x + 13, G - 150);
      }
    }
    this.localPlayers(dt, inputs);
    S.players.forEach(p => { if (!controls(p.id)) remoteTick(p, dt); });
    if (D.plates) {
      S.pz.plates = D.plates.map(pl => S.players.some(p => !S.pz.inDoor[p.id] && p.onG && Math.abs(p.x - pl.x) < 34 && Math.abs(p.y - pl.y) < 4) ? 1 : 0);
      if (!S.pz.door && S.pz.plates[0] && S.pz.plates[1]) { S.pz.door = 1; sfx('door'); banner('THE DOOR IS OPEN! BOTH OF YOU, GO IN!', 2.6); }
      if (S.pz.door) S.players.forEach(p => { if (!S.pz.inDoor[p.id] && p.onG && Math.abs(p.x - D.door.x) < 30 && p.y >= G - 2) { S.pz.inDoor[p.id] = 1; sfx('lever'); fx('text', D.door.x, G - 130, 'IN!'); } });
      if (S.pz.inDoor[0] && S.pz.inDoor[1]) { S.st = 'pdone'; S.stT = 0; sfx('ko'); }
    }
  },
  draw() {
    const D = this.def(), t = S.pz.t;
    // pits
    for (const p of D.pits) {
      cx.fillStyle = COL.ink; cx.fillRect(p.x1, G - 2, p.x2 - p.x1, WH - G + 4);
      cx.fillStyle = COL.navy; for (let x = p.x1 + 10; x < p.x2; x += 34) { cx.beginPath(); cx.ellipse(x, G + 30 + Math.sin(t * 3 + x) * 4, 14, 5, 0, 0, 7); cx.fill(); }
    }
    // spikes = pencils pointing up
    for (const s of D.spikes) for (let x = s.x + 10; x < s.x + s.w; x += 22) {
      polyS([[x - 8, G], [x - 8, G - 16], [x, G - 30], [x + 8, G - 16], [x + 8, G]], x, 0.5); ink(COL.gold, 2.5);
      cx.fillStyle = COL.ink; cx.beginPath(); cx.moveTo(x - 3, G - 24); cx.lineTo(x, G - 30); cx.lineTo(x + 3, G - 24); cx.fill();
    }
    // solids
    for (const s of D.solids) {
      polyS([[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]], s.x + s.y, 1);
      ink(s.inky ? COL.navy : COL.brown, 3.5);
      if (!s.inky && s.h > 30) { cx.save(); cx.globalAlpha = 0.3; for (let y = s.y + 14; y < s.y + s.h; y += 16) line(s.x + 6, y, s.x + s.w - 6, y, 2, COL.brownD); cx.restore(); }
      if (s.spiky) for (let x = s.x + 8; x < s.x + s.w; x += 16) { cx.beginPath(); cx.moveTo(x - 6, s.y); cx.lineTo(x, s.y - 14); cx.lineTo(x + 6, s.y); ink(COL.greyL, 2); cx.beginPath(); cx.moveTo(x - 6, s.y + s.h); cx.lineTo(x, s.y + s.h + 14); cx.lineTo(x + 6, s.y + s.h); ink(COL.greyL, 2); }
    }
    // pencil walls (rub-out-able)
    for (const w of D.walls) {
      const up = this.wallUp(w);
      cx.save();
      if (up) {
        cx.globalAlpha = 0.9; cx.fillStyle = 'rgba(138,132,118,0.35)'; cx.fillRect(w.x, w.y, w.w, w.h);
        cx.strokeStyle = COL.grey; cx.lineWidth = 2; cx.beginPath();
        for (let y = w.y; y < w.y + w.h; y += 9) { cx.moveTo(w.x, y + J(y, 1.5)); cx.lineTo(w.x + w.w, y + 12 + J(y + 5, 1.5)); }
        cx.stroke(); cx.lineWidth = 3; cx.strokeRect(w.x + J(w.x, 1), w.y, w.w, w.h);
      } else {
        cx.globalAlpha = 0.35; cx.setLineDash([6, 8]); cx.strokeStyle = COL.grey; cx.lineWidth = 2; cx.strokeRect(w.x, w.y, w.w, w.h);
        const k = clamp(S.pz.wt[w.id] / (D.wallTime || 4), 0, 1); cx.setLineDash([]); cx.globalAlpha = 0.6; cx.fillStyle = COL.grey; cx.fillRect(w.x, w.y + w.h * k, w.w, 4);
      }
      cx.restore();
    }
    // pink blobs
    for (const b of D.blobs) {
      if (S.pz.wt[b.id] > 0) continue;
      const p = this.blobPos(b), sq = 1 + Math.sin(t * 10) * 0.08;
      ell(p.x, p.y, 22 * sq, 20 / sq, 600 + p.x * 0.01, 1.2); ink(COL.pink, 3);
      eye(p.x - 7, p.y - 4, 5, 6, -1, 0, false, 601); eye(p.x + 7, p.y - 4, 5, 6, -1, 0, false, 602);
    }
    // stars
    D.stars.forEach((st, i) => { if (!S.pz.got['s' + i]) star(st[0], st[1] + Math.sin(t * 4 + i) * 4, 13, 5, t * 1.5, COL.gold); });
    // goal
    if (D.goal) {
      const g = D.goal;
      if (g.kind === 'lever') {
        polyS([[g.x - 20, g.y], [g.x - 16, g.y - 16], [g.x + 16, g.y - 16], [g.x + 20, g.y]], 610, 0.6); ink(COL.brownD, 3);
        const a = S.pz.pulled ? 0.7 : -0.7 + Math.sin(t * 4) * 0.08;
        line(g.x, g.y - 14, g.x + Math.sin(a) * 42, g.y - 14 - Math.cos(a) * 42, 5);
        ell(g.x + Math.sin(a) * 44, g.y - 14 - Math.cos(a) * 44, 9, 9, 611, 0.5); ink(COL.red, 3);
      } else {
        polyS([[g.x - 26, g.y], [g.x - 22, g.y - 12], [g.x + 22, g.y - 12], [g.x + 26, g.y]], 612, 0.6); ink(COL.grey, 3);
        ell(g.x, g.y - 14 + (S.pz.pulled ? 6 : 0), 18, 9, 613, 0.6); ink(COL.red, 3);
      }
      if (!this.unlocked()) { text('\u2605 ' + this.starCount() + '/' + D.stars.length, g.x, g.y - 84, 20, { col: COL.gold }); }
      else if (!S.pz.pulled) { const bob = Math.sin(t * 5) * 5; cx.beginPath(); cx.moveTo(g.x - 10, g.y - 92 + bob); cx.lineTo(g.x + 10, g.y - 92 + bob); cx.lineTo(g.x, g.y - 76 + bob); cx.closePath(); ink(COL.gold, 2.5); }
    }
    if (D.plates) {
      D.plates.forEach((pl, i) => {
        const on = S.pz.plates[i];
        polyS([[pl.x - 32, pl.y], [pl.x - 28, pl.y - (on ? 3 : 9)], [pl.x + 28, pl.y - (on ? 3 : 9)], [pl.x + 32, pl.y]], 620 + i, 0.6); ink(on ? COL.gold : COL.greyL, 3);
        text(NAMES[pl.who], pl.x, pl.y + 16, 12, { col: COL.cream, lw: 3 });
      });
      const dx = D.door.x, open = S.pz.door;
      cx.beginPath(); cx.moveTo(dx - 36, G); cx.lineTo(dx - 36, G - 100); cx.quadraticCurveTo(dx, G - 140, dx + 36, G - 100); cx.lineTo(dx + 36, G); cx.closePath();
      ink(open ? COL.ink : COL.brown, 4);
      if (!open) { line(dx, G - 118, dx, G, 2, COL.brownD); ell(dx + 22, G - 50, 4, 4, 630, 0.3); ink(COL.gold, 2); }
      else { cx.save(); cx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.2; star(dx, G - 70, 12, 5, t, COL.gold); cx.restore(); }
    }
  }
};
