// The three newer puzzle levels. Same idea as levels.js: Nib's path on the left, Smudge's on the
// right, and what you do on yours opens the other.
import { NIB, SMUDGE } from './core.js';
import { builder } from './levels.js';

export function kitchen() {
  const b = builder(3), L = b.L;
  // --- the worktop: a belt that runs the wrong way
  b.cp(2, 0, -2, 2); b.box(0, -8, 24, 20, 0, { st: 'tile' }); b.foe('toast', -5, 8, 0, 5, 3); b.foe('pepper', 5, 8, 0, 5, 3);
  b.hint(-9, 11, -1, 'Jumping toast is for NIB. Pepper pots are for SMUDGE.');
  b.belt(0, 12, 14, 18, 0, -3.4); b.pend(0, 18, 0, 3.4, 2.5); b.pend(0, 25, 0, 3.4, 2.1, '', 1.3); b.star(0, 15, 0); b.star(0, 21.5, 0); b.star(0, 28, 0);
  b.hint(11, 31, -1, 'The belt runs backwards. Keep moving, and mind the ladles!');
  b.box(0, 30, 24, 12.6, 0, { st: 'tile' }); b.cp(33, 0, -4, 4);
  // --- 1. hot plates: my knob turns off your gas
  b.split(42.4, 160);
  b.box(-7, 42.6, 7, 40, 0, { st: 'stove' }); b.box(7, 42.6, 7, 40, 0, { st: 'stove' });
  b.fire(-7, 52, 7, 5, 0, 'g1'); b.plate(7, 48, 0, 'g1', SMUDGE); b.fire(7, 55, 7, 5, 0, 'g2'); b.plate(-7, 60, 0, 'g2', NIB);
  b.fire(-7, 65, 7, 5, 0, 'g3'); b.plate(7, 63.5, 0, 'g3', SMUDGE); b.fire(7, 68, 7, 5, 0, 'g4'); b.plate(-7, 73, 0, 'g4', NIB);
  b.star(-7, 54.5, 0); b.star(7, 57.5, 0); b.star(-7, 67.5, 0); b.star(7, 70.5, 0); b.cp(46, 0); b.cp(62, 0); b.cp(76, 0);
  b.hint(43, 54, SMUDGE, 'Stand on the knob to turn off the gas on Nib\'s side. Stay there until they are across!');
  b.hint(43, 58, NIB, 'Wait for Smudge to turn off your gas. Then hold the next knob for them.');
  b.hint(58, 76, -1, 'Take turns: hold the knob, let your partner cross, then move on.');
  // --- 2. let off steam
  b.wall(-7, 79.4, 2.8, 8, { id: 'ck', h: 1.4, any: 1 }); b.steam(-7, 80, 0, 8.8, '#ck'); b.draw(4.4, 77.4, 1.4, 5, 0.9, 9, { id: 'pi', h: 0.9, any: 1 }); b.steam(7, 80, 0, 8.8, '#pi');
  b.hint(76, 82, NIB, 'Ink in the pipe so Smudge gets steam. Smudge will rub the cork off yours.'); b.hint(76, 82, SMUDGE, 'Rub the cork off Nib\'s steam vent. Nib will ink in your pipe. Then ride up!');
  b.box(-7, 82.6, 8, 25.4, 7, { st: 'tile', h: 7 }); b.box(7, 82.6, 8, 25.4, 7, { st: 'tile', h: 7 }); b.cp(85, 7);
  // --- 3. one pot, two cooks
  b.soup('soup', 0, 95, 6.4, 6); b.bins(-7, 92, 7, NIB, 'soup'); b.bins(7, 92, 7, SMUDGE, 'soup'); b.board(-8.6, 98.6, 10.4, 'soup', NIB, 'what'); b.board(8.6, 98.6, 10.4, 'soup', SMUDGE, 'who');
  b.door(-7, 100, 8, 'soup', { base: 7 }); b.door(7, 100, 8, 'soup', { base: 7 });
  b.hint(85, 100, NIB, 'You can read WHAT goes in next. Only Smudge knows WHO has to throw it!', 'soup'); b.hint(85, 100, SMUDGE, 'You can read WHO throws next. Only Nib knows WHAT it is!', 'soup');
  b.star(-10, 97, 7); b.star(10, 97, 7);
  // --- 4. the belt goes where your partner sends it
  b.cp(103, 7); b.plate(7, 105, 7, 'c1', SMUDGE); b.belt(-7, 108, 6, 16, 7, -9.5, 'c1', 4.5); b.door(-7, 123, 6, 'c1', { base: 7 });
  b.box(-7, 124, 8, 14, 7, { st: 'tile', h: 7 }); b.plate(-7, 128, 7, 'c2', NIB); b.belt(7, 108, 6, 16, 7, -9.5, 'c2', 4.5); b.door(7, 123, 6, 'c2', { base: 7 }); b.box(7, 124, 8, 14, 7, { st: 'tile', h: 7 });
  b.hint(101, 109, SMUDGE, 'Hold the lever and Nib\'s belt runs the right way.'); b.hint(101, 124, NIB, 'Your belt runs backwards until Smudge holds the lever.');
  b.hint(124, 131, NIB, 'Now hold yours for Smudge.'); b.star(-7, 116, 7); b.star(7, 116, 7); b.cp(126, 7);
  // --- 5. rolling pins
  b.box(-7, 138, 7, 22, 7, { st: 'board' }); b.wall(-7, 140, 7, 0, { base: 7, id: 'wk' }); b.draw(7, 138, 4, 6, 7, 0, { id: 'bk' }); b.box(7, 144, 7, 16, 7, { st: 'board' });
  b.roll(-7, 143, 159.5, 7, 7, 2.7, 0); b.roll(7, 145, 159.5, 7, 7, 2.5, 0.4); b.star(-7, 151, 8); b.star(7, 152, 8); b.cp(135.5, 7);
  b.hint(132, 141, NIB, 'Ink a bridge for Smudge. They will rub out your wall.', 'bk'); b.hint(132, 144, SMUDGE, 'Rub out Nib\'s wall while they ink your bridge.', 'wk'); b.hint(141, 160, -1, 'Rolling pins! Jump over them.');
  // --- 6. ambush, then pop up like toast
  b.box(0, 159.9, 24, 36, 7, { st: 'tile', h: 7 }); b.cp(163, 7, -3, 3);
  b.arena(161.5, 180, 22, 7, 'a4', [['toast', 'pepper', 'toast', 'pepper'], ['plane', 'toast', 'pepper', 'clip'], ['shield', 'pepper', 'toast', 'bomb', 'plane']]);
  b.door(0, 181, 24, 'a4', { base: 7 }); b.hint(161, 181, -1, 'Food fight! Stick together.', 'a4'); b.cp(184, 7, -4, 4);
  b.plate(-4, 190, 7, 'ta', NIB, false, { hide: 1 }); b.plate(4, 190, 7, 'tb', SMUDGE, false, { hide: 1 }); b.hold('pop', ['ta', 'tb'], 1.5); b.launch(-4, 190, 7, 'pop', NIB, { x: -4, d: 207, top: 15 }); b.launch(4, 190, 7, 'pop', SMUDGE, { x: 4, d: 207, top: 15 });
  b.hint(182, 196, -1, 'One slot each. Stay in the toaster until it goes DING!');
  b.box(0, 200.4, 24, 22, 15, { st: 'tile', h: 6 }); b.cp(203, 15, -3, 3); b.exit(0, 213, 15); b.star(-5, 207, 15); b.star(5, 207, 15);
  b.page(10.4, -5.6, 0); b.page(-1.7, 95, 8.4); b.page(-10.6, 187, 7);
  b.deco('teapot', -10, 3, 0, 1.2); b.deco('jar', 10, 3, 0, 1.1); b.deco('egg', 9.5, 38, 0, 1.2); b.deco('jar', -10, 36, 0, 1.2, 0, { c: 1 }); b.deco('pepperpot', 10.2, 34, 0, 1.3); b.deco('spoon', -30, 60, -8, 4, 0.5); b.deco('cake', 32, 100, -10, 5); b.deco('teapot', 34, 30, -11, 5, -0.8); b.deco('cheese', -32, 120, -10, 5, 0.6); b.deco('mug', 30, 170, -10, 3.4); b.deco('jar', -30, 175, -10, 5, 0, { c: 2 });
  b.deco('cake', -9, 217, 15, 1.4); b.deco('teapot', 9, 218, 15, 1.3, -0.5); b.deco('cheese', 10, 193, 7, 1.1, 0.4);
  return L;
}
