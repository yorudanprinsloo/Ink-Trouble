// Ink Trouble — hand-drawn 1930s cartoon drawing helpers. Everything is drawn in code.
'use strict';
const COL = {
  paper: '#efe3c6', paper2: '#e3d3ae', paper3: '#d6c49b', ink: '#1b1a22', navy: '#262c4d', navy2: '#3b4370',
  pink: '#ee8f99', pinkD: '#c45f6e', gold: '#e2aa3e', goldD: '#a8751f', red: '#b5413a', redD: '#7e2a26',
  cream: '#fff8e4', grey: '#8a8476', greyL: '#b7b0a0', blue: '#a8bccb', brown: '#8a5a33', brownD: '#5e3a1f', green: '#7d9a5a'
};
let cx; // 2D context, set by game
let BOIL = 0; // changes 12x a second so outlines "boil" like hand-drawn animation
const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const J = (n, a) => (hsh(BOIL * 7.13 + n) - 0.5) * 2 * (a === undefined ? 1.2 : a);

function shape(pts) {
  const n = pts.length;
  cx.beginPath();
  cx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    cx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  cx.closePath();
}
function ell(x, y, rx, ry, seed, amp) {
  const pts = [], n = 14; amp = amp === undefined ? 1.1 : amp;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    pts.push([x + Math.cos(a) * rx + J(seed + i, amp), y + Math.sin(a) * ry + J(seed + i + 50, amp)]);
  }
  shape(pts);
}
function polyS(pts, seed, amp) {
  cx.beginPath();
  pts.forEach((p, i) => { const X = p[0] + J(seed + i, amp), Y = p[1] + J(seed + i + 30, amp); if (i) cx.lineTo(X, Y); else cx.moveTo(X, Y); });
  cx.closePath();
}
function poly(pts, seed, amp) { shape(pts.map((p, i) => [p[0] + J(seed + i, amp), p[1] + J(seed + i + 30, amp)])); }
function ink(fill, lw) {
  if (fill) { cx.fillStyle = fill; cx.fill(); }
  cx.lineWidth = lw || 3.5; cx.strokeStyle = COL.ink; cx.lineJoin = 'round'; cx.lineCap = 'round'; cx.stroke();
}
function line(x1, y1, x2, y2, lw, col) {
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2);
  cx.lineWidth = lw || 3; cx.strokeStyle = col || COL.ink; cx.lineCap = 'round'; cx.stroke();
}
function hose(x1, y1, x2, y2, bend, lw) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  cx.beginPath(); cx.moveTo(x1, y1);
  cx.quadraticCurveTo((x1 + x2) / 2 - dy / L * bend, (y1 + y2) / 2 + dx / L * bend, x2, y2);
  cx.lineWidth = lw || 5; cx.strokeStyle = COL.ink; cx.lineCap = 'round'; cx.stroke();
}
function glove(x, y, r, seed) {
  r = r || 7; ell(x, y, r, r * 0.92, seed || x, 0.7); ink(COL.cream, 2.5);
  line(x - r * 0.3, y - r * 0.5, x - r * 0.3, y + r * 0.2, 1.5);
}
function shoe(x, y, dir, seed) {
  ell(x + dir * 4, y - 5, 11, 6.5, seed, 0.6); ink(COL.ink, 2);
  cx.fillStyle = 'rgba(255,255,255,0.7)'; cx.beginPath(); cx.ellipse(x + dir * 7, y - 8, 3, 1.6, 0, 0, 7); cx.fill();
}
// Classic pie-cut eye: cream eyeball with a black pupil missing a wedge.
function eye(x, y, rx, ry, lx, ly, blink, seed) {
  if (blink) { line(x - rx, y, x + rx, y, 3); return; }
  ell(x, y, rx, ry, seed || x, 0.5); ink(COL.cream, 2.5);
  const px = x + lx * rx * 0.35, py = y + ly * ry * 0.28;
  cx.fillStyle = COL.ink; cx.beginPath(); cx.ellipse(px, py, rx * 0.56, ry * 0.64, 0, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = COL.cream; cx.beginPath(); cx.moveTo(px, py);
  cx.ellipse(px, py, rx * 0.56, ry * 0.64, 0, -1.35, -0.75); cx.closePath(); cx.fill();
}
function heart(x, y, s, full) {
  cx.beginPath();
  cx.moveTo(x, y + s * 0.9);
  cx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  cx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  ink(full ? COL.red : 'rgba(0,0,0,0.08)', 2.5);
  if (full) { cx.fillStyle = 'rgba(255,255,255,0.6)'; cx.beginPath(); cx.ellipse(x - s * 0.45, y - s * 0.3, s * 0.18, s * 0.12, -0.6, 0, 7); cx.fill(); }
}
function star(x, y, r, n, rot, fill) {
  cx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  cx.closePath(); ink(fill, 2.5);
}
const FONT = "'Georgia','Times New Roman',serif";
function text(s, x, y, size, opts) {
  opts = opts || {};
  cx.font = (opts.italic ? 'italic ' : '') + (opts.weight || 900) + ' ' + size + 'px ' + FONT;
  cx.textAlign = opts.align || 'center'; cx.textBaseline = 'middle';
  if (opts.stroke !== false) { cx.lineWidth = opts.lw || Math.max(3, size / 7); cx.strokeStyle = opts.strokeCol || COL.ink; cx.lineJoin = 'round'; cx.strokeText(s, x, y); }
  cx.fillStyle = opts.col || COL.cream; cx.fillText(s, x, y);
}
// Banner ribbon with a title, like an old cartoon title card.
function ribbon(x, y, w, h, label, size, col) {
  polyS([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2 - 14, y], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2 + 14, y]], x + y, 1.2);
  ink(col || COL.red, 4);
  text(label, x, y + 2, size || h * 0.55);
}
// Ink-stamp button.
function stampButton(x, y, r, label, opts) {
  opts = opts || {};
  const pressed = opts.pressed, cd = opts.cd || 0;
  cx.save(); cx.globalAlpha = opts.alpha === undefined ? 0.85 : opts.alpha;
  ell(x, y + (pressed ? 3 : 0), r, r, x * 0.3 + y, 1);
  ink(pressed ? COL.paper3 : (opts.col || COL.cream), 3.5);
  if (cd > 0) {
    cx.fillStyle = 'rgba(27,26,34,0.45)'; cx.beginPath(); cx.moveTo(x, y);
    cx.arc(x, y, r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cd); cx.closePath(); cx.fill();
  }
  if (opts.arrow) {
    const d = opts.arrow; cx.beginPath();
    cx.moveTo(x + d * r * 0.45, y); cx.lineTo(x - d * r * 0.3, y - r * 0.42); cx.lineTo(x - d * r * 0.3, y + r * 0.42); cx.closePath();
    ink(COL.ink, 2);
  } else text(label, x, y + (pressed ? 3 : 0), opts.size || r * 0.42, { col: COL.ink, stroke: false });
  cx.restore();
}
// Rectangular menu button.
function boxButton(b, hot) {
  polyS([[b.x - b.w / 2, b.y - b.h / 2], [b.x + b.w / 2, b.y - b.h / 2], [b.x + b.w / 2, b.y + b.h / 2], [b.x - b.w / 2, b.y + b.h / 2]], b.x + b.y, 1.2);
  ink(b.disabled ? COL.greyL : hot ? COL.gold : (b.col || COL.cream), 4);
  text(b.label, b.x, b.y + 2, b.size || Math.min(30, b.h * 0.42), { col: COL.ink, stroke: false });
}

