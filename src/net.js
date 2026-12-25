// Two-phone play. One phone hosts and runs the rules. Each phone moves its own character.
// Joins with a 4-letter room code over PeerJS (WebRTC). ?net=bc links two tabs for testing.
import { G, H, R, NETX, VIEW, ev } from './core.js';
import { resumeInfo, snap, applySnap, packMe, unpackThem, onState } from './game.js';
const LETTERS = 'ACDEFHJKMNPRTUVWXY', PREFIX = 'inktrouble-v4-';
const bcMode = typeof location !== 'undefined' && /net=bc/.test(location.search);
export const NET = {
  peer: null, rel: null, unr: null, bc: null, code: '', status: '', connected: false, role: '', hostRole: 0, t: 0, heard: 0, on() { }, met() { }, tries: null,
  say(s, bad) { this.status = s; this.bad = !!bad; this.on(); },
  newCode() { let c = ''; for (let i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return c; },
  host(who) {
    this.close(); this.role = 'host'; this.hostRole = who; this.code = this.newCode(); this.say('Opening a room...');
    if (bcMode) { this.openBC(); this.say('Waiting for your partner...'); return; }
    if (!window.Peer) { this.say('Online play needs the internet. Check your connection and reload.', 1); return; }
    const open = () => {
      const p = this.peer = new window.Peer(PREFIX + this.code, { debug: 0 });
      p.on('open', () => this.say('Waiting for your partner...')); p.on('connection', c => this.attach(c));
      p.on('error', e => { if (e.type === 'unavailable-id') { p.destroy(); this.code = this.newCode(); open(); return; } if (!this.connected) this.say('Connection problem. Check your internet and try again.', 1); });
      p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch (e) { } }, 1000); });
    };
    open();
  },
  join(code) {
    this.close(); this.role = 'client'; this.code = code; this.say('Looking for room ' + code + '...');
    if (bcMode) { this.openBC(); this.raw(['hello', 4]); return; }
    if (!window.Peer) { this.say('Online play needs the internet. Check your connection and reload.', 1); return; }
    const p = this.peer = new window.Peer({ debug: 0 });
    p.on('open', () => { this.attach(p.connect(PREFIX + code, { label: 'r', reliable: true, serialization: 'json' })); this.attach(p.connect(PREFIX + code, { label: 'u', reliable: false, serialization: 'json' })); });
    p.on('error', e => { if (!this.connected) this.say(e.type === 'peer-unavailable' ? 'No room called ' + code + '. Check the code, and reload the page on both phones.' : 'Connection problem. Check your internet and try again.', 1); });
  },
  attach(c) {
    if (c.label === 'u') this.unr = c; else this.rel = c;
    c.on('open', () => { if (this.role === 'client' && c.label === 'r') this.raw(['hello', 4]); });
    c.on('data', d => this.data(d)); const lost = () => { if (this.rel === c) this.lost(); }; c.on('close', lost); c.on('error', lost);
  },
  openBC() { this.bc = new BroadcastChannel('ink4-' + this.code); this.bc.onmessage = e => { if (e.data.f !== this.role) this.data(e.data.d); }; },
  raw(d, un) { if (this.bc) { this.bc.postMessage({ f: this.role, d }); return; } const c = un && this.unr && this.unr.open ? this.unr : this.rel; if (c && c.open) try { c.send(d); } catch (e) { } },
  lost() { if (!this.connected) return; this.connected = false; if (this.role === 'host') { this.say('Your partner dropped out. They can join again with code ' + this.code + '.'); } else { this.say('Lost the connection. Trying again...'); this.retry(40); } if (G.kind || G.st === 'story') H.pause(true); },
  retry(n) { if (this.connected || this.role !== 'client') return; if (!n) { this.say('Could not reconnect. Join again with code ' + this.code + '.', 1); return; } const c = this.code; this.join(c); this.say('Reconnecting...'); this.tries = setTimeout(() => { if (!this.connected) this.retry(n - 1); }, 4500); },
  close() { clearTimeout(this.tries); try { if (this.peer) { const p = this.peer; this.peer = null; p.destroy(); } } catch (e) { } try { if (this.bc) this.bc.close(); } catch (e) { } this.rel = this.unr = this.bc = null; this.connected = false; NETX.out = []; },
  leave() { this.raw(['bye']); this.close(); this.role = ''; NETX.role = 'local'; },
  data(d) {
    if (!Array.isArray(d)) return; const [k, a, b] = d; this.heard = performance.now();
    if (k === 'bye') { this.lost(); return; }
    if (this.role === 'host') {
      if (k === 'hello') {
        const back = !!G.kind || G.st === 'story'; this.connected = true; NETX.role = 'host'; NETX.me = this.hostRole; NETX.out = []; this.raw(['welcome', 1 - this.hostRole, G.diff]); this.say('Connected!'); this.met();
        if (!back) ev('menu'); else if (G.last) { this.raw(['ev', [G.kind ? ['stage', { ...G.last[1], ep: G.epoch }] : ['story', G.story && G.story.id === 'end' ? -1 : G.stage], ['resume', resumeInfo(1 - this.hostRole)]]]); H.pause(false); H.banner('BACK TOGETHER!'); }
      } else if (k === 'st') { if (b === undefined || b === G.epoch) unpackThem(a); }
      else if (k === 'rq') { if (R[a[0]]) R[a[0]](1 - this.hostRole, ...a.slice(1)); }
    } else if (this.role === 'client') {
      if (k === 'welcome') { this.connected = true; this.heard = performance.now(); NETX.role = 'client'; NETX.me = a; G.diff = b; this.say('Connected!'); this.met(); }
      else if (k === 'sn') { if (this.connected) applySnap(a); }
      else if (k === 'ev') for (const [n, ...r] of a) { if (H[n]) H[n](...r); }
    }
  },
  tick(dt) {
    if (!this.connected) return;
    if (performance.now() - this.heard > 8000) { this.lost(); return; } // phone locked or signal gone
    if (this.role === 'host' && NETX.out.length) { this.raw(['ev', NETX.out]); NETX.out = []; }
    this.t -= dt; if (this.t > 0) return; this.t = 1 / 25;
    if (this.role === 'host') this.raw(['sn', snap()], 1); else this.raw(['st', packMe(), G.hostEpoch], 1);
  }
};
NETX.sendReq = a => NET.raw(['rq', a]);
