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

export function attic() {
  const b = builder(4), L = b.L;
  b.cp(2, 0, -2, 2); b.box(0, -8, 24, 20.4, 0, { st: 'plank' }); b.foe('mouse', 5, 7, 0, 5, 4); b.foe('soldier', -5, 8, 0, 5, 3);
  b.hint(-9, 11, -1, 'Tin soldiers are for NIB. Clockwork mice are for SMUDGE, and they are quick!');
  // --- 1. the light switch: sun blocks are there in the light, moon blocks in the dark
  b.split(12.4, 113); const sun = [], moon = [];
  for (const [x, dk, a, who] of [[-7, 0, sun, NIB], [7, 1, moon, SMUDGE]]) {
    b.box(x, 12.4, 6, 9.6, 0, { st: 'rug' }); b.flip(x, 22, 4.6, 8, 0, dk);
    b.box(x, 30, 6, 8, 0, { st: 'block', c: dk ? 1 : 3 }); b.plate(x, 33, 0, 'dark', who, false, { tog: 1 }); b.flip(x, 38, 4.4, 3.4, 0, dk); b.flip(x, 42.6, 4.4, 3.4, 0, dk);
    b.box(x, 46, 6, 8, 0, { st: 'block', c: dk ? 0 : 2 }); b.plate(x, 49, 0, 'dark', who, false, { tog: 1 }); const s = Math.sign(x); b.flip(x + s * 1.3, 54, 3, 2.4, 0, dk); b.flip(x - s * 1.2, 57, 3, 2.4, 0, dk); b.flip(x + s * 1.1, 60, 3, 2.4, 0, dk);
    b.star(x, 26, 0); b.star(x, 44, 0); b.star(x - s * 1.2, 58.2, 0);
  }
  b.plate(-7, 66, 0, 'dark', NIB, false, { tog: 1 });
  b.hint(12, 31, NIB, 'Sun blocks are yours. They are only there while the light is on.'); b.hint(12, 31, SMUDGE, 'Moon blocks are yours. They need the dark! Nib has a switch over there.');
  b.hint(31, 54, -1, 'Each step on a switch flips the light. Never flip it while your partner is out on the blocks!'); b.hint(54, 62, -1, 'Small blocks now. Tell your partner when you are safely across.');
  b.cp(16, 0); b.cp(32, 0); b.cp(48, 0); b.cp(64, 0);
  // --- 2. puppets: walk on the mat, and your partner's stage walks with you
  b.box(-7, 62.6, 6, 11, 0, { st: 'plank' }); b.box(7, 62.6, 6, 11, 0, { st: 'plank' });
  b.pup(-9, -5, 76, 88, 0, SMUDGE, 7, 69, { id: 'pa' }); b.bump(-7, 81, -0.6); b.pup(5, 9, 76, 88, 0, NIB, -7, 95.4, { id: 'pb' }); b.bump(6, 80, -0.6); b.bump(8.2, 84.6, -0.6);
  b.star(-9, 81, 0); b.star(9, 80, 0); b.star(5, 84.6, 0);
  b.hint(63, 75, SMUDGE, "Walk around on the mat. Nib's stage copies every step you take. Steer around the springs!", 'x'); b.hint(63, 90, NIB, "Hop on the stage. Smudge moves it by walking on the mat.");
  b.hint(90, 100, NIB, "Your turn. Walk on the mat to steer Smudge's stage. Bring it back first!"); b.hint(75, 90, SMUDGE, 'Hold on! Nib is steering.');
  b.box(-7, 90.4, 8, 22.8, 0, { st: 'plank' }); b.box(7, 90.4, 8, 22.8, 0, { st: 'plank' }); b.cp(93, 0);
  // --- 3. which toy? my partner has the poster
  b.shelf('sa', -7, 106, 0, NIB, 3); b.shelf('sb', 7, 106, 0, SMUDGE, 3); b.board(-10.7, 110, 3, 'sb', NIB, 'toy'); b.board(10.7, 110, 3, 'sa', SMUDGE, 'toy'); b.door(-7, 112.4, 8, 'sb'); b.door(7, 112.4, 8, 'sa');
  b.hint(99, 113, NIB, "Your poster shows the toy SMUDGE has to find. Describe it! They will tell you yours.", 'sb'); b.hint(99, 113, SMUDGE, "Your poster shows the toy NIB has to find. Describe it! They will tell you yours.", 'sa'); b.hint(99, 113, -1, 'Now help your partner finish theirs.');
  // --- 4. all aboard
  b.box(0, 113.2, 24, 9.4, 0, { st: 'rug' }); b.cp(116, 0, -3, 3); b.star(-9, 118, 0); b.star(9, 118, 0);
  b.train('tr', 0, 129, 174, 0, 9, 12, 4, 'go', [[146, '#tw'], [162, '#tb']], [[1.5, 'mouse', 2, -4], [1.5, 'soldier', -2, -4], [9, 'plane', -3, 3], [9, 'plane', 3, 3], [13, 'mouse', 2, 4], [22, 'soldier', -2.5, -4], [22, 'soldier', 2.5, -4], [24, 'mouse', 0, 4], [36, 'plane', 0, 4], [36, 'mouse', 3, -4]]);
  b.both('go', 0, 129, 8.6, 11, 0); b.cp(129, 0, -2.5, 2.5, 'tr'); b.wall(0, 152, 9, 0, { id: 'tw', base: -1 }); b.draw(0, 167.5, 9, 5, -1.6, 0, { id: 'tb', h: 0.3 });
  b.hint(113, 129, -1, 'All aboard! It leaves when you are both on.', 'go'); b.hint(129, 146, SMUDGE, 'There is a wall on the track. Rub it out!', 'tw'); b.hint(140, 165, NIB, 'The track is missing up there. Ink it in!', 'tb'); b.hint(124, 180, -1, 'Hold on, and keep the toys off the train!');
  // --- 5. toy ambush
  b.box(0, 180.4, 24, 34, 0, { st: 'plank' }); b.cp(183, 0, -3, 3); b.arena(182, 199, 22, 0, 'a5', [['mouse', 'mouse', 'soldier'], ['soldier', 'plane', 'mouse', 'soldier'], ['shield', 'mouse', 'soldier', 'mouse']]); b.door(0, 200, 24, 'a5'); b.hint(181, 200, -1, 'Toy trouble! Watch the mice, they charge.', 'a5'); b.cp(203, 0, -3, 3);
  b.exit(0, 208, 0); b.star(-6, 204, 0); b.star(6, 204, 0); b.page(10.8, -5.8, 0); b.page(-9.2, 78.6, 0); b.page(-11, 211, 0);
  b.deco('teddy', -10, 2, 0, 1.3); b.deco('rocket', 10.4, 2, 0, 1.1); b.deco('block', 10, 9.5, 0, 0.9); b.deco('trunk', -9.6, 9.6, 0, 0.8, 0.3); b.deco('duck', 10, 116, 0, 1.2); b.deco('top', -10, 115, 0, 1.2); b.deco('trunk', 32, 60, -10, 5, -0.7); b.deco('rocket', -32, 45, -10, 5); b.deco('teddy', -34, 100, -11, 6, 0.8); b.deco('duck', 33, 125, -9, 5, -0.9); b.deco('block', -30, 150, -8, 4.4, 0.4); b.deco('teddy', 32, 178, -11, 6, -0.7);
  b.deco('rocket', -9.4, 209, 0, 1.4); b.deco('teddy', 9.4, 209, 0, 1.6, -0.4); b.deco('block', 10.4, 185, 0, 0.8);
  return L;
}

