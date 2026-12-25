// The three co-op puzzle levels, plus the arenas. Two paths run side by side: Nib's on the
// left, Smudge's on the right. d is distance walked forward; the world's z is -d.
import { clamp, hyp, G, NIB, SMUDGE, rng } from './core.js';

export function builder(world) {
  const L = { world, el: [], hints: [], cps: [], split: [], areas: [], id: {} };
  const add = o => { o.i = L.el.length; if (o.id) L.id[o.id] = o.i; L.el.push(o); return o; };
  const B = {
    L, add,
    box: (x, d, w, l, top, o) => add({ t: 'box', x, z: -(d + l / 2), w, l, top, h: 1.2, st: 'desk', ...o }),
    // moves from its resting place to `to` while its signal is on
    mov: (x, d, w, l, top, to, when, o) => add({ t: 'mov', x, z: -(d + l / 2), w, l, top, h: 0.7, st: 'ruler', to: { x: to.x ?? x, top: to.top ?? top, z: to.d === undefined ? -(d + l / 2) : -(to.d + l / 2) }, when, spd: 0.8, ...o }),
    draw: (x, d, w, l, top, time, o) => add({ t: 'draw', x, z: -(d + l / 2), w, l, top, h: 0.5, st: 'ink', time: time || 0, ...o }),
    wall: (x, d, w, time, o) => add({ t: 'wall', x, z: -(d + 0.6), w, l: 1.2, h: 6.5, time: time || 0, base: 0, ...o }),
    door: (x, d, w, when, o) => B.mov(x, d, w, 0.9, (o && o.base || 0) + 6.5, { top: (o && o.base || 0) - 0.2 }, when, { h: 6.5, st: 'door', spd: 0.9, ...o }),
    plate: (x, d, top, sig, who, latch, o) => add({ t: 'plate', x, z: -d, top, sig, who, latch: !!latch, r: 1.25, ...o }),
    launch: (x, d, top, sig, who, to) => { const T = to.T || 1.35; add({ t: 'launch', x, z: -d, top, sig, who, r: 1.5, v: [(to.x - x) / T, (to.top - top + 14 * T * T) / T, (-to.d + d) / T] }); },
    gear: (x, d, r, top, w, o) => add({ t: 'gear', x, z: -d, r, top, h: 0.8, w, ...o }),
    orb: (x, d, rad, a0, w, top, when, o) => add({ t: 'orb', x, z: -d, rad, a0, w, top, h: 0.5, r: 1.9, when, ...o }),
    bounce: (x, d, top, v, when) => add({ t: 'bounce', x, z: -d, top, v, when, r: 1.5 }),
    pend: (x, d, top, amp, per, off, ph) => add({ t: 'pend', x, z: -d, top, amp, per, off, ph: ph || 0 }),
    keys: (id, x, d, top, who, n) => add({ t: 'keys', id, x, z: -d, top, who, n, sig: id }),
    board: (x, d, y, of, who, kind) => add({ t: 'board', x, z: -d, y, of, who, kind: kind || 'keys' }),
    dial: (id, x, d, y) => add({ t: 'dial', id, x, z: -d, y, sig: id }),
    logic: (sig, inp) => add({ t: 'logic', sig, inp }),
    // on while every input has been on for T seconds, such as both friends sitting in a toaster
    hold: (sig, inp, T) => add({ t: 'hold', sig, inp, T }),
    // the floor moves: v0 units a second, or v1 while its signal is on. Forward is plus.
    belt: (x, d, w, l, top, v0, when, v1, o) => add({ t: 'belt', x, z: -(d + l / 2), w, l, top, h: 1, v0, v1: v1 ?? v0, when, ...o }),
    // flames that go out while `off` is on, or that come and go by themselves (per, ph, duty)
    fire: (x, d, w, l, top, off, o) => add({ t: 'fire', x, z: -(d + l / 2), w, l, top, off, ...o }),
    steam: (x, d, top, h, when, o) => add({ t: 'steam', x, z: -d, top, h, when, r: 1.35, ...o }),
    roll: (x, d0, d1, w, top, per, ph) => add({ t: 'roll', x, z: -(d0 + d1) / 2, d0, d1, w, top, per, ph: ph || 0 }),
    bump: (x, d, top, r) => add({ t: 'bump', x, z: -d, top, r: r || 0.9 }),
    // one shared pot: one friend knows what goes in next, the other knows who has to throw it
    soup: (id, x, d, y, n) => add({ t: 'soup', id, x, z: -d, y, n, sig: id }),
    bins: (x, d, top, who, of) => add({ t: 'bins', x, z: -d, top, who, of }),
    // there only in the dark (dk) or only in the light
    flip: (x, d, w, l, top, dk, o) => add({ t: 'flip', x, z: -(d + l / 2), w, l, top, h: 1.1, dk: !!dk, ...o }),
    // a platform that copies how `who` walks around on their mat at px, pd
    pup: (x0, x1, d0, d1, top, who, px, pd, o) => add({ t: 'pup', x: (x0 + x1) / 2, z: -d0, x0, x1, d0, d1, top, h: 0.6, w: 4, l: 4, who, px, pd, ps: 2.4, ...o }),
    shelf: (id, x, d, top, who, rounds) => add({ t: 'shelf', id, x, z: -d, top, who, rounds, n: 5, sig: id }),
    // waits for every stop on its way to be cleared
    train: (id, x, d0, d1, top, w, l, spd, when, stops, foes) => add({ t: 'train', id, x, z: -d0, d0, d1, top, w, l, h: 1.4, spd, when, stops, foes: foes || [] }),
    both: (sig, x, d, w, l, top) => add({ t: 'both', sig, x, z: -d, w, l, top }),
    // there only while the friends are level with each other
    tile: (x, d, w, l, top, o) => add({ t: 'tile', x, z: -(d + l / 2), w, l, top, h: 0.5, ...o }),
    dots: (id, x, d, top, who, n) => add({ t: 'dots', id, x, z: -d, top, who, n, sig: id }),
    chase: (d0, d1, sp, sig) => add({ t: 'chase', d0, d1, sp, sig, x: 0, z: -d0, top: 0 }),
    page: (x, d, y) => add({ t: 'page', x, z: -d, y: y + 1, n: L.el.filter(e => e.t === 'page').length }),
    star: (x, d, y) => add({ t: 'star', x, z: -d, y: y + 1 }),
    foe: (k, x, d, top, w, l) => add({ t: 'foe', k, x, z: -d, top, w: w || 3, l: l || 3 }),
    arena: (d0, d1, w, top, sig, waves) => add({ t: 'arena', d0, d1, w, top, sig, waves }),
    exit: (x, d, top) => add({ t: 'exit', x, z: -d, top, r: 3 }),
    hint: (d0, d1, who, txt, until) => L.hints.push({ d0, d1, who, txt, until }),
    cp: (d, top, nx, sx, on) => L.cps.push({ d, top, x: [nx ?? -7, sx ?? 7], on }),
    split: (d0, d1) => L.split.push([d0, d1]),
    deco: (k, x, d, y, s, r, o) => add({ t: 'deco', k, x, z: -d, y: y || 0, s: s || 1, r: r || 0, ...o })
  };
  return B;
}

