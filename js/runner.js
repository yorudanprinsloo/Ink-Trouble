// Ink Trouble — co-op chase missions: a 3-lane runner seen from behind, with the Big Blot
// chasing you. Some obstacles are team jobs: Smudge must ERASE pencil walls for both of you,
// and Nib must draw a LEDGE bridge over ink pits for both of you. Lives are shared.
'use strict';
// Hand-made courses. Each row is three lanes (left, middle, right):
// B = book stack (dodge), R = ruler (jump), P = pink blob (dodge, or Smudge erases it),
// * = star, ^ = high star (jump), . = empty. WALL = Smudge must ERASE. GAP = Nib must LEDGE.
const RUNS = [
  { name: "ESCAPE FROM OL' BLOTTO", sp0: 15, sp1: 23, sky: COL.paper, ground: '#a47a4c', chaser: 'blot', course: [
    '.*.', 'B..', '...', '..B', '...', '.B.', '*.*', 'B.B', '.*.',
    'R..', '..R', '.R.', 'RRR', '.^.', 'RRR', '*.*',
    '...', 'WALL', '.*.', 'B.B', '.*.', 'B..', '..B',
    '...', 'GAP', '*.*', '.B.', 'B*B',
    'B.R', 'R.B', '.B.', '*R*', 'B.B', '.^.', 'RRR',
    'WALL', '...', 'BB.', '.BB', 'B.B', '*R*',
    'GAP', 'RRR', '^.^', 'B*B', '..B', 'B..', '.B.',
    'WALL', 'R.R', '*.*', 'GAP', '*^*', '.B.', 'RRR', 'BB*', '*BB', 'WALL', 'GAP', '***'] },
  { name: 'ESCAPE FROM CRANKWORTH', sp0: 17, sp1: 26, sky: '#e5d7b4', ground: '#8f6a45', chaser: 'horn', course: [
    '.*.', 'P..', '..P', '.P.', '*P*', 'B.P', 'P.B', 'RRR', '.^.',
    '...', 'WALL', 'P.P', '.*.', 'BPB',
    '...', 'GAP', 'R.R', '.^.', 'PRP', 'B.B', '*.*',
    'WALL', 'BBP', 'PBB', 'RRR', 'P*P', 'GAP', 'B.R', 'RPR', '.B.',
    'WALL', '.*.', 'GAP', 'BPB', 'RRR', '^P^', 'PB.', '.BP', 'B.B',
    'WALL', 'PRP', 'GAP', 'R.R', 'BPB', '*R*', 'P.P', 'BB.', '.PB',
    'GAP', 'WALL', 'RRR', 'BPB', '.^.', 'WALL', 'GAP', '***'] },
  { name: 'ESCAPE FROM OLD TICK-TOCK', sp0: 19, sp1: 30, sky: '#c9bd9c', ground: '#6e5236', chaser: 'clock', course: [
    '.*.', 'B.P', 'P.B', 'RRR', '.^.', 'BPB', 'R.R', '*P*',
    'WALL', 'GAP', '.*.', 'BB.', '.BB', 'RRR',
    'P.P', 'B*B', 'GAP', 'WALL', 'RPR', '^.^', 'BPB', 'B.R', 'R.B',
    'WALL', 'BBP', 'GAP', 'PBB', 'RRR', 'P^P', 'B.B',
    'GAP', 'WALL', 'GAP', '.*.', 'BPB', 'RRR', 'PB.', '.BP', 'R.R',
    'WALL', 'GAP', 'WALL', 'RRR', 'B*B', 'PRP', 'BPB', '^R^',
    'GAP', 'WALL', 'BPB', 'RRR', 'WALL', 'GAP', 'WALL', '***'] }
];
const RN = {
  HZ: 160, NEAR: 466, CAMD: 8, LW: 205,
  proj(lane, z) { const k = this.CAMD / (Math.max(-6, z) + this.CAMD); return { x: WW / 2 + lane * this.LW * k, y: this.HZ + (this.NEAR - this.HZ) * k, k }; },
  start(i) {
    S.rn = { i, dist: 0, sp: RUNS[i].sp0, obs: [], lives: 6, stars: 0, t: 0, next: 30, row: 0, wave: 0, seq: 0, endAt: 0 };
    S.players.forEach((p, k) => { Object.assign(p, mkPlayer(k), { rl: k ? 1 : -1, rx: k ? 1 : -1, rh: 0, rvy: 0 }); });
    EPOCH++;
  },
  // ---------- each phone: its own runner ----------
  local(p, inp, dt) {
    p.anim += dt; p.skillCd = Math.max(0, p.skillCd - dt); p.dashT = Math.max(0, p.dashT - dt);
    if (MODE !== 'host' || controls(p.id)) p.inv = Math.max(0, p.inv - dt);
    if (inp.lc) { const nl = clamp(p.rl + inp.lc, -1, 1); if (nl !== p.rl) { p.rl = nl; SFX.play('dash'); } }
    p.rx = approach(p.rx, p.rl, 9 * dt);
    if ((inp.jp || inp.up) && p.rh <= 0) { p.rvy = 620; SFX.play('jump', p.id); }
    p.rvy -= 1900 * dt; p.rh = Math.max(0, p.rh + p.rvy * dt); if (p.rh <= 0) p.rvy = Math.max(0, p.rvy);
    if (inp.sp && p.skillCd <= 0) {
      p.skillCd = 0.45; if (p.id === 1) p.dashT = 0.3;
      SFX.play(p.id ? 'dash' : 'ledge');
      if (MODE === 'client') NET.send('ev', ['rsk', p.rl]); else this.skill(p.id, p.rl);
    }
  },
  // ---------- authoritative ----------
  skill(id, lane) {
    const R = S.rn;
    for (const o of R.obs) {
      if (o.done) continue;
      if (id === 1 && o.type === 'wall' && o.z > -1 && o.z < 11) { o.done = 1; sfx('plate'); fx('text', WW / 2, 210, 'RUBBED OUT!'); }
      if (id === 1 && o.type === 'blob' && o.lane === lane && o.z > -0.5 && o.z < 8) { o.done = 1; sfx('erase'); }
      if (id === 0 && o.type === 'gap' && o.z > -1 && o.z < 11) { o.done = 1; sfx('ledge'); fx('text', WW / 2, 210, 'INK BRIDGE!'); }
    }
  },
  spawnRow(z) {
    const R = S.rn, course = RUNS[R.i].course, row = course[R.row++];
    if (row === 'WALL' || row === 'GAP') { R.obs.push({ id: R.seq++, type: row.toLowerCase(), lane: 0, z, len: row === 'GAP' ? 3.2 : 0 }); return R.sp * 1.25; }
    for (let l = 0; l < 3; l++) {
      const ch = row[l], lane = l - 1;
      const type = { B: 'block', R: 'ruler', P: 'blob', '*': 'star', '^': 'star' }[ch];
      if (type) R.obs.push({ id: R.seq++, type, lane, z, h: ch === '^' ? 70 : 0 });
    }
    return R.sp * 0.8;
  },
  progress() { const R = S.rn; return Math.min(1, R.row / RUNS[R.i].course.length); },
  hit(p, why) {
    if (p.inv > 0) return;
    p.inv = 1.4; S.rn.lives--; S.rn.wave = 1; S.stats.hits[p.id]++;
    sfx('hurt'); shake(7);
    const q = this.proj(p.rx, 0); fx('pow', q.x, q.y - 120);
    if (S.rn.lives <= 0) { S.st = 'lose'; S.stT = 0; sfx('lose'); }
  },
  update(dt, inputs) {
    const R = S.rn, def = RUNS[R.i];
    R.t += dt; S.stats.time += dt;
    S.players.forEach(p => { if (controls(p.id)) this.local(p, inputs[p.id], dt); else { p.anim += dt; if (p.trx !== undefined) { p.rx += (p.trx - p.rx) * Math.min(1, dt * 15); p.rh += (p.trh - p.rh) * Math.min(1, dt * 15); } } });
    R.sp = def.sp0 + (def.sp1 - def.sp0) * this.progress();
    const dz = R.sp * dt; R.dist += dz; R.wave = Math.max(0, R.wave - dt * 0.35);
    R.next -= dz;
    if (R.next <= 0 && R.row < def.course.length) { R.next = this.spawnRow(70); if (R.row >= def.course.length) R.endAt = R.dist + 74; }
    for (let i = R.obs.length - 1; i >= 0; i--) {
      const o = R.obs[i], pz = o.z; o.z -= dz;
      const crossed = pz > 0.35 && o.z <= 0.35;
      if (o.type === 'gap') { // standing over an un-bridged pit = fall
        if (!o.done && o.z < 0.35 && o.z + o.len > -0.35) S.players.forEach(p => { if (p.rh < 4 && !o.fell) { o.fell = 1; this.hit(p, 'gap'); this.hit(S.players[1 - p.id], 'gap'); fx('text', WW / 2, 230, 'NIB: LEDGE NEXT TIME!'); } });
      } else if (crossed && !o.done) {
        if (o.type === 'wall') { S.players.forEach(p => this.hit(p, 'wall')); fx('text', WW / 2, 230, 'SMUDGE: ERASE NEXT TIME!'); o.done = 1; }
        else S.players.forEach(p => {
          if (Math.abs(p.rx - o.lane) > 0.5 || o.got) return;
          if (o.type === 'star') { if (Math.abs(p.rh - o.h) < 55) { o.got = 1; R.stars++; SFX.play('coin'); if (MODE === 'host') outEvents.push(['sfx', 'coin']); } }
          else if (o.type === 'ruler') { if (p.rh < 30) this.hit(p, 'ruler'); }
          else if (o.type === 'blob') { if (!(p.id === 1 && p.dashT > 0)) this.hit(p, 'blob'); else { o.done = 1; sfx('erase'); } }
          else if (o.type === 'block') this.hit(p, 'block');
        });
      }
      if (o.z < -4) R.obs.splice(i, 1);
    }
    if (R.endAt && R.dist >= R.endAt && S.st === 'run') { S.st = 'rdone'; S.stT = 0; sfx('ko'); }
  },
  // client between snapshots
  clientStep(dt, inputs) {
    const R = S.rn; if (!R) return;
    this.local(S.players[ME], inputs[ME], dt);
    S.players.forEach(p => { if (p.id !== ME) { p.anim += dt; if (p.trx !== undefined) { p.rx += (p.trx - p.rx) * Math.min(1, dt * 15); p.rh += (p.trh - p.rh) * Math.min(1, dt * 15); } } });
    const dz = R.sp * dt; R.dist += dz; for (const o of R.obs) o.z -= dz; R.wave = Math.max(0, R.wave - dt * 0.35); R.t += dt;
  },
  // ---------- drawing ----------
  draw() {
    const R = S.rn, def = RUNS[R.i], night = R.i === 2;
    // sky
    cx.fillStyle = def.sky; cx.fillRect(0, 0, WW, this.HZ + 2);
    if (night) { ell(880, 70, 30, 30, 1, 1); ink(COL.cream, 3); }
    else { cx.save(); cx.globalAlpha = 0.2; for (let i = 0; i < 9; i++) line(WW / 2, this.HZ, WW / 2 + (i - 4) * 260, -40, 22, COL.cream); cx.restore(); }
    // far hills
    cx.save(); cx.globalAlpha = 0.35; cx.beginPath(); cx.moveTo(0, this.HZ);
    for (let x = 0; x <= WW; x += 40) cx.lineTo(x, this.HZ - 20 - Math.sin(x * 0.01 + 1) * 14 - Math.sin(x * 0.033) * 6);
    cx.lineTo(WW, this.HZ); cx.closePath(); ink(COL.paper3, 2); cx.restore();
    // ground
    cx.fillStyle = def.ground; cx.fillRect(0, this.HZ, WW, WH - this.HZ);
    // road with moving stripes
    const off = R.dist % 4;
    for (let z = 70 - off; z > -6; z -= 4) {
      const a = this.proj(-1.6, z), b = this.proj(1.6, z), c = this.proj(1.6, z - 2), d = this.proj(-1.6, z - 2);
      cx.fillStyle = (Math.floor((R.dist + z) / 4) % 2) ? COL.paper : COL.paper2;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.lineTo(c.x, c.y); cx.lineTo(d.x, d.y); cx.closePath(); cx.fill();
      const e = this.proj(-1.6, z - 2), f = this.proj(1.6, z - 2), g = this.proj(1.6, z - 4), h = this.proj(-1.6, z - 4);
      cx.fillStyle = (Math.floor((R.dist + z) / 4) % 2) ? COL.paper2 : COL.paper;
      cx.beginPath(); cx.moveTo(e.x, e.y); cx.lineTo(f.x, f.y); cx.lineTo(g.x, g.y); cx.lineTo(h.x, h.y); cx.closePath(); cx.fill();
    }
    // road edges and dashed lane lines
    [-1.6, 1.6].forEach(l => { const a = this.proj(l, 70), b = this.proj(l, -6); line(a.x, a.y, b.x, b.y, 5); });
    [-0.5, 0.5].forEach(l => { for (let z = 70 - (R.dist % 6); z > -6; z -= 6) { const a = this.proj(l, z), b = this.proj(l, z - 2.5); line(a.x, a.y, b.x, b.y, Math.max(1, 4 * a.k), COL.grey); } });
    // giant pencils along the sides
    for (let z = 70 - (R.dist % 10); z > -4; z -= 10) [-2.6, 2.6].forEach(l => {
      const p = this.proj(l, z), k = p.k, w = 26 * k, h = 260 * k;
      if (def.chaser === 'blot') { polyS([[p.x - w, p.y], [p.x - w, p.y - h], [p.x, p.y - h - 40 * k], [p.x + w, p.y - h], [p.x + w, p.y]], l * 10, 0.6); ink(COL.gold, Math.max(1.5, 4 * k)); cx.fillStyle = COL.pink; cx.fillRect(p.x - w, p.y - 22 * k, w * 2, 22 * k); }
      else if (def.chaser === 'horn') { line(p.x, p.y, p.x, p.y - h * 0.8, Math.max(2, 8 * k)); polyS([[p.x - w * 3, p.y - h * 0.8], [p.x + w * 3, p.y - h * 0.8], [p.x + w * 2.4, p.y - h * 0.55], [p.x - w * 2.4, p.y - h * 0.55]], l * 10, 0.6); ink(COL.navy2, Math.max(1.5, 4 * k)); text('\u266B', p.x, p.y - h * 0.68, 50 * k, { col: COL.cream, stroke: false }); }
      else { cx.save(); cx.translate(p.x, p.y - h * 0.6); cx.rotate(R.t * (l > 0 ? 1 : -1)); cx.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, rr = i % 2 ? w * 3.4 : w * 2.8; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); ink(COL.goldD, Math.max(1.5, 4 * k)); cx.restore(); line(p.x, p.y, p.x, p.y - h * 0.6, Math.max(2, 6 * k)); }
    });
    // obstacles far to near
    const list = R.obs.filter(o => o.z > -4 && o.z < 70).sort((a, b) => b.z - a.z);
    let playersDrawn = false;
    for (const o of list) {
      if (!playersDrawn && o.z < 0) { this.drawPlayers(); playersDrawn = true; }
      this.drawObs(o);
    }
    if (!playersDrawn) this.drawPlayers();
    // team job prompts
    for (const o of R.obs) if (!o.done && (o.type === 'wall' || o.type === 'gap') && o.z < 26 && o.z > 0) {
      const who = o.type === 'wall' ? 1 : 0, urgent = o.z < 11;
      const txt = who ? 'SMUDGE: ERASE!' : 'NIB: LEDGE!';
      cx.save(); if (!urgent) cx.globalAlpha = 0.7;
      ribbon(WW / 2, 150, 330, 50, urgent ? txt + ' NOW!' : txt, 24, who ? COL.pinkD : COL.goldD); cx.restore();
    }
    this.drawChaser(def.chaser, R);
  },
  // The world's boss chasing you from behind; it lunges closer every time you get hit.
  drawChaser(kind, R) {
    const up = R.wave * 80 + Math.sin(R.t * 3) * 6, t = R.t;
    if (kind === 'blot') {
      const wy = WH - 18 - up;
      cx.beginPath(); cx.moveTo(0, WH);
      for (let x = 0; x <= WW; x += 30) cx.lineTo(x, wy + Math.sin(x * 0.03 + t * 5) * 10);
      cx.lineTo(WW, WH); cx.closePath(); ink(COL.navy, 4);
      if (R.wave > 0.15) { eye(WW / 2 - 60, wy + 26, 20, 16, 0, -1, false, 801); eye(WW / 2 + 60, wy + 26, 20, 16, 0, -1, false, 802); }
    } else if (kind === 'horn') {
      const r = 60 + up * 1.6;
      for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(WW / 2, WH + 40, r + i * 28 + ((t * 80) % 28), Math.PI, 0); cx.lineWidth = 4; cx.strokeStyle = 'rgba(226,170,62,' + (0.7 - i * 0.2) + ')'; cx.stroke(); }
      ell(WW / 2, WH + 30, r, r * 0.8, 803, 2); ink(COL.gold, 5); ell(WW / 2, WH + 34, r * 0.55, r * 0.42, 804, 1.5); ink(COL.ink, 3);
      for (let i = 0; i < 4; i++) { const x = (i * 290 + t * 140) % WW; text('\u266A', x, WH - 30 - up * 0.6 - Math.sin(t * 4 + i) * 12, 34, { col: COL.ink, stroke: false }); }
    } else {
      const sw = Math.sin(t * 2.2) * 0.5, px = WW / 2 + Math.sin(sw) * 420, py = WH + 30 - up;
      line(WW / 2, WH + 400, px, py, 9); ell(px, py, 60, 60, 805, 1.5); ink(COL.gold, 5); star(px, py, 22, 5, t, COL.goldD);
      if (R.wave > 0.15) { eye(px - 20, py - 10, 10, 12, 0, -1, false, 806); eye(px + 20, py - 10, 10, 12, 0, -1, false, 807); }
    }
  },
  drawPlayers() {
    const ps = S.players.slice().sort((a, b) => a.rh - b.rh);
    for (const p of ps) {
      const q = this.proj(p.rx, 0);
      cx.fillStyle = 'rgba(27,26,34,0.25)'; cx.beginPath(); cx.ellipse(q.x, q.y, 30, 7, 0, 0, 7); cx.fill();
      if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) continue;
      cx.save(); cx.translate(q.x, q.y - p.rh * 0.9); cx.scale(1.55, 1.55);
      const fake = { id: p.id, x: 0, y: 0, face: 1, anim: p.anim, onG: p.rh <= 0, vx: 200, shootT: 0, dashT: p.dashT, back: true };
      if (p.id === 0) drawNib(fake); else drawSmudge(fake);
      cx.restore();
      if (MODE !== 'local' && p.id === ME) { const y = q.y - p.rh * 0.9 - 135; cx.beginPath(); cx.moveTo(q.x - 9, y); cx.lineTo(q.x + 9, y); cx.lineTo(q.x, y + 12); cx.closePath(); ink(COL.gold, 2); }
    }
  },
  drawObs(o) {
    const p = this.proj(o.lane, o.z), k = p.k, lw = Math.max(1.5, 4 * k);
    switch (o.type) {
      case 'block': { // stack of books
        const w = 80 * k, cols = [COL.red, COL.navy2, COL.green];
        for (let i = 0; i < 3; i++) { const y = p.y - (i + 1) * 40 * k; polyS([[p.x - w + i * 6 * k, y], [p.x + w - i * 4 * k, y], [p.x + w - i * 4 * k, y + 40 * k], [p.x - w + i * 6 * k, y + 40 * k]], o.id * 3 + i, 0.6 * k); ink(cols[i], lw); line(p.x - w * 0.7, y + 20 * k, p.x + w * 0.5, y + 20 * k, Math.max(1, 2 * k), COL.cream); }
        break; }
      case 'ruler': {
        const w = 95 * k, h = 26 * k;
        polyS([[p.x - w, p.y - h], [p.x + w, p.y - h], [p.x + w, p.y], [p.x - w, p.y]], o.id, 0.5 * k); ink('#e9c77f', lw);
        for (let i = -8; i <= 8; i++) line(p.x + i * w / 9, p.y - h, p.x + i * w / 9, p.y - h + (i % 2 ? 6 : 12) * k, Math.max(1, 2 * k));
        break; }
      case 'blob': if (o.done) break; {
        const sq = 1 + Math.sin(S.rn.t * 10 + o.id) * 0.08;
        ell(p.x, p.y - 34 * k, 50 * k * sq, 36 * k / sq, o.id, k); ink(COL.pink, lw);
        eye(p.x - 16 * k, p.y - 42 * k, 10 * k, 12 * k, 0, 1, false, o.id + 1); eye(p.x + 16 * k, p.y - 42 * k, 10 * k, 12 * k, 0, 1, false, o.id + 2);
        break; }
      case 'star': if (!o.got) star(p.x, p.y - (40 + o.h) * k, 22 * k, 5, S.rn.t * 2, COL.gold); break;
      case 'wall': {
        const a = this.proj(-1.6, o.z), b = this.proj(1.6, o.z), h = 190 * k;
        cx.save();
        if (o.done) { cx.globalAlpha = 0.3; cx.setLineDash([8 * k, 8 * k]); cx.strokeStyle = COL.grey; cx.lineWidth = lw; cx.strokeRect(a.x, a.y - h, b.x - a.x, h); }
        else {
          cx.fillStyle = 'rgba(160,154,140,0.85)'; cx.fillRect(a.x, a.y - h, b.x - a.x, h);
          cx.beginPath(); cx.rect(a.x, a.y - h, b.x - a.x, h); cx.clip();
          cx.strokeStyle = COL.grey; cx.lineWidth = Math.max(1, 3 * k); cx.beginPath();
          for (let x = a.x - h; x < b.x; x += 16 * k) { cx.moveTo(x, a.y); cx.lineTo(x + h, a.y - h); }
          cx.stroke(); cx.restore(); cx.save(); cx.lineWidth = lw; cx.strokeStyle = COL.ink; cx.strokeRect(a.x, a.y - h, b.x - a.x, h);
          text('ERASE ME', (a.x + b.x) / 2, a.y - h / 2, 40 * k, { col: COL.pink, lw: 6 * k });
        }
        cx.restore(); break; }
      case 'gap': {
        const a = this.proj(-1.6, o.z), b = this.proj(1.6, o.z), c = this.proj(1.6, o.z + o.len), d = this.proj(-1.6, o.z + o.len);
        cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.lineTo(c.x, c.y); cx.lineTo(d.x, d.y); cx.closePath(); ink(COL.ink, lw);
        if (o.done) { // ink bridge planks
          for (let z = o.z + 0.2; z < o.z + o.len; z += 0.55) { const e = this.proj(-1.5, z), f = this.proj(1.5, z); line(e.x, e.y, f.x, f.y, Math.max(2, 10 * e.k), COL.navy2); }
        } else { const m = this.proj(0, o.z + o.len / 2); text('INK PIT', m.x, m.y, 34 * m.k, { col: COL.navy2, lw: 5 * m.k, strokeCol: COL.cream }); }
        break; }
    }
  }
};