export function blank() {
  const b = builder(5), L = b.L;
  b.cp(2, 0, -2, 2); b.box(0, -8, 24, 20.4, 0, { st: 'sheet' }); b.foe('ghost', 0, 9, 0, 8, 3);
  b.hint(-9, 11, -1, 'A GOLD ghost is for NIB. When it turns PINK, it is for SMUDGE.');
  // --- 1. side by side
  b.split(12.4, 63);
  for (const x of [-7, 7]) { b.box(x, 12.4, 6, 6, 0, { st: 'sheet' }); for (const d of [18.8, 24.2, 29.6, 35]) b.tile(x, d, 4.4, 4.2, 0); b.box(x, 40.6, 8, 23, 0, { st: 'sheet' }); b.star(x, 26, 0); b.star(x, 37, 0); }
  b.cp(15, 0); b.cp(43, 0); b.hint(12, 41, -1, 'The page only holds while you two are side by side. Count to three and go together!');
  // --- 2. join the dots
  b.dots('da', -7, 52, 0, NIB, 5); b.dots('db', 7, 52, 0, SMUDGE, 5); b.door(-7, 61, 8, 'db'); b.door(7, 61, 8, 'da');
  b.hint(42, 62, NIB, "Smudge can read the numbers on YOUR dots. You can read theirs. Stop on each dot in order.", 'db'); b.hint(42, 62, SMUDGE, "Nib can read the numbers on YOUR dots. You can read theirs. Stop on each dot in order.", 'da'); b.hint(42, 62, -1, 'Now read out the numbers for your partner.');
  // --- 3. twins
  b.box(0, 63.6, 24, 22, 0, { st: 'sheet' }); b.cp(66, 0, -3, 3); b.arena(64.6, 81, 22, 0, 'a6', [['twin', 'ghost'], ['twin', 'ghost', 'twin'], ['ghost', 'twin', 'shield', 'ghost']]); b.door(0, 82, 24, 'a6');
  b.hint(64, 82, -1, 'Twins! One is gold, one is pink. Pop them both at nearly the same time, or they get up again.', 'a6'); b.cp(84, 0, -2.5, 2.5);
  // --- 4. it is behind us
  const P = { st: 'sheet', pg: 1 }; b.box(0, 85.6, 14, 18, 0, P); b.draw(0, 103.6, 7, 6, 0, 0, { id: 'c1' }); b.box(0, 109.6, 14, 13, 0, P); b.wall(0, 116, 14, 0, { id: 'c2' }); b.draw(-3.4, 122.6, 4, 4, 0, 0, { id: 'c3' }); b.draw(3.4, 126.4, 4, 4, 0, 0, { id: 'c4' }); b.box(0, 130.4, 14, 12, 0, P); b.wall(0, 137, 14, 0, { id: 'c5' });
  b.draw(0, 142.4, 7, 6, 0, 0, { id: 'c6' }); b.box(0, 148.4, 14, 10, 0, P); b.tile(0, 158.4, 7, 6, 0); b.box(0, 164.4, 14, 10, 0, P); b.wall(0, 168, 14, 0, { id: 'c7' });
  b.chase(88, 172, 5.1, 'safe'); for (const d of [98, 112, 119.4, 133, 151, 166]) b.cp(d, 0, -2.5, 2.5); for (const [x, d] of [[-4, 96], [4, 100], [0, 106], [-4, 113], [4, 133], [0, 145], [-3, 153], [3, 171]]) b.star(x, d, 0);
  b.hint(82, 104, -1, 'It is rubbing out the page behind you. RUN, and do not stop!', 'safe'); b.hint(98, 175, NIB, 'Ink the gaps! Keep going!', 'safe'); b.hint(98, 175, SMUDGE, 'Rub out the walls! Keep going!', 'safe');
  // --- 5. the last line, together
  b.box(0, 174.4, 24, 28, 0, { st: 'sheet' }); b.cp(177, 0, -3, 3); b.plate(-6, 184, 0, 'la', NIB); b.plate(6, 184, 0, 'lb', SMUDGE); b.hold('line', ['la', 'lb'], 2); b.logic('ink', ['line']); b.door(0, 188, 24, 'ink'); b.hint(174, 188, -1, 'One more line to cross out. Both of you, hold it down together.', 'ink');
  b.exit(0, 195, 0); b.page(10.8, -5.8, 0); b.page(-10.4, 60, 0); b.page(10.8, 179, 0);
  b.deco('ball', -10, 3, 0, 1.2); b.deco('sharpener', 10, 3, 0, 1, -0.4); b.deco('pencils', 10.2, 67, 0, 1.2); b.deco('ball', -10, 66, 0, 1); b.deco('inkwell', -10, 198, 0, 1.5); b.deco('pencils', 10, 198, 0, 1.6); b.deco('pencil', 0, 30, -9, 3, 0.4); b.deco('lamp', -34, 60, -12, 3); b.deco('lamp', 36, 130, -12, 3.4, 3); b.deco('mug', 30, 30, -12, 3); b.deco('eraser', -26, 100, -12, 3, 0.4); b.deco('sharpener', 30, 170, -10, 4, -0.5);
  return L;
}