function inkDesk() {
  const b = builder(0); let L = b.L;
  // --- the drawer lip: meet the enemies
  b.cp(2, 0, -2, 2);
  b.box(0, -8, 24, 24, 0, { st: 'desk' });
  b.star(-5, 5, 0); b.star(5, 5, 0); b.star(0, 9, 0); b.foe('sketch', 5, 9, 0, 5, 4); b.foe('crab', -5, 9, 0, 5, 4);
  b.hint(-9, 8, -1, 'Grey pencil doodles are for SMUDGE. Paper crabs are for NIB. You shoot them automatically.');
  // --- 1. draw my bridge, rub out your wall
  b.split(15, 110);
  b.box(-7, 16, 6, 36, 0, { st: 'book', c: 0 }); b.wall(-7, 40, 6, 0, { id: 'w1' });
  b.box(7, 16, 6, 8, 0, { st: 'book', c: 1 }); b.draw(7, 24, 3.6, 16, 0, 0, { id: 'b1' }); b.box(7, 40, 6, 20, 0, { st: 'book', c: 2 });
  b.star(7, 32, 0); b.star(-7, 36, 0); b.star(-7, 45, 0);
  b.hint(15, 44, NIB, 'See the dotted bridge on Smudge\'s side? Tap INK to draw it in!', 'b1');
  b.hint(15, 26, SMUDGE, 'No way across! Nib has to draw your bridge.', 'b1');
  b.hint(30, 41, NIB, 'Only Smudge can rub out this pencil wall.', 'w1');
  b.hint(38, 52, SMUDGE, 'Now pay it back. Tap RUB to clear Nib\'s wall!', 'w1');
  b.cp(20, 0); b.cp(47, 0);
  // --- 2. hold the bridge for me
  b.plate(7, 56, 0, 'p1', SMUDGE); b.mov(-7, 52, 4, 16, -7, { top: 0 }, 'p1', { st: 'ruler' });
  b.box(-7, 68, 6, 18, 0, { st: 'book', c: 1 }); b.plate(-7, 72, 0, 'p2', NIB, true); b.mov(7, 60, 4, 16, -7, { top: 0 }, 'p2', { st: 'ruler' });
  b.box(7, 76, 6, 10, 0, { st: 'book', c: 0 }); b.star(-7, 60, 0); b.star(7, 68, 0);
  b.hint(50, 60, SMUDGE, 'Stand on the button and STAY there. It holds Nib\'s ruler up.', 'p2');
  b.hint(46, 68, NIB, 'Wait for Smudge to hold your bridge up, then run!', 'p2');
  b.hint(68, 80, NIB, 'Your turn. Hop on the button to raise Smudge\'s bridge.', 'p2');
  b.cp(79, 0);
  // --- 3. both at once: fading ink, walls that grow back
  b.box(-7, 86, 6, 24, 0, { st: 'book', c: 2 });
  b.draw(7, 88, 4, 4.5, 0, 8); b.draw(7, 95, 4, 4.5, 0, 8); b.draw(7, 102, 4, 4.5, 0, 8);
  b.wall(-7, 92, 6, 7); b.wall(-7, 104, 6, 7); b.star(7, 97, 0); b.star(-7, 98, 0);
  b.hint(80, 109, NIB, 'Ink fades fast! Keep drawing stones for Smudge while they clear your walls.', 'a1x');
  b.hint(80, 109, SMUDGE, 'Hop the ink stones, and rub out Nib\'s walls as you go. They grow back!', 'a1x');
  // --- 4. ambush
  b.box(0, 109, 22, 32, 0, { st: 'desk' }); b.cp(112, 0, -3, 3);
  b.arena(112, 128, 20, 0, 'a1', [['sketch', 'crab', 'sketch'], ['plane', 'plane', 'crab'], ['clip', 'sketch', 'crab']]);
  b.door(0, 129, 22, 'a1'); b.hint(111, 129, -1, 'Ambush! If a paperclip grabs your partner, shoot it off them!', 'a1');
  b.cp(132, 0, -4, 4);
  // --- 5. ruler catapult
  b.split(131, 157);
  b.launch(7, 137, 0, 'p3', SMUDGE, { x: 7, d: 149, top: 7 }); b.plate(-7, 137, 0, 'p3', NIB);
  b.box(7, 144, 6, 14, 7, { st: 'book', c: 1, h: 5 }); b.plate(7, 152, 7, 'p4', SMUDGE, true);
  b.mov(-7, 141, 5, 3.4, -4, { top: 1.8 }, 'p4', { st: 'book', c: 0, h: 1.6 }); b.mov(-7, 144.6, 5, 3.4, -5, { top: 3.6 }, 'p4', { st: 'book', c: 1, h: 1.6, spd: 0.7 });
  b.mov(-7, 148.2, 5, 3.4, -6, { top: 5.4 }, 'p4', { st: 'book', c: 2, h: 1.6, spd: 0.6 }); b.box(-7, 151.8, 6, 6.2, 7, { st: 'book', c: 0, h: 5 });
  b.star(7, 146, 7); b.star(-7, 146, 4);
  b.hint(132, 142, SMUDGE, 'Climb on the catapult and yell when you\'re ready!', 'p4');
  b.hint(132, 142, NIB, 'When Smudge is on the catapult, STOMP the button!', 'p4');
  b.hint(143, 156, SMUDGE, 'Whee! Now hit the button to build Nib some stairs.', 'p4');
  b.cp(154, 7);
  // --- 6. leave together
  b.box(0, 157.9, 22, 24, 7, { st: 'desk' }); b.cp(160, 7, -3, 3);
  b.plate(-6, 165, 7, 'p5', NIB); b.plate(6, 165, 7, 'p6', SMUDGE); b.logic('fin', ['p5', 'p6']); b.door(0, 169, 22, 'fin', { base: 7 });
  b.hint(158, 169, -1, 'Two locks, one door. Both of you, on the buttons, at the same time.', 'fin');
  b.exit(0, 176, 7); b.page(9.6, -5.6, 0); b.page(-9, 126, 4.8); b.page(-10, 180, 7);
  b.deco('inkwell', -11, 10, 0, 1.3); b.deco('inkwell', 10, 3, 0, 1); b.deco('pencils', 10.5, 113, 0, 1.2); b.deco('lamp', -34, 60, -12, 3); b.deco('lamp', 38, 140, -12, 3.4, 3); b.deco('mug', 30, 30, -12, 3); b.deco('mug', -30, 120, -12, 3.4);
  b.deco('pencil', 0, 60, -9, 3, 0.4); b.deco('pencil', 0, 98, -9, 3, -0.5); b.deco('eraser', -26, 90, -12, 3, 0.4); b.deco('pencils', -9.5, 176, 7, 1.3); b.deco('inkwell', 9, 177, 7, 1.4);
  return L;
}

