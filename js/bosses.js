// Ink Trouble — the three bosses: drawing, armour layout and attack patterns.
// Attack functions run on the host (or in one-phone mode) only.
'use strict';

// Ballistic lob from (sx,sy) landing on the floor at tx after T seconds.
function lob(sx, sy, tx, T, g, extra) {
  const vx = (tx - sx) / T, vy = (G - 8 - sy - 0.5 * g * T * T) / T;
  return Object.assign({ x: sx, y: sy, vx, vy, grav: g }, extra);
}
const at = (t, pt, x) => pt < x && t >= x;

const BOSSES = [
  { // ---------------- Round 1: the ink bottle ----------------
    key: 'blotto', name: "OL' BLOTTO", sub: 'the bad-tempered ink bottle', tune: 'boss1',
    hp: 200, x: WW - 210, bw: 220, bh: 270, plateHp: 7, exposeTime: 5.5,
    core: { ox: -15, oy: -100, r: 58 },
    armor: [{ ox: -52, oy: -124, r: 30 }, { ox: 22, oy: -124, r: 30 }, { ox: -15, oy: -64, r: 34 }],
    atk: { 1: ['spit', 'spray', 'spit', 'slam'], 2: ['spit', 'spray', 'flood', 'slam', 'spray'] },
    attacks: {
      spit: { tele: 0.55, dur: 1.3, run(b, t, pt) {
        [0, 0.35, 0.7].forEach((k, i) => { if (at(t, pt, k)) {
          const tg = randTarget(); const tx = clamp((tg ? tg.x : 300) + (Math.random() - 0.5) * 90, 40, b.x - 140);
          spawnB(lob(b.x - 70, G - 250, tx, 1.0, 900, { kind: 'blot', r: 13 })); b.arm = 0.25; sfx('splat');
        } });
      } },
      spray: { tele: 0.5, dur: 1.4, run(b, t, pt) {
        const waves = b.phase === 2 ? [0, 0.45, 0.9] : [0, 0.5];
        waves.forEach((k, w) => { if (at(t, pt, k)) {
          for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * 0.16 + (w % 2) * 0.08 - 0.05; const sp = b.phase === 2 ? 330 : 270;
            spawnB({ kind: 'drop', pink: true, x: b.x - 70, y: G - 85, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 10 }); }
          b.mouth = 0.3; sfx('splat');
        } });
      } },
      slam: { tele: 0.6, dur: 1.4, run(b, t, pt) {
        const hits = b.phase === 2 ? [0.05, 0.85] : [0.05];
        hits.forEach(k => { if (at(t, pt, k)) { spawnB({ kind: 'wave', x: b.x - 130, y: G, vx: -430, r: 0, h: 46, w: 46 }); b.slam = 0.3; shake(8); sfx('slam'); } });
      } },
      flood: { tele: 0.3, dur: 5.4, run(b, t, pt) {
        if (at(t, pt, 0)) { S.flood = { st: 'warn', t: 0 }; nibSkillReady(); hintOnce('flood', 'FLOOD! NIB, DRAW A LEDGE!'); }
        if (at(t, pt, 1.8)) { S.flood = { st: 'on', t: 0 }; sfx('splat'); }
        if (at(t, pt, 5.0)) S.flood = { st: '', t: 0 };
      } }
    },
    draw(b) {
      const x = b.x, sq = 1 + Math.sin(b.anim * 4) * 0.025 + (b.slam > 0 ? 0.06 : 0) - (b.tele > 0 ? 0.04 : 0);
      cx.save(); cx.translate(x, G); cx.scale(1 / sq, sq); cx.translate(-x, -G);
      const lean = b.tele > 0 ? Math.sin(b.anim * 40) * 3 : 0;
      // arms
      const armUp = b.arm > 0 ? -60 : 0, slam = b.slam > 0 ? 40 : 0;
      hose(x - 100, G - 140, x - 150 + lean, G - 110 + armUp + slam + Math.sin(b.anim * 3) * 8, -14, 7);
      hose(x + 100, G - 140, x + 150, G - 100 + Math.sin(b.anim * 3 + 1) * 8 + slam, 14, 7);
      // bottle
      poly([[x - 108, G], [x - 112, G - 160], [x - 90, G - 190], [x - 46, G - 200], [x - 44, G - 232], [x + 44, G - 232], [x + 46, G - 200], [x + 90, G - 190], [x + 112, G - 160], [x + 108, G]], 101, 1.5);
      ink('#c9d6dc', 5);
      // ink inside with wavy surface
      cx.save(); cx.clip();
      cx.beginPath(); cx.moveTo(x - 120, G);
      for (let i = 0; i <= 12; i++) { const xx = x - 120 + i * 20; cx.lineTo(xx, G - 168 + Math.sin(b.anim * 3 + i) * 5); }
      cx.lineTo(x + 120, G); cx.closePath(); cx.fillStyle = b.flash > 0 ? COL.navy2 : COL.navy; cx.fill();
      cx.restore();
      // glass shine
      cx.save(); cx.globalAlpha = 0.5; line(x + 80, G - 150, x + 84, G - 40, 6, COL.cream); line(x + 70, G - 165, x + 76, G - 155, 6, COL.cream); cx.restore();
      // cork
      polyS([[x - 40, G - 228], [x - 36, G - 272], [x + 36, G - 272], [x + 40, G - 228]], 102, 1.2); ink(COL.brown, 4);
      for (let i = 0; i < 6; i++) { cx.fillStyle = COL.brownD; cx.fillRect(x - 28 + i * 11, G - 262 + (i % 2) * 14, 3, 3); }
      // hands on top of everything
      glove(x - 150 + lean, G - 110 + armUp + slam + Math.sin(b.anim * 3) * 8, 15, 103);
      glove(x + 150, G - 100 + Math.sin(b.anim * 3 + 1) * 8 + slam, 15, 104);
      // face
      const lk = -1, angry = b.phase === 2;
      eye(x - 52, G - 124, 22, 28, lk, 0.2, false, 105); eye(x + 22, G - 124, 22, 28, lk, 0.2, false, 106);
      line(x - 76, G - 160 + (angry ? 0 : 6), x - 30, G - 150, 6, COL.cream); line(x + 44, G - 160 + (angry ? 0 : 6), x, G - 150, 6, COL.cream);
      const mo = b.mouth > 0 ? 18 : 6;
      cx.beginPath(); cx.moveTo(x - 62, G - 74); cx.quadraticCurveTo(x - 15, G - 40 + mo, x + 32, G - 74); cx.quadraticCurveTo(x - 15, G - 60 + mo * 0.4, x - 62, G - 74);
      ink(COL.redD, 3); cx.strokeStyle = COL.cream; cx.lineWidth = 2; cx.stroke();
      cx.fillStyle = COL.cream; cx.fillRect(x - 35, G - 70, 12, 8); cx.fillRect(x - 8, G - 70, 12, 8);
      cx.restore();
    }
  },
  { // ---------------- Round 2: the gramophone ----------------
    key: 'crank', name: 'MAESTRO CRANKWORTH', sub: 'the gramophone with a grudge', tune: 'boss2',
    hp: 240, x: WW - 200, bw: 210, bh: 300, plateHp: 7, exposeTime: 5,
    core: { ox: 0, oy: -72, r: 52 },
    armor: [{ ox: -34, oy: -88, r: 30 }, { ox: 34, oy: -88, r: 30 }, { ox: 0, oy: -46, r: 32 }],
    atk: { 1: ['notes', 'records', 'burst', 'notes'], 2: ['notes', 'records', 'blare', 'burst', 'records'] },
    attacks: {
      notes: { tele: 0.5, dur: 1.8, run(b, t, pt) {
        for (let i = 0; i < 7; i++) if (at(t, pt, i * 0.22)) {
          spawnB({ kind: 'note', pink: i % 3 === 2, x: b.x - 150, y: G - 300, y0: G - 55 - Math.random() * 150, vx: -(230 + b.phase * 35), vy: 0, r: 12, amp: 42, freq: 4 + Math.random(), ph: Math.random() * 6 });
          b.blast = 0.15; sfx('note');
        }
      } },
      records: { tele: 0.6, dur: 1.4, run(b, t, pt) {
        const n = b.phase === 2 ? [0, 0.65] : [0, 0.9];
        n.forEach(k => { if (at(t, pt, k)) { spawnB(lob(b.x - 20, G - 140, b.x - 160, 0.45, 1200, { kind: 'record', r: 24, roll: -(300 + b.phase * 70), bounce: b.phase === 2 })); sfx('tink'); } });
      } },
      burst: { tele: 0.55, dur: 0.9, run(b, t, pt) {
        if (at(t, pt, 0)) { const tg = randTarget(); const a0 = Math.atan2((tg ? tg.y - 30 : G - 30) - (G - 300), (tg ? tg.x : 200) - (b.x - 150));
          for (let i = 0; i < 7; i++) { const a = a0 + (i - 3) * 0.13; spawnB({ kind: 'note', pink: true, straight: true, x: b.x - 150, y: G - 300, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, r: 11 }); }
          b.blast = 0.3; sfx('note'); }
      } },
      blare: { tele: 0.7, dur: 1.8, run(b, t, pt) {
        [0, 0.7].forEach(k => { if (at(t, pt, k)) { spawnB({ kind: 'wave', x: b.x - 120, y: G, vx: -470, r: 0, h: 42, w: 40, col: COL.gold }); b.blast = 0.4; shake(7); sfx('slam'); } });
        if (at(t, pt, 0.35)) for (let i = 0; i < 4; i++) spawnB({ kind: 'note', x: b.x - 150, y: G - 300, y0: G - 250 - i * 30, vx: -200, vy: 0, r: 12, amp: 25, freq: 3, ph: i });
      } }
    },
    draw(b) {
      const x = b.x, puff = b.blast > 0 ? 1.12 : 1 + Math.sin(b.anim * 5) * 0.02, sh = b.tele > 0 ? Math.sin(b.anim * 40) * 3 : 0;
      // horn (behind)
      cx.save(); cx.translate(sh, 0);
      cx.beginPath(); cx.moveTo(x - 20, G - 128); cx.quadraticCurveTo(x - 40, G - 230, x - 135, G - 300 - 90 * puff);
      cx.lineTo(x - 140, G - 300 + 90 * puff); cx.quadraticCurveTo(x - 60, G - 210, x + 14, G - 128); cx.closePath(); ink(COL.gold, 5);
      cx.save(); cx.globalAlpha = 0.3; cx.beginPath(); cx.moveTo(x - 6, G - 130); cx.quadraticCurveTo(x - 30, G - 220, x - 110, G - 290); cx.lineWidth = 8; cx.strokeStyle = COL.cream; cx.stroke(); cx.restore();
      ell(x - 140, G - 300, 34 * puff, 90 * puff, 201, 1.5); ink(COL.goldD, 5);
      ell(x - 146, G - 300, 18 * puff, 60 * puff, 202, 1); ink(COL.ink, 2);
      cx.restore();
      // turntable + record on top
      cx.save(); cx.beginPath(); cx.ellipse(x + 10, G - 132, 80, 16, 0, 0, 7); ink(COL.ink, 3);
      cx.strokeStyle = '#555'; cx.lineWidth = 1.5; for (let i = 1; i < 4; i++) { cx.beginPath(); cx.ellipse(x + 10, G - 132, 80 - i * 16, 16 - i * 3, 0, b.anim * 4 + i, b.anim * 4 + i + 2); cx.stroke(); }
      cx.fillStyle = COL.red; cx.beginPath(); cx.ellipse(x + 10, G - 132, 14, 4, 0, 0, 7); cx.fill(); cx.restore();
      // box
      polyS([[x - 100, G], [x - 104, G - 126], [x + 104, G - 126], [x + 100, G]], 203, 1.4); ink(COL.brown, 5);
      cx.save(); cx.globalAlpha = 0.25; for (let i = 0; i < 5; i++) line(x - 95, G - 110 + i * 24, x + 95, G - 106 + i * 24, 2, COL.brownD); cx.restore();
      // crank
      const ca = b.anim * (b.phase === 2 ? 9 : 5);
      line(x + 104, G - 70, x + 124, G - 70, 6); line(x + 124, G - 70, x + 124 + Math.cos(ca) * 22, G - 70 + Math.sin(ca) * 22, 6);
      ell(x + 124 + Math.cos(ca) * 22, G - 70 + Math.sin(ca) * 22, 7, 7, 204, 0.5); ink(COL.red, 2.5);
      // little legs
      hose(x - 60, G - 4, x - 70, G, 0, 6); hose(x + 60, G - 4, x + 70, G, 0, 6);
      // face
      const angry = b.phase === 2;
      eye(x - 34, G - 88, 18, 22, -1, 0.2, false, 205); eye(x + 34, G - 88, 18, 22, -1, 0.2, false, 206);
      line(x - 56, G - 118 + (angry ? 0 : 5), x - 16, G - 110, 5, COL.ink); line(x + 56, G - 118 + (angry ? 0 : 5), x + 16, G - 110, 5, COL.ink);
      // handlebar moustache
      cx.beginPath(); cx.moveTo(x, G - 58);
      cx.bezierCurveTo(x - 20, G - 70, x - 50, G - 62, x - 58, G - 74 + Math.sin(b.anim * 6) * 3);
      cx.bezierCurveTo(x - 48, G - 46, x - 16, G - 46, x, G - 52);
      cx.bezierCurveTo(x + 16, G - 46, x + 48, G - 46, x + 58, G - 74 + Math.sin(b.anim * 6) * 3);
      cx.bezierCurveTo(x + 50, G - 62, x + 20, G - 70, x, G - 58); ink(COL.ink, 2);
      const mo = b.blast > 0 ? 14 : 5; cx.beginPath(); cx.ellipse(x, G - 34, 14, mo, 0, 0, 7); ink(COL.redD, 2.5);
      if (b.flash > 0) { cx.save(); cx.globalAlpha = 0.35; cx.fillStyle = COL.cream; cx.fillRect(x - 100, G - 126, 200, 126); cx.restore(); }
    }
  },
  { // ---------------- Round 3: the cuckoo clock ----------------
    key: 'tock', name: 'OLD TICK-TOCK', sub: 'the clock that hates bedtime', tune: 'boss3',
    hp: 280, x: WW - 190, bw: 180, bh: 380, plateHp: 6, exposeTime: 4.5,
    core: { ox: 0, oy: -250, r: 56 },
    armor: [{ ox: -30, oy: -275, r: 28 }, { ox: 30, oy: -275, r: 28 }, { ox: -30, oy: -225, r: 28 }, { ox: 30, oy: -225, r: 28 }],
    atk: { 1: ['gears', 'cuckoo', 'pendulum', 'gears'], 2: ['gears', 'cuckoo', 'pendulum', 'alarm', 'cuckoo'] },
    attacks: {
      gears: { tele: 0.5, dur: 2.2, run(b, t, pt) {
        const n = b.phase === 2 ? 10 : 7;
        for (let i = 0; i < n; i++) if (at(t, pt, i * 0.22)) {
          const tg = randTarget(); const gx = clamp((tg ? tg.x : 300) + (Math.random() - 0.5) * 260, 30, b.x - 120);
          spawnB({ kind: 'gear', pink: i % 2 === 0, x: gx, y: -30, vx: 0, vy: 60, grav: 650, r: 16, spin: Math.random() * 6 });
        }
        if (at(t, pt, 0)) sfx('tink');
      } },
      cuckoo: { tele: 0.4, dur: 0.9, run(b, t, pt) {
        const n = b.phase === 2 ? [0, 0.4] : [0];
        n.forEach(k => { if (at(t, pt, k)) { const tg = randTarget(); spawnB({ kind: 'bird', x: b.x, y: G - 345, vx: -150, vy: -40, r: 15, hp: 3, tgt: tg ? tg.id : 0, life: 3.4 }); b.door = 0.6; sfx('cuckoo'); } });
      } },
      pendulum: { tele: 1.0, dur: 4.4, run(b, t, pt) {
        if (at(t, pt, 0)) { nibSkillReady(); hintOnce('pend', 'TICK... TOCK! JUMP OR STAND ON A LEDGE!'); }
        if (t > 0.2 && t < 3.6) { const k = (t - 0.2) / 3.4; const e = (1 - Math.cos(k * Math.PI * 2)) / 2; S.pend = { x: b.x - 110 - e * (b.x - 160), y: G - 46, r: 44 }; if (at(t, pt, 1.9)) sfx('tele'); }
        else S.pend = null;
      } },
      alarm: { tele: 0.7, dur: 2.0, run(b, t, pt) {
        if (at(t, pt, 0)) { sfx('bell'); shake(6); }
        [0.1, 0.9].forEach(k => { if (at(t, pt, k)) spawnB({ kind: 'wave', x: b.x - 110, y: G, vx: -480, r: 0, h: 40, w: 40 }); });
        for (let i = 0; i < 8; i++) if (at(t, pt, 0.2 + i * 0.15)) spawnB({ kind: 'drop', pink: true, x: 40 + Math.random() * (b.x - 200), y: -20, vx: 0, vy: 260, r: 10 });
      } }
    },
    draw(b) {
      const x = b.x, sh = b.tele > 0 ? Math.sin(b.anim * 40) * 3 : 0;
      cx.save(); cx.translate(sh, 0);
      // body
      polyS([[x - 82, G], [x - 86, G - 320], [x + 86, G - 320], [x + 82, G]], 301, 1.4); ink(COL.brown, 5);
      // roof
      polyS([[x - 110, G - 318], [x, G - 400], [x + 110, G - 318]], 302, 1.4); ink(COL.brownD, 5);
      // carved leaves on the roof
      for (let i = -1; i <= 1; i++) { ell(x + i * 40, G - 335 - (1 - Math.abs(i)) * 20, 12, 7, 303 + i, 0.6); ink(COL.green, 2.5); }
      // cuckoo door
      const dOpen = b.door > 0;
      polyS([[x - 18, G - 330], [x - 18, G - 362], [x + 18, G - 362], [x + 18, G - 330]], 304, 0.8); ink(dOpen ? COL.ink : COL.brownD, 3);
      // pendulum window with idle pendulum
      polyS([[x - 50, G - 30], [x - 50, G - 170], [x + 50, G - 170], [x + 50, G - 30]], 305, 1); ink(COL.paper3, 3);
      if (!S.pend) { const sw = Math.sin(b.anim * 3.2) * 0.4; line(x, G - 168, x + Math.sin(sw) * 90, G - 168 + Math.cos(sw) * 90, 4); ell(x + Math.sin(sw) * 100, G - 168 + Math.cos(sw) * 100, 18, 18, 306, 0.8); ink(COL.gold, 3); }
      // weights on chains
      line(x - 70, G - 190, x - 70, G - 120 + Math.sin(b.anim) * 10, 2); line(x + 70, G - 190, x + 70, G - 140 - Math.sin(b.anim) * 10, 2);
      ell(x - 70, G - 105 + Math.sin(b.anim) * 10, 9, 18, 307, 0.6); ink(COL.gold, 2.5); ell(x + 70, G - 125 - Math.sin(b.anim) * 10, 9, 18, 308, 0.6); ink(COL.gold, 2.5);
      // clock face
      ell(x, G - 250, 64, 64, 309, 1.2); ink(b.flash > 0 ? '#fff' : COL.cream, 5);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line(x + Math.cos(a) * 52, G - 250 + Math.sin(a) * 52, x + Math.cos(a) * 58, G - 250 + Math.sin(a) * 58, 3); }
      const angry = b.phase === 2;
      eye(x - 22, G - 262, 13, 16, -1, 0.2, false, 310); eye(x + 22, G - 262, 13, 16, -1, 0.2, false, 311);
      // hands as angry brows
      line(x - 40, G - 290 + (angry ? -2 : 4), x - 6, G - 280, 5); line(x + 40, G - 290 + (angry ? -2 : 4), x + 6, G - 280, 5);
      cx.beginPath(); cx.arc(x, G - 222, 18, Math.PI + 0.4, -0.4); cx.lineWidth = 4; cx.strokeStyle = COL.ink; cx.stroke();
      cx.restore();
      // long pendulum during the sweep
      if (S.pend) { line(x, G - 168, S.pend.x, S.pend.y, 7); ell(S.pend.x, S.pend.y, S.pend.r, S.pend.r, 312, 1.5); ink(COL.gold, 5); star(S.pend.x, S.pend.y, 16, 5, BOIL, COL.goldD); }
    }
  }
];

