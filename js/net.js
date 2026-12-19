// Ink Trouble — two-phone play. The host phone runs the game; the other phone sends its own
// player's movement and draws what the host sends ~30 times a second.
// Transport: PeerJS (WebRTC) with a 4-letter room code. ?net=bc uses BroadcastChannel for testing.
'use strict';
const CODE_LETTERS = 'ACDEFHJKMNPRTUVWXY';
const PEER_PREFIX = 'inktrouble-v1-';
const NET = {
  peer: null, rel: null, unr: null, bc: null, code: '', status: '', connected: false, role: 'none',
  hostRole: 0, gotSnap: false, sendT: 0, lastHeard: 0, epoch: -1, error: '',
  transport: /net=bc/.test(location.search) ? 'bc' : 'peer',
  newCode() { let c = ''; for (let i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]; return c; },
  host(role) {
    this.close(); this.role = 'host'; this.hostRole = role; this.code = this.newCode(); this.status = 'Opening a room...'; this.error = '';
    if (this.transport === 'bc') { this.openBC(); this.status = 'Waiting for your partner...'; return; }
    if (typeof Peer === 'undefined') { this.status = 'Online play needs the internet.'; this.error = 'nopeer'; return; }
    const tryOpen = () => {
      this.peer = new Peer(PEER_PREFIX + this.code, { debug: 0 });
      this.peer.on('open', () => { this.status = 'Waiting for your partner...'; });
      this.peer.on('connection', c => this.attach(c));
      this.peer.on('error', e => {
        if (e.type === 'unavailable-id') { this.peer.destroy(); this.code = this.newCode(); tryOpen(); return; }
        this.status = 'Connection problem (' + e.type + '). Check your internet and try again.'; this.error = e.type;
      });
      this.peer.on('disconnected', () => { if (!this.connected && this.peer && !this.peer.destroyed) this.peer.reconnect(); });
    };
    tryOpen();
  },
  join(code) {
    this.close(); this.role = 'client'; this.code = code; this.status = 'Looking for room ' + code + '...'; this.error = '';
    if (this.transport === 'bc') { this.openBC(); this.raw(['hello', 1]); return; }
    if (typeof Peer === 'undefined') { this.status = 'Online play needs the internet.'; this.error = 'nopeer'; return; }
    this.peer = new Peer({ debug: 0 });
    this.peer.on('open', () => {
      this.attach(this.peer.connect(PEER_PREFIX + code, { label: 'r', reliable: true, serialization: 'json' }));
      this.attach(this.peer.connect(PEER_PREFIX + code, { label: 'u', reliable: false, serialization: 'json' }));
    });
    this.peer.on('error', e => {
      this.status = e.type === 'peer-unavailable' ? 'No room called ' + code + '. Check the code with your partner.' : 'Connection problem (' + e.type + ').';
      this.error = e.type;
    });
  },
  attach(c) {
    if (c.label === 'u') this.unr = c; else this.rel = c;
    c.on('open', () => { if (this.role === 'client' && c.label === 'r') this.raw(['hello', 1]); });
    c.on('data', d => this.onData(d));
    c.on('close', () => this.lost());
    c.on('error', () => this.lost());
  },
  openBC() {
    this.bc = new BroadcastChannel('ink-' + this.code);
    this.bc.onmessage = e => { if (e.data.from !== this.role) this.onData(e.data.d); };
  },
  raw(d, unreliable) {
    if (this.bc) { this.bc.postMessage({ from: this.role, d }); return; }
    const c = unreliable && this.unr && this.unr.open ? this.unr : this.rel;
    if (c && c.open) try { c.send(d); } catch (e) { }
  },
  send(type, payload) { if (MODE !== 'local') this.raw([type, payload], type === 'st' || type === 'snap'); },
  lost() { if (this.connected) { this.connected = false; this.status = 'Your partner disconnected.'; } },
  close() {
    try { if (this.peer) this.peer.destroy(); } catch (e) { }
    try { if (this.bc) this.bc.close(); } catch (e) { }
    this.peer = this.rel = this.unr = this.bc = null; this.connected = false; this.gotSnap = false; this.epoch = -1;
  },
  invite() {
    const msg = 'Come fight cartoon bosses with me in Ink Trouble! Open the app, tap JOIN A GAME and type the room code: ' + this.code;
    if (window.AndroidBridge && AndroidBridge.share) AndroidBridge.share(msg);
    else if (navigator.share) navigator.share({ text: msg }).catch(() => { });
    else if (navigator.clipboard) navigator.clipboard.writeText(msg).then(() => toast('Invite copied! Paste it to your partner.')).catch(() => { });
  },
  onData(d) {
    if (!Array.isArray(d)) return;
    const [type, p] = d; this.lastHeard = performance.now();
    if (this.role === 'host') {
      if (type === 'hello') { this.connected = true; this.raw(['welcome', { role: 1 - this.hostRole }]); startOnline('host', this.hostRole); }
      else if (type === 'st') applyRemoteState(p);
      else if (type === 'ev') hostEvent(p);
      else if (type === 'bye') this.lost();
    } else if (this.role === 'client') {
      if (type === 'welcome') { this.connected = true; startOnline('client', p.role); }
      else if (type === 'snap') applySnap(p);
      else if (type === 'evs') p.forEach(clientEvent);
      else if (type === 'ev') clientEvent(p);
      else if (type === 'bye') this.lost();
    }
  },
  tick(dt) {
    if (MODE === 'local' || !this.connected) return;
    this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 1 / 30;
    if (MODE === 'host') { this.raw(['snap', buildSnap()], true); if (outEvents.length) { this.raw(['evs', outEvents]); outEvents = []; } }
    else if (this.gotSnap) { const p = S.players[ME]; this.raw(['st', [Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.face, p.onG ? 1 : 0, +p.dashT.toFixed(3), +p.shootT.toFixed(2), +(p.rx || 0).toFixed(2), Math.round(p.rh || 0)]], true); }
  }
};