function musicRoom() {
  const b = builder(1); const L = b.L;
  b.cp(2, 0, -2, 2);
  b.box(0, -8, 24, 22, 0, { st: 'stage' }); b.bounce(-4, 11, 0, 19); b.bounce(4, 11, 0, 19);
  b.box(0, 14, 24, 11, 5, { st: 'stage', h: 6 }); b.foe('crab', 0, 19, 5, 8, 3); b.star(-4, 11, 4); b.star(4, 11, 4); b.star(0, 20, 5);
  b.hint(-9, 13, -1, 'Bounce on the drums to get up there!'); b.cp(17, 5, -5, 5);
  // --- 1. secret tune: only your partner can see it
  b.split(24, 100);
  b.box(-7, 25, 8, 26, 5, { st: 'piano' }); b.box(7, 25, 8, 26, 5, { st: 'piano' });
  b.keys('k1', -7, 30, 5, NIB, 4); b.board(8.6, 34, 8.4, 'k1', SMUDGE); b.door(7, 36, 8, 'k1', { base: 5 });
  b.hint(25, 35, SMUDGE, 'Only YOU can see the tune. Call the colours out to Nib in order!', 'k1');
  b.hint(25, 35, NIB, 'Step on the keys in the right order. Smudge can see the tune, you can\'t!', 'k1');
  b.door(-7, 36, 8, 'k2', { base: 5 }); b.keys('k2', 7, 42, 5, SMUDGE, 5); b.board(-8.6, 34.4, 8.4, 'k2', NIB);
  b.hint(26, 36, NIB, 'Swap! Now you can see Smudge\'s tune. Read it out.', 'k2');
  b.hint(37, 50, SMUDGE, 'Your turn on the keys. Listen to Nib!', 'k2');
  b.star(7, 38, 5); b.star(-7, 40, 5); b.cp(40, 5);
  // --- 2. spin the record for me
  b.orb(-7, 56.9, 5, 0, 1.15, 5, 'r1', { hub: 1 }); b.plate(7, 47.5, 5, 'r1', SMUDGE); b.orb(7, 56.9, 5, 0, -1.15, 5, 'r2', { hub: 1 }); b.box(-7, 64, 8, 36, 5, { st: 'piano' }); b.box(7, 64, 8, 12, 5, { st: 'piano' });
  b.plate(-7, 67, 5, 'r2', NIB); b.star(-12, 57, 5); b.star(12, 57, 5);
  b.hint(43, 52, SMUDGE, 'Hold the button to spin Nib\'s record. Let go to stop it!');
  b.hint(43, 60, NIB, 'Jump on the seat and shout when to stop and when to spin.');
  b.hint(64, 72, NIB, 'You made it! Hold the button and spin Smudge across.');
  b.cp(69, 5);
  // --- 3. metronomes and floating staves
  b.pend(-7, 78, 5, 3.2, 2.6); b.pend(-7, 84, 5, 3.2, 2.2, '', 1.2); b.pend(-7, 90, 5, 3.2, 1.9, '', 2.1); b.wall(-7, 95, 8, 0, { base: 5, id: 'w2' });
  b.draw(7, 78, 4, 4, 5.8, 9); b.draw(7, 84.5, 4, 4, 6.8, 9); b.draw(7, 91, 4, 4, 5.8, 9); b.box(0, 100, 24, 30, 5, { st: 'stage' });
  b.star(7, 86, 6.8); b.star(-7, 87, 5); b.foe('plane', 7, 72, 5, 6, 6); b.foe('plane', -7, 73, 5, 6, 6);
  b.hint(73, 99, NIB, 'Dodge the metronomes and keep drawing steps for Smudge!', 'w2'); b.hint(73, 99, SMUDGE, 'Hop across and rub out the wall blocking Nib.', 'w2');
  b.cp(103, 5, -3, 3);
  b.arena(102, 122, 22, 5, 'a2', [['crab', 'sketch', 'plane', 'crab'], ['shield', 'sketch', 'crab'], ['horn', 'clip', 'plane', 'plane'], ['shield', 'bomb', 'clip']]);
  b.door(0, 123, 24, 'a2', { base: 5 }); b.hint(102, 122, -1, 'Shield doodles: Smudge rubs the shield off, then Nib inks them.', 'a2'); b.cp(126, 5, -5, 5);
  // --- 4. duet
  b.split(129, 160);
  b.box(-7, 130, 8, 17, 5, { st: 'piano' }); b.box(7, 130, 8, 17, 5, { st: 'piano' });
  b.keys('k3', -7, 136, 5, NIB, 5); b.keys('k4', 7, 136, 5, SMUDGE, 5); b.board(8.6, 143, 8.6, 'k3', SMUDGE); b.board(-8.6, 143, 8.6, 'k4', NIB); b.logic('duet', ['k3', 'k4']);
  b.hint(129, 147, -1, 'DUET! You each hold the other one\'s tune. Talk to each other!', 'duet');
  b.star(-9, 133, 5); b.star(9, 133, 5);
  // --- 5. cymbal launch, both ways
  b.door(-7, 146, 8, 'duet', { base: 5 }); b.door(7, 146, 8, 'duet', { base: 5 });
  b.box(-7, 147, 8, 10, 5, { st: 'piano' }); b.box(7, 147, 8, 10, 5, { st: 'piano' });
  b.launch(-7, 153, 5, 'c1', NIB, { x: -7, d: 166, top: 12 }); b.plate(7, 151, 5, 'c1', SMUDGE);
  b.box(-7, 161, 8, 11, 12, { st: 'amp', h: 6 }); b.plate(-7, 169.5, 12, 'c2', NIB, true); b.bounce(7, 155, 5, 21.5, 'c2'); b.box(7, 158.5, 8, 13.5, 12, { st: 'amp', h: 6 });
  b.hint(147, 160, NIB, 'Stand on the cymbal. Smudge will send you flying!', 'c2'); b.hint(147, 158, SMUDGE, 'Is Nib on the cymbal? CRASH the button!', 'c2');
  b.hint(160, 172, NIB, 'Press the button to roll out a drum for Smudge.', 'c2'); b.cp(149, 5); b.cp(163, 12);
  b.box(0, 171.9, 24, 18, 12, { st: 'stage' }); b.cp(174, 12, -3, 3); b.exit(0, 183, 12); b.star(0, 177, 12);
  b.page(0, 10.6, 6.2); b.page(7, 56.9, 5); b.page(-10.4, 187, 12);
  b.deco('note', -20, 30, 6, 2); b.deco('note', 20, 60, 8, 2.4); b.deco('note', -22, 96, 9, 2); b.deco('horn', 34, 110, -10, 3.4, -0.7); b.deco('drum', -32, 60, -12, 5); b.deco('horn', -34, 150, -10, 3.6, 0.7); b.deco('drum', 32, 20, -12, 5); b.deco('record', 0, 57, -6, 5); b.deco('note', 0, 137, 9, 1.6); b.deco('drum', 30, 170, -10, 6);
  b.deco('drum', -10.5, 4, 0, 0.9); b.deco('horn', 10, 3, 0, 0.8, -0.6); b.deco('horn', -10, 186, 12, 1, 0.6); b.deco('horn', 10, 186, 12, 1, -0.6);
  return L;
}

