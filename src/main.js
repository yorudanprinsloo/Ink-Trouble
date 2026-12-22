// Start here: sets up the 3D view and runs the loop.
import { G, NETX, H, R, ctl } from './core.js';
import { tick, LOCAL } from './game.js';
import { bot } from './cpu.js';
import { NET } from './net.js';
import { initView, draw, V } from './view.js';
import { portraits } from './portraits.js';
import { readInput, drawUI, setFaces, mine } from './ui.js';
import { MUS } from './audio.js';
(async () => {
if (document.fonts) await Promise.race([Promise.all([document.fonts.load('40px Ranchers'), document.fonts.load('700 20px Josefin')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
initView(document.getElementById('c')); setFaces(portraits(V.ren)); MUS.start('title');
let last = performance.now(), override = null;
function step(dt) {
  const n = Math.max(1, Math.ceil(dt * 60 - 0.05)), h = dt / n, raw = readInput(dt); let inp = [{}, {}];
  for (let i = 0; i < n; i++) { const me = i ? { ...raw, jp: false, sk: false, lc: 0 } : raw; if (override) inp = override(h); else { inp[mine()] = me; if (NETX.role === 'local' && G.kind) inp[1 - LOCAL.active] = bot(G.p[1 - LOCAL.active], h); } tick(h, inp); }
  NET.tick(dt);
}
function frame(now) { requestAnimationFrame(frame); if (window.__ink.stop) return; const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now; step(dt); draw(dt, Math.min(ms, 100), 0); drawUI(dt); }
window.__ink = { G, H, R, NET, NETX, V, LOCAL, bot, step, draw, drawUI, stop: false, drive(f) { override = f; } };
requestAnimationFrame(frame);
})();
