// Ink Trouble — "Hop Blot", the little game on the pocket phone you play while your partner
// solves their part of a puzzle. Best score per player is compared at the end of the run.
'use strict';
const MG = {
  r: null, best: 0, sent: 0, ringT: 0,
  reset() {
    this.r = { y: 0, vy: 0, jumps: 0, t: 0, sp: 210, obs: [], stars: [], next: 1.2, nextS: 0.8, score: 0, dead: 0, puff: [] };
  },
  open() { if (!this.r) this.reset(); },
  jump() {
    const r = this.r; if (!r || r.dead) return;
    if (r.jumps < 2) { r.vy = r.jumps ? -330 : -400; r.jumps++; SFX.play('jump', 2); }
  },
  update(dt) {
    const r = this.r; if (!r) return;
    if (r.dead) { r.dead -= dt; if (r.dead <= 0) this.reset(); return; }
    r.t += dt; r.sp = Math.min(470, 210 + r.t * 7); r.score += dt * 10;
    r.vy += 1200 * dt; r.y += r.vy * dt; if (r.y >= 0) { r.y = 0; r.vy = 0; r.jumps = 0; }
    r.next -= dt;
    if (r.next <= 0) {
      const h = 26 + Math.random() * (r.t > 20 ? 48 : 34), two = r.t > 12 && Math.random() < 0.3;
      r.obs.push({ x: 430, h, w: 14 }); if (two) r.obs.push({ x: 452, h: h * 0.7, w: 14 });
      r.next = Math.max(0.55, 1.35 - r.t * 0.02) + Math.random() * 0.6;
    }
    r.nextS -= dt; if (r.nextS <= 0) { r.stars.push({ x: 430, y: 60 + Math.random() * 70 }); r.nextS = 1.2 + Math.random() * 1.5; }
    r.obs.forEach(o => o.x -= r.sp * dt); r.stars.forEach(s => s.x -= r.sp * dt);
    r.obs = r.obs.filter(o => o.x > -30); r.stars = r.stars.filter(s => s.x > -30 && !s.got);
    const py = 190 + r.y;
    for (const o of r.obs) if (Math.abs(o.x - 70) < o.w / 2 + 10 && py > 190 - o.h + 4) {
      r.dead = 1.2; SFX.play('oops');
      const sc = Math.floor(r.score);
      if (sc > this.best) { this.best = sc; this.report(); }
      return;
    }
    for (const s of r.stars) if (!s.got && dist(s.x, s.y, 70, py - 14) < 24) { s.got = 1; r.score += 25; SFX.play('coin'); }
  },
  report() {
    try { const sv = JSON.parse(localStorage.getItem('inktrouble') || '{}'); sv.mgBest = Math.max(sv.mgBest || 0, this.best); localStorage.setItem('inktrouble', JSON.stringify(sv)); } catch (e) { }
    if (ME >= 0) { if (MODE === 'client') NET.send('ev', ['mg', this.best]); else S.mg[ME] = Math.max(S.mg[ME], this.best); }
  },
  // Draws the phone centred at (px,py). Returns the screen rect for taps.
  draw(px, py, who) {
    const W2 = 560, H2 = 330, x0 = px - W2 / 2, y0 = py - H2 / 2;
    cx.save();
    // antenna + bulb
    line(x0 + W2 - 70, y0 + 4, x0 + W2 - 50, y0 - 46, 5);
    ell(x0 + W2 - 50, y0 - 52, 9, 9, 701, 0.5); ink(Math.floor(performance.now() / 400) % 2 ? COL.red : COL.redD, 3);
    // brass body
    polyS([[x0 + 20, y0], [x0 + W2 - 20, y0], [x0 + W2, y0 + 20], [x0 + W2, y0 + H2 - 20], [x0 + W2 - 20, y0 + H2], [x0 + 20, y0 + H2], [x0, y0 + H2 - 20], [x0, y0 + 20]], 702, 1.2);
    ink(COL.gold, 5);
    cx.save(); cx.globalAlpha = 0.35; line(x0 + 26, y0 + 12, x0 + W2 - 30, y0 + 12, 5, COL.cream); cx.restore();
    [[14, 14], [W2 - 14, 14], [14, H2 - 14], [W2 - 14, H2 - 14]].forEach(([a, b]) => { ell(x0 + a, y0 + b, 4, 4, a + b, 0.3); ink(COL.goldD, 2); });
    // rotary dial on the left
    const dx = x0 + 52, dy = y0 + H2 / 2;
    ell(dx, dy, 34, 34, 703, 0.8); ink(COL.ink, 3);
    for (let i = 0; i < 10; i++) { const a = -0.6 + i * 0.5; cx.fillStyle = COL.cream; cx.beginPath(); cx.arc(dx + Math.cos(a) * 22, dy + Math.sin(a) * 22, 5, 0, 7); cx.fill(); }
    ell(dx, dy, 9, 9, 704, 0.3); ink(COL.gold, 2);
    // speaker grill on the right
    for (let i = 0; i < 6; i++) line(x0 + W2 - 62, y0 + 120 + i * 16, x0 + W2 - 30, y0 + 120 + i * 16, 4);
    text('POCKET PHONE', x0 + W2 / 2, y0 + H2 - 18, 13, { col: COL.ink, stroke: false });
    // screen
    const sx = x0 + 100, sy = y0 + 30, sw = 400, sh = 250;
    cx.fillStyle = COL.ink; cx.fillRect(sx - 6, sy - 6, sw + 12, sh + 12);
    cx.fillStyle = '#f4ead2'; cx.fillRect(sx, sy, sw, sh);
    cx.save(); cx.beginPath(); cx.rect(sx, sy, sw, sh); cx.clip(); cx.translate(sx, sy);
    this.drawGame(sw, sh, who);
    cx.restore();
    cx.restore();
    return { x: sx, y: sy, w: sw, h: sh };
  },
  drawGame(sw, sh, who) {
    const r = this.r; if (!r) return;
    // scrolling hills
    cx.strokeStyle = COL.greyL; cx.lineWidth = 2; cx.beginPath();
    for (let x = 0; x <= sw; x += 10) cx.lineTo(x, 150 + Math.sin((x + r.t * 40) * 0.02) * 14);
    cx.stroke();
    line(0, 190, sw, 190, 3);
    for (let i = 0; i < 12; i++) { const x = ((i * 47 - r.t * r.sp) % sw + sw) % sw; line(x, 196, x + 12, 196, 2, COL.greyL); }
    for (const o of r.obs) { polyS([[o.x - o.w / 2, 190], [o.x - o.w / 2, 190 - o.h + 10], [o.x, 190 - o.h], [o.x + o.w / 2, 190 - o.h + 10], [o.x + o.w / 2, 190]], o.x, 0.4); ink(COL.gold, 2.5); }
    for (const s of r.stars) star(s.x, s.y, 10, 5, r.t * 3, COL.gold);
    // the blot hero
    const py = 190 + r.y, sq = r.y < 0 ? 0.9 : 1 + Math.sin(r.t * 20) * 0.06;
    if (r.dead) { cx.save(); cx.globalAlpha = 0.6; }
    ell(70, py - 14 * sq, 15 / sq, 14 * sq, 720, 0.8); ink(who === 1 ? COL.pink : COL.navy, 3);
    eye(65, py - 17, 4, 5, 1, 0, !!r.dead, 721); eye(76, py - 17, 4, 5, 1, 0, !!r.dead, 722);
    if (r.dead) { cx.restore(); text('OOPS!', sw / 2, 90, 34, { col: COL.red }); }
    text(String(Math.floor(r.score)), sw - 16, 22, 20, { align: 'right', col: COL.ink, stroke: false });
    text('BEST ' + this.best, 12, 22, 14, { align: 'left', col: COL.grey, stroke: false });
    if (r.t < 2.5 && !r.dead) text('TAP TO HOP (TWICE FOR A DOUBLE HOP)', sw / 2, 60, 14, { col: COL.ink, stroke: false });
  }
};