function clockTower() {
  const b = builder(2); const L = b.L;
  b.cp(2, 0, -2, 2);
  b.box(0, -8, 24, 18, 0, { st: 'stone' }); b.gear(0, 15.2, 4.6, 1.2, 0.5); b.gear(6, 22.4, 3.6, 2.9, -0.7); b.gear(-2, 28.6, 4.2, 4.6, 0.6);
  b.box(0, 33.5, 24, 12, 6, { st: 'stone', h: 7 }); b.star(0, 15, 1.2); b.star(6, 22, 2.9); b.star(-2, 28.6, 4.6);
  b.hint(-9, 32, -1, 'Up the gears! They carry you round, so keep your feet moving.'); b.foe('bomb', 0, 38, 6, 8, 3); b.cp(35, 6, -4, 4);
  // --- 1. lift me, then I lift you
  b.split(44, 128);
  b.box(-7, 45.4, 8, 9, 6, { st: 'brass' }); b.box(7, 45.4, 8, 9, 6, { st: 'brass' });
  b.plate(-7, 47.5, 6, 'n1', NIB); b.mov(7, 54.5, 5, 4.5, 6, { top: 13 }, 'n1', { st: 'lift', spd: 0.45 }); b.mov(-7, 54.5, 5, 4.5, 6, { top: 13 }, 's1', { st: 'lift', spd: 0.45 });
  b.box(-7, 59.2, 8, 24, 13, { st: 'brass', h: 7 }); b.box(7, 59.2, 8, 24, 13, { st: 'brass', h: 7 }); b.plate(7, 62, 13, 's1', SMUDGE);
  b.hint(44, 54, NIB, 'Hold the button to winch Smudge up.'); b.hint(44, 59, SMUDGE, 'Ride the lift. Nib is winching you up!');
  b.hint(59, 66, SMUDGE, 'Now hold THIS button and winch Nib up.', 'dl'); b.star(-7, 57, 13); b.star(7, 57, 13); b.cp(48, 6); b.cp(61.5, 13);
  // --- 2. set the clock: you each know the other's number
  b.dial('dl', 0, 84, 17.5); b.plate(-7, 72, 13, 'h+', NIB); b.plate(7, 72, 13, 'm+', SMUDGE); b.board(-8.6, 79, 16.6, 'dl', NIB, 'dial'); b.board(8.6, 79, 16.6, 'dl', SMUDGE, 'dial');
  b.mov(-7, 83.2, 4, 12.8, 4, { top: 13 }, 'dl', { st: 'ruler' }); b.mov(7, 83.2, 4, 12.8, 4, { top: 13 }, 'dl', { st: 'ruler' });
  b.hint(66, 84, NIB, 'You turn the SHORT hand. Smudge knows where it goes. Tell them where the LONG hand goes!', 'dl');
  b.hint(66, 84, SMUDGE, 'You turn the LONG hand. Nib knows where it goes. Tell them where the SHORT hand goes!', 'dl');
  b.foe('plane', -7, 66, 13, 6, 6); b.foe('plane', 7, 66, 13, 6, 6);
  // --- 3. leapfrog doors
  b.box(-7, 95.9, 7, 32, 13, { st: 'brass' }); b.box(7, 95.9, 7, 32, 13, { st: 'brass' }); b.cp(97.5, 13);
  b.door(-7, 102, 7, 'j1', { base: 13 }); b.door(7, 102, 7, 'j2', { base: 13 }); b.door(-7, 110, 7, 'j3', { base: 13 }); b.door(7, 112, 7, 'j4', { base: 13 }); b.door(-7, 120, 7, 'j5', { base: 13 }); b.door(7, 122, 7, 'j6', { base: 13 });
  b.plate(7, 99, 13, 'j1', SMUDGE, true); b.plate(-7, 105.5, 13, 'j2', NIB, true); b.plate(7, 107, 13, 'j3', SMUDGE, true); b.plate(-7, 114, 13, 'j4', NIB, true); b.plate(7, 117, 13, 'j5', SMUDGE, true); b.plate(-7, 124.5, 13, 'j6', NIB, true);
  b.pend(-7, 112, 13, 3, 2.1); b.pend(7, 109.5, 13, 3, 2); b.pend(-7, 122, 13, 3, 1.8); b.pend(7, 120, 13, 3, 1.7);
  b.hint(96, 128, -1, 'Leapfrog! Your button opens my door, my button opens yours. Mind the pendulums.', 'j6'); b.star(-7, 118, 13); b.star(7, 114.5, 13); b.cp(107.5, 13); b.cp(116, 13);
  // --- 4. big ambush
  b.box(0, 127.8, 26, 30, 13, { st: 'stone' }); b.cp(130, 13, -3, 3);
  b.arena(130, 150, 24, 13, 'a3', [['bomb', 'sketch', 'crab', 'plane'], ['horn', 'horn', 'clip', 'sketch'], ['shield', 'shield', 'plane', 'plane'], ['clip', 'clip', 'bomb', 'shield', 'horn']]);
  b.door(0, 152, 26, 'a3', { base: 13 }); b.cp(155, 13, -5, 5);
  // --- 5. the last climb
  b.split(157, 191);
  b.box(-7, 157.7, 8, 9, 13, { st: 'brass' }); b.box(7, 157.7, 8, 2, 13, { st: 'brass' });
  b.draw(7, 161.6, 4, 4, 14.4, 8); b.draw(7, 167.4, 4, 4, 15.8, 8); b.draw(7, 173.2, 4, 4, 17.2, 8); b.box(7, 178.6, 8, 12, 18.4, { st: 'brass', h: 6 }); b.plate(7, 182, 18.4, 'z1', SMUDGE, true);
  for (let k = 0; k < 3; k++) b.mov(-7, 168 + k * 4.4, 5, 3.4, 4 - k, { top: 14.6 + k * 1.6 }, 'z1', { st: 'lift', spd: 0.8 - k * 0.12 });
  b.box(-7, 181.2, 8, 9.6, 18.4, { st: 'brass', h: 6 });
  b.hint(156, 181, NIB, 'Draw Smudge a stairway. Be quick, it fades!', 'z1'); b.hint(156, 176, SMUDGE, 'Climb the ink before it fades!', 'z1'); b.hint(178, 191, SMUDGE, 'Hit the button to bring Nib up!', 'z1');
  b.star(7, 170, 15.8); b.star(-7, 174, 16); b.cp(185, 18.4);
  b.box(0, 190.4, 26, 22, 18.4, { st: 'stone' }); b.cp(192, 18.4, -3, 3);
  b.plate(-8, 197, 18.4, 'y1', NIB); b.plate(8, 197, 18.4, 'y2', SMUDGE); b.logic('fin', ['y1', 'y2']); b.door(0, 201, 26, 'fin', { base: 18.4 }); b.exit(0, 207, 18.4); b.page(-7.4, 26.2, 4.6); b.page(10.7, 56.75, 9.4); b.page(-9.4, 160.5, 17.8);
  b.deco('cog', -26, 20, 2, 5); b.deco('cog', 26, 50, 8, 6); b.deco('cog', -28, 80, 14, 6); b.deco('cog', 28, 110, 14, 5); b.deco('cog', -26, 140, 18, 6); b.deco('cog', 27, 175, 20, 6); b.deco('bell', 0, 200, 34, 3); b.deco('cog', 0, 112, 4, 5); b.deco('cog', -25, 190, 24, 5);
  b.deco('pencils', -10, 3, 0, 1); b.deco('inkwell', 10, 3, 0, 1);
  return L;
}