// Shared bullet drawing for all bosses.
function drawBullet(b) {
  switch (b.kind) {
    case 'blot': ell(b.x, b.y, b.r, b.r * 1.1, b.id, 1); ink(COL.navy, 3); cx.fillStyle = 'rgba(255,255,255,0.5)'; cx.beginPath(); cx.arc(b.x - 4, b.y - 4, 3, 0, 7); cx.fill(); break;
    case 'drop': {
      const a = Math.atan2(b.vy, b.vx); cx.save(); cx.translate(b.x, b.y); cx.rotate(a);
      cx.beginPath(); cx.moveTo(-b.r * 1.8, 0); cx.quadraticCurveTo(0, -b.r * 1.1, b.r, 0); cx.quadraticCurveTo(0, b.r * 1.1, -b.r * 1.8, 0);
      ink(b.pink ? COL.pink : COL.navy, 2.5); cx.restore(); break; }
    case 'note': {
      cx.save(); cx.translate(b.x, b.y); cx.rotate(Math.sin(b.t * 8) * 0.2);
      ell(0, 0, b.r, b.r * 0.75, b.id, 0.6); ink(b.pink ? COL.pink : COL.ink, 2.5);
      line(b.r - 2, 0, b.r - 2, -b.r * 2.4, 3); line(b.r - 2, -b.r * 2.4, b.r + 8, -b.r * 1.7, 3);
      cx.restore(); break; }
    case 'record': {
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.t * -10);
      cx.beginPath(); cx.arc(0, 0, b.r, 0, 7); ink(COL.ink, 2); cx.strokeStyle = '#555'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, b.r * 0.7, 0.3, 2.5); cx.stroke();
      cx.fillStyle = COL.red; cx.beginPath(); cx.arc(0, 0, b.r * 0.32, 0, 7); cx.fill(); cx.fillStyle = COL.cream; cx.fillRect(-3, -8, 6, 4);
      cx.restore(); break; }
    case 'gear': {
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.t * 4 + (b.spin || 0));
      cx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? b.r : b.r * 0.75; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath();
      ink(b.pink ? COL.pink : COL.grey, 2.5); cx.beginPath(); cx.arc(0, 0, b.r * 0.3, 0, 7); ink(COL.paper, 2); cx.restore();
      if (b.y < G - 60) { cx.fillStyle = 'rgba(27,26,34,0.18)'; cx.beginPath(); cx.ellipse(b.x, G, b.r, 4, 0, 0, 7); cx.fill(); }
      break; }
    case 'bird': {
      const f = b.vx < 0 ? -1 : 1, fl = Math.sin(b.t * 25) * 8;
      cx.save(); cx.translate(b.x, b.y);
      ell(-4 * f, -2 - fl, 12, 6, 401, 0.6); ink(COL.cream, 2.5);
      ell(0, 0, b.r, b.r * 0.8, 402, 0.8); ink(b.flash > 0 ? COL.cream : COL.red, 3);
      cx.beginPath(); cx.moveTo(b.r * f, -2); cx.lineTo((b.r + 12) * f, 2); cx.lineTo(b.r * f, 6); cx.closePath(); ink(COL.gold, 2);
      eye(6 * f, -4, 4, 5, f, 0, false, 403); cx.restore(); break; }
    case 'wave': {
      cx.beginPath(); cx.moveTo(b.x - b.w, G);
      cx.quadraticCurveTo(b.x - b.w * 0.6, G - b.h * 0.3, b.x - b.w * 0.2, G - b.h);
      cx.quadraticCurveTo(b.x + b.w * 0.1, G - b.h * 1.15, b.x + b.w * 0.3, G - b.h * 0.7);
      cx.quadraticCurveTo(b.x + b.w * 0.6, G - b.h * 0.2, b.x + b.w * 1.3, G); cx.closePath();
      ink(b.col || COL.navy, 3); break; }
  }
}
