// The order of stages and what everyone says. N = Nib, S = Smudge, B = this world's boss.
export const WORLDS = ['THE INK DESK', 'THE MUSIC ROOM', 'THE CLOCK TOWER'];
export const STAGES = [];
[["OVER THE DESK", "ESCAPE FROM OL' BLOTTO", "OL' BLOTTO"], ['THE SECRET TUNE', 'ESCAPE FROM CRANKWORTH', 'MAESTRO CRANKWORTH'], ['UP THE GEARWORKS', 'ESCAPE FROM TICK-TOCK', 'OLD TICK-TOCK']]
  .forEach((n, w) => ['adv', 'run', 'boss'].forEach((k, j) => STAGES.push({ w, k, name: n[j], story: 'w' + w + 'abc'[j] })));
export const STORY = {
  w0a: [['N', 'Psst! Smudge! The cartoonist nodded off, and the whole desk has come to life!'], ['S', "And Ol' Blotto tipped his ink over EVERYTHING. We have to get across."], ['N', 'I can draw things in. You can rub things out.'], ['S', "So you clear my way, and I'll clear yours. Deal?"]],
  w0b: [['B', 'WHO is scribbling on MY desk?!'], ['S', 'Uh oh. Nib? He looks thirsty.'], ['N', 'RUN! You rub out the walls, I bridge the pits!']],
  w0c: [['B', "Nobody puts a cork in OL' BLOTTO!"], ['S', "He's hiding behind pencil armour. I'll scrub it off..."], ['N', "...and I'll ink him right on the nose!"]],
  w1a: [['S', "Blotto's corked! But... do you hear music?"], ['N', 'Maestro Crankworth. He locks his doors with secret tunes.'], ['S', "I can see one from here! You can't? Then listen to me!"]],
  w1b: [['B', 'You played my tune WRONG! Nobody leaves before the encore!'], ['N', 'Leg it! Grab the keys on your side, they open MY gates!'], ['S', 'And yours open mine. Got it!']],
  w1c: [['B', 'Maestro Crankworth will play you OUT!'], ['N', 'Mind the needle, Smudge. Jump it!'], ['S', 'You mind the notes!']],
  w2a: [['S', "Bong... bong... Old Tick-Tock's keeping the whole house awake."], ['N', 'Then up through the gearworks we go. Lift me, and I lift you?'], ['S', 'All the way to the top, partner.']],
  w2b: [['B', 'LATE! LATE! YOU ARE BOTH VERY LATE!'], ['S', "He's coming down the stairs. All of them. FAST."], ['N', 'Stick together. Go, go, go!']],
  w2c: [['B', 'TICK... TOCK... NOBODY GOES TO BED!'], ['S', 'Last one, partner.'], ['N', "Let's put this clock to sleep. Together!"]]
};