export const ADV = [inkDesk, musicRoom, clockTower]; // levels2.js adds the rest

export const VALVE = [7, -0.5]; // where the Baron's two steam valves are: x (Nib's side is minus) and z
export function arenaLevel(world, boss) {
  const b = builder(world), L = b.L; L.arena = true; L.bossArena = !!boss;
  // the last boss tears strips out of the floor, so there it is five sheets that Nib can ink back in
  if (world === 5 && boss) for (let i = 0; i < 5; i++) b.draw((i - 2) * 5.6, -11, 5.5, 31, 0, 0, { strip: i, h: 0.6 });
  else b.box(0, -11, 32, 31, 0, { st: ['desk', 'stage', 'stone', 'tile', 'plank', 'sheet'][world], h: 2 }); b.cp(-4, 0, -2.5, 2.5);
  if (boss && world === 3) for (const w of [NIB, SMUDGE]) b.plate(w ? VALVE[0] : -VALVE[0], -VALVE[1], 0, 'v' + w, w, false, { hid: 'boil', r: 1.5 });
  if (boss && world === 0) { b.draw(-6, -5, 4.4, 4.4, 1.5, 7, { hid: 'flood' }); b.draw(6, -5, 4.4, 4.4, 1.5, 7, { hid: 'flood' }); }
  const k = [['inkwell', 'pencils'], ['drum', 'horn'], ['bell', 'cog'], ['jar', 'teapot'], ['block', 'teddy'], ['ball', 'pencils']][world];
  b.deco(k[0], -14, 16, 0, 1.3); b.deco(k[1], 14, 15, 0, 1.3); b.deco(k[1], -14.5, -8, 0, 1); b.deco(k[0], 14.5, -8, 0, 1);
  L.bound = { x: 13.5, z0: boss ? -8.5 : -14, z1: 9 };
  return L;
}