// ---------- Characters ----------
// p: {x,y,face,anim,onG,vy,shootT,dashT,down,inv,hurtT,id,waiting}
function legs(p, hipY, spread) {
  const run = p.onG && Math.abs(p.vx) > 30, ph = p.anim * 14;
  let lx1 = p.x - spread, lx2 = p.x + spread, fy1 = p.y, fy2 = p.y;
  if (run) { lx1 += Math.sin(ph) * 12 * p.face; lx2 -= Math.sin(ph) * 12 * p.face; fy1 -= Math.max(0, Math.cos(ph)) * 7; fy2 -= Math.max(0, -Math.cos(ph)) * 7; }
  if (!p.onG) { lx1 -= 6 * p.face; lx2 += 4 * p.face; fy1 -= 10; fy2 -= 4; }
  hose(p.x - 6, hipY, lx1, fy1 - 4, run ? 6 * p.face : 4, 4.5);
  hose(p.x + 6, hipY, lx2, fy2 - 4, run ? -6 * p.face : -4, 4.5);
  shoe(lx1, fy1, p.face, p.id * 10 + 1); shoe(lx2, fy2, p.face, p.id * 10 + 2);
}
function drawNib(p) {
  const x = p.x, y = p.y, f = p.face, bob = p.onG && Math.abs(p.vx) > 30 ? Math.abs(Math.sin(p.anim * 14)) * 3 : Math.sin(p.anim * 3) * 1.2;
  legs(p, y - 14, 7);
  const by = y - 14 - bob;
  // arms
  const aim = p.shootT > 0 ? -1 : 0;
  hose(x - 12, by - 20, x - 22, by - 6 + Math.sin(p.anim * 10) * 3, -6, 4);
  hose(x + 12 * f, by - 20, x + 26 * f, by - 22 + aim * 8, 6 * f, 4);
  glove(x - 22, by - 6 + Math.sin(p.anim * 10) * 3, 6.5, 11); glove(x + 26 * f, by - 22 + aim * 8, 6.5, 12);
  // nib body: rounded base tapering to a point
  const tip = by - 62 - (p.shootT > 0 ? 3 : 0);
  poly([[x - 18, by], [x - 20, by - 18], [x - 15, by - 34], [x - 6, by - 50], [x + f * 1, tip], [x + 6, by - 50], [x + 15, by - 34], [x + 20, by - 18], [x + 18, by], [x, by + 5]], 21, 0.9);
  ink(COL.gold, 3.5);
  // shading + slit + breather hole
  cx.save(); cx.globalAlpha = 0.25; poly([[x + 6, by - 48], [x + 15, by - 32], [x + 19, by - 16], [x + 16, by - 2], [x + 8, by - 2]], 22, 0.6); cx.fillStyle = COL.goldD; cx.fill(); cx.restore();
  line(x + f, tip + 6, x, by - 44, 2.5);
  ell(x, by - 42, 3.2, 3.2, 23, 0.3); ink(COL.ink, 1.5);
  // ink cap stain on tip
  cx.fillStyle = COL.navy; cx.beginPath(); cx.moveTo(x + f, tip); cx.lineTo(x - 4, tip + 9); cx.lineTo(x + 5, tip + 9); cx.closePath(); cx.fill();
  if (p.back) return;
  // face
  const blink = (Math.floor(p.anim * 10) % 40) === 0;
  eye(x - 7 + f * 3, by - 26, 5.5, 7.5, f, 0, blink, 24); eye(x + 6 + f * 3, by - 26, 5.5, 7.5, f, 0, blink, 25);
  cx.beginPath(); cx.arc(x + f * 3, by - 15, 5, 0.2, Math.PI - 0.2); cx.lineWidth = 2.5; cx.strokeStyle = COL.ink; cx.stroke();
  cx.fillStyle = COL.pink; cx.beginPath(); cx.ellipse(x - 13 + f * 2, by - 16, 3, 2, 0, 0, 7); cx.ellipse(x + 14 + f * 2, by - 16, 3, 2, 0, 0, 7); cx.fill();
}
function drawSmudge(p) {
  const x = p.x, y = p.y, f = p.face, bob = p.onG && Math.abs(p.vx) > 30 ? Math.abs(Math.sin(p.anim * 14)) * 3 : Math.sin(p.anim * 3 + 1) * 1.2;
  legs(p, y - 12, 8);
  const by = y - 12 - bob;
  const throwA = p.shootT > 0 ? 1 : 0;
  hose(x - 18 * f, by - 22, x - 28 * f, by - 10 + Math.sin(p.anim * 10) * 3, -6 * f, 4);
  hose(x + 18 * f, by - 22, x + 30 * f, by - 30 - throwA * 10, 6 * f, 4);
  glove(x - 28 * f, by - 10 + Math.sin(p.anim * 10) * 3, 6.5, 31); glove(x + 30 * f, by - 30 - throwA * 10, 6.5, 32);
  // eraser block with worn top
  const lean = p.dashT > 0 ? f * 8 : 0;
  poly([[x - 22, by], [x - 23 + lean, by - 40], [x - 14 + lean, by - 50], [x + 15 + lean, by - 50], [x + 23 + lean, by - 42], [x + 22, by]], 33, 0.9);
  ink(COL.pink, 3.5);
  cx.save(); cx.globalAlpha = 0.3; cx.fillStyle = COL.pinkD; cx.fillRect(x + 10 + lean * 0.5, by - 46, 10, 44); cx.restore();
  // paper sleeve
  poly([[x - 23, by - 4], [x - 23 + lean * 0.1, by - 18], [x + 23 + lean * 0.1, by - 18], [x + 23, by - 4]], 34, 0.6);
  ink(COL.cream, 3);
  line(x - 21, by - 11, x + 21, by - 11, 3, COL.navy);
  if (p.back) { if (p.dashT > 0) for (let i = 0; i < 3; i++) line(x - 30 + i * 30, by - 60, x - 30 + i * 30, by - 80, 2.5); return; }
  // face
  const blink = (Math.floor(p.anim * 10 + 17) % 43) === 0;
  eye(x - 8 + f * 3 + lean * 0.6, by - 33, 5.5, 7.5, f, 0, blink, 35); eye(x + 6 + f * 3 + lean * 0.6, by - 33, 5.5, 7.5, f, 0, blink, 36);
  cx.beginPath(); cx.arc(x + f * 3 + lean * 0.6, by - 24, 4.5, 0.1, Math.PI - 0.1); cx.lineWidth = 2.5; cx.strokeStyle = COL.ink; cx.stroke();
  // speed lines on dash
  if (p.dashT > 0) for (let i = 0; i < 4; i++) line(x - f * (34 + i * 10), by - 44 + i * 12, x - f * (64 + i * 14), by - 44 + i * 12, 2.5);
}
function drawPlayer(p) {
  if (p.down) { drawGhost(p); return; }
  if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0 && !p.dashT) return;
  // shadow
  cx.fillStyle = 'rgba(27,26,34,0.18)'; cx.beginPath(); cx.ellipse(p.x, p.y, 20, 4.5, 0, 0, 7); cx.fill();
  cx.save(); cx.translate(p.x, p.y); cx.scale(1.2, 1.2); cx.translate(-p.x, -p.y);
  if (p.id === 0) drawNib(p); else drawSmudge(p);
  cx.restore();
}
function drawGhost(p) {
  cx.save(); cx.globalAlpha = 0.75;
  const x = p.x, y = p.y - 30 + Math.sin(p.anim * 3) * 4;
  // little wings
  const fl = Math.sin(p.anim * 14) * 6;
  ell(x - 22, y - 6 - fl, 12, 7, 41, 0.6); ink(COL.cream, 2.5);
  ell(x + 22, y - 6 + fl, 12, 7, 42, 0.6); ink(COL.cream, 2.5);
  ell(x, y, 17, 20, 43, 1); ink(p.id === 0 ? COL.gold : COL.pink, 3);
  // X eyes
  [[-6, -4], [6, -4]].forEach(([ex, ey]) => { line(x + ex - 3, y + ey - 3, x + ex + 3, y + ey + 3, 2.5); line(x + ex + 3, y + ey - 3, x + ex - 3, y + ey + 3, 2.5); });
  // halo
  cx.beginPath(); cx.ellipse(x, y - 28, 12, 4, 0, 0, 7); cx.lineWidth = 3; cx.strokeStyle = COL.gold; cx.stroke();
  cx.restore();
  text('HELP!', x, y - 46, 16, { col: COL.cream });
}
// The waiting partner sitting with their pocket phone (puzzle rooms).
function drawWaiting(p) {
  const q = Object.assign({}, p, { vx: 0, onG: true, shootT: 0, dashT: 0, inv: 0 });
  if (p.id === 0) drawNib(q); else drawSmudge(q);
  const hx = p.x + 18 * p.face, hy = p.y - 40;
  polyS([[hx - 7, hy - 11], [hx + 7, hy - 11], [hx + 7, hy + 11], [hx - 7, hy + 11]], 51, 0.4); ink(COL.gold, 2.5);
  cx.fillStyle = '#cfe6d8'; cx.fillRect(hx - 4, hy - 8, 8, 10);
  if (Math.floor(p.anim * 4) % 2) text('♪', hx + 12, hy - 18, 12, { col: COL.ink, stroke: false });
}

// ---------- Paper, grain and vignette ----------
let grainCanvas = null;
function makeGrain() {
  grainCanvas = document.createElement('canvas'); grainCanvas.width = grainCanvas.height = 256;
  const g = grainCanvas.getContext('2d'), id = g.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = Math.random() < 0.5 ? 40 : 0; }
  g.putImageData(id, 0, 0);
}