const rnd1 = v => typeof v === 'number' ? Math.round(v * 10) / 10 : v;
const packObj = o => { const r = {}; for (const k in o) r[k] = rnd1(o[k]); return r; };
let EPOCH = 0; // bumps whenever the host places players, so the other phone copies its own position once
function buildSnap() {
  const b = S.boss;
  return {
    st: S.st, sg: S.stage, stT: rnd1(S.stT), rd: S.ready, pa: S.paused ? 1 : 0, ep: EPOCH, bn: S.banner,
    pl: S.players.map(p => [Math.round(p.x), Math.round(p.y), Math.round(p.vx), p.face, p.onG ? 1 : 0, rnd1(p.dashT), p.down ? 1 : 0, rnd1(p.inv), p.hp, rnd1(p.shootT), p.waiting ? 1 : 0, rnd1(p.skillCd), rnd1(p.rx || 0), Math.round(p.rh || 0)]),
    b: b ? { def: b.def, x: b.x, bw: b.bw, hp: rnd1(b.hp), maxHp: b.maxHp, phase: b.phase, flash: rnd1(b.flash), exposed: b.exposed, exposeT: rnd1(b.exposeT), tele: rnd1(b.tele), arm: rnd1(b.arm), mouth: rnd1(b.mouth), slam: rnd1(b.slam), blast: rnd1(b.blast), door: rnd1(b.door), deathT: rnd1(b.deathT), plates: b.plates } : null,
    bl: S.bullets.map(packObj), sh: S.shots.map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.vx), Math.round(s.vy), s.o]),
    le: S.ledges.map(packObj), pu: S.puddles.map(packObj), fl: S.flood, pe: S.pend,
    pz: S.pz ? { pi: S.pz.pi, seg: S.pz.seg, t: rnd1(S.pz.t), wt: S.pz.wt, got: S.pz.got, door: S.pz.door, plates: S.pz.plates, inDoor: S.pz.inDoor, pulled: S.pz.pulled, oops: S.pz.oops } : null,
    rn: S.rn ? { i: S.rn.i, row: S.rn.row, endAt: S.rn.endAt, dist: rnd1(S.rn.dist), sp: rnd1(S.rn.sp), lives: S.rn.lives, stars: S.rn.stars, wave: rnd1(S.rn.wave), t: rnd1(S.rn.t), obs: S.rn.obs.map(packObj) } : null,
    story: S.story, stats: S.stats, mg: S.mg
  };
}
function applySnap(n) {
  const first = !NET.gotSnap; NET.gotSnap = true;
  const prevSt = S.st;
  S.st = n.st; S.stage = n.sg; S.stT = n.stT; S.ready = n.rd; S.paused = !!n.pa; S.banner = n.bn;
  n.pl.forEach((a, i) => {
    const p = S.players[i];
    const mine = i === ME;
    if (!mine || n.ep !== NET.epoch) { if (!mine) { p.tx = a[0]; p.ty = a[1]; if (first || n.ep !== NET.epoch) { p.x = a[0]; p.y = a[1]; } } else { p.x = a[0]; p.y = a[1]; p.vx = 0; p.vy = 0; } }
    if (!mine) { p.trx = a[12]; p.trh = a[13]; if (p.rx === undefined || n.ep !== NET.epoch) { p.rx = a[12]; p.rh = a[13]; } }
    else if (n.ep !== NET.epoch) { p.rx = p.rl = a[12]; p.rh = 0; p.rvy = 0; }
    if (!mine) { p.vx = a[2]; p.face = a[3]; p.onG = !!a[4]; p.dashT = a[5]; p.shootT = a[9]; p.skillCd = a[11]; }
    p.down = !!a[6]; p.inv = a[7]; p.hp = a[8]; p.waiting = !!a[10];
  });
  NET.epoch = n.ep;
  if (n.b) { const anim = S.boss && S.boss.def === n.b.def ? S.boss.anim : 0; S.boss = Object.assign({ anim }, n.b); } else S.boss = null;
  S.bullets = n.bl; S.shots = n.sh.map(a => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], o: a[4] }));
  S.ledges = n.le; S.puddles = n.pu; S.flood = n.fl; S.pend = n.pe;
  S.pz = n.pz; S.stats = n.stats; S.mg = n.mg; S.story = n.story;
  S.rn = n.rn;
  if (prevSt !== S.st) onStateChange(prevSt, S.st);
}
function applyRemoteState(a) {
  const p = S.players[1 - NET.hostRole];
  p.trx = a[8]; p.trh = a[9];
  p.tx = a[0]; p.ty = a[1]; p.vx = a[2]; p.vy = a[3]; p.face = a[4]; p.onG = !!a[5]; p.dashT = a[6];
  if (p.x === 0 && p.y === G) { p.x = a[0]; p.y = a[1]; }
}
function hostEvent(e) {
  const who = 1 - NET.hostRole, [k, a, b] = e;
  if (k === 'ledge') { S.ledges.push(a); while (S.ledges.length > 3) S.ledges.shift(); spawnFx('inkburst', a.x, a.y); SFX.play('ledge'); }
  else if (k === 'act') cardAction(who, a);
  else if (k === 'rsk' && S.rn) RN.skill(who, a);
  else if (k === 'erase' && S.pz && b === S.pz.seg) { if (!(S.pz.wt[a] > 0)) { const D = PZ.def(); S.pz.wt[a] = a[0] === 'b' ? 3 : (D.wallTime || 4); fx('erase', S.players[who].x, S.players[who].y - 40); } }
  else if (k === 'goal' && S.pz && a === S.pz.seg && S.st === 'puzzle' && !S.pz.pulled) PZ.goal();
  else if (k === 'oops' && S.pz) S.pz.oops[who]++;
  else if (k === 'star' && S.pz && b === S.pz.seg) S.pz.got[a] = 1;
  else if (k === 'mg') S.mg[who] = Math.max(S.mg[who], a | 0);
}
function clientEvent(e) {
  const k = e[0], me = S.players[ME];
  if (k === 'fx') spawnFx(e[1], e[2], e[3], e[4]);
  else if (k === 'sfx') SFX.play(e[1], e[2]);
  else if (k === 'shake') SHAKE = Math.max(SHAKE, e[1]);
  else if (k === 'cd') me.skillCd = 0;
  else if (k === 'kb') { me.vx = e[1][0]; me.vy = e[1][1]; }
  else if (k === 'rev') me.vy = -300;
}