// Turn a level description into live, moving pieces.
export function prepare(L, seed) {
  const rnd = rng(seed);
  for (const e of L.el) {
    e.hw = (e.w || (e.r || 0) * 2) / 2; e.hd = (e.l || (e.r || 0) * 2) / 2; e.cx = e.x; e.cz = e.z; e.dx = e.dz = e.da = 0; e.on = false; if (e.t !== 'launch' && e.t !== 'bounce') e.v = 0;
    if (e.t === 'pad') { e.on = true; e.bot = e.top - e.h; } // party games draw these themselves
    if (e.t === 'box') { e.on = true; e.bot = e.top - e.h; }
    if (e.t === 'mov') { e.on = true; e.mv = true; e.a = { x: e.x, top: e.top, z: e.z }; e.bot = e.top - e.h; }
    if (e.t === 'draw') { e.rem = 0; e.bot = e.top - e.h; if (e.strip !== undefined) { e.on = true; e.rem = 999; L.holes = true; } }
    if (e.t === 'wall') { e.on = true; e.rem = 0; e.bot = e.base; e.top = e.base + e.h; e.pencil = true; }
    if (e.t === 'gear') { e.on = true; e.mv = true; e.cyl = true; e.hw = e.r; e.bot = e.top - e.h; }
    if (e.t === 'orb') { e.on = true; e.mv = true; e.cyl = true; e.hw = e.r; e.bot = e.top - e.h; }
    if (e.t === 'keys') { e.w = 0; e.seq = []; let last = -1; for (let i = 0; i < e.n; i++) { let k; do k = Math.floor(rnd() * 4); while (k === last); e.seq.push(k); last = k; } e.prog = 0; e.stepOn = -1; }
    if (e.t === 'belt') { e.on = true; e.bot = e.top - e.h; e.bv = e.v0; e.roll = 0; }
    if (e.t === 'fire' || e.t === 'steam') e.k = 0;
    if (e.t === 'flip') { e.on = !e.dk; e.bot = e.top - e.h; }
    if (e.t === 'tile') { e.on = false; e.bot = e.top - e.h; }
    if (e.t === 'pup' || e.t === 'train') { e.on = true; e.mv = true; e.bot = e.top - e.h; e.fi = 0; }
    if (e.t === 'soup') { e.prog = 0; e.seq = []; let a = rnd() < 0.5 ? 0 : 1; for (let i = 0; i < e.n; i++) { if (i && (rnd() < 0.62 || e.seq.slice(-2).every(s => s[0] === a) && i > 1)) a = 1 - a; e.seq.push([a, Math.floor(rnd() * 4)]); } }
    if (e.t === 'bins') e.stepOn = -1;
    if (e.t === 'shelf') { // five different toys, and which one is wanted each round
      const all = []; for (let c = 0; c < 4; c++) for (let s = 0; s < 3; s++) for (let h = 0; h < 3; h++) all.push([c, s, h]);
      const a = all.splice(Math.floor(rnd() * all.length), 1)[0], like = all.filter(q => q.filter((v, i) => v === a[i]).length === 2); e.toys = [a];
      while (e.toys.length < e.n) { const from = e.toys.length < 4 ? like : all, q = from.splice(Math.floor(rnd() * from.length), 1)[0]; if (!e.toys.includes(q)) e.toys.push(q); }
      e.toys.sort((p, q) => p[0] * 9 + p[1] * 3 + p[2] - q[0] * 9 - q[1] * 3 - q[2]); for (let i = e.n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [e.toys[i], e.toys[j]] = [e.toys[j], e.toys[i]]; }
      e.want = []; for (let i = 0, last = -1; i < e.rounds; i++) { let k; do k = Math.floor(rnd() * e.n); while (k === last); e.want.push(k); last = k; } e.rd = 0; e.stepOn = -1;
    }
    if (e.t === 'dots') { const c = [0, 1, 2, 3, 4, 5, 6, 7, 8]; e.seq = []; while (e.seq.length < e.n) e.seq.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); e.prog = 0; e.stepOn = -1; e.dw = 0; }
    if (e.t === 'chase') { e.v = e.d0 - 9; e.st = 0; }
    if (e.t === 'dial') { e.tgt = [2 + Math.floor(rnd() * 9), 2 + Math.floor(rnd() * 9)]; e.val = [0, 0]; e.tk = [0, 0]; e.ok = 0; }
  }
  L.solid = L.el.filter(e => ['box', 'mov', 'draw', 'wall', 'gear', 'orb', 'belt', 'flip', 'pup', 'train', 'tile', 'pad'].includes(e.t));
  L.stars = L.el.filter(e => e.t === 'star').length;
  L.cps.sort((a, b) => a.d - b.d);
  L.end = Math.max(...L.el.filter(e => e.t !== 'deco' && e.z !== undefined).map(e => -e.z));
  L.floorY = z => { let t = 0; for (const c of L.cps) if (-z >= c.d - 1) t = c.top; return t; };
  L.clampP = p => {
    if (L.bound) { p.x = clamp(p.x, -L.bound.x, L.bound.x); p.z = clamp(p.z, L.bound.z0, L.bound.z1); return; }
    p.x = clamp(p.x, -15, 15); p.z = Math.min(p.z, 7.4);
    for (const [a, b] of L.split) if (-p.z > a && -p.z < b) p.x = p.id ? Math.max(1.2, p.x) : Math.min(-1.2, p.x);
  };
  L.respawn = p => { const c = L.cps[p.cp] || L.cps[0], ride = c.on && L.el[L.id[c.on]]; const st = L.holes && L.el.filter(e => e.strip !== undefined && e.on).sort((q, r) => Math.abs(q.x - c.x[p.id]) - Math.abs(r.x - c.x[p.id]))[0]; Object.assign(p, { x: st ? st.x : c.x[p.id], y: c.top + 1.5, z: ride ? ride.cz : -c.d, vx: 0, vy: 0, vz: 0, fly: false, inv: 1.2, held: 0, face: Math.PI, dashT: 0, onG: false, gid: -1, padOk: true }); };
}
export const keyX = (e, k) => e.x + (k - 1.5) * 1.95;
export const toyX = (e, k) => e.x + (k - (e.n - 1) / 2) * 1.6;
export const dotAt = (e, c) => [e.x + (c % 3 - 1) * 2.3, e.z + (1 - Math.floor(c / 3)) * 2.3];
export const near = (p, e, r) => hyp(p.x - e.x, p.z - e.z) < r;
