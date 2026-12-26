// The order of stages and what everyone says. N = Nib, S = Smudge, B = this world's boss, B0 to B5 = that one.
export const WORLDS = ['THE INK DESK', 'THE MUSIC ROOM', 'THE CLOCK TOWER', 'THE MIDNIGHT KITCHEN', 'THE TOY ATTIC', 'THE BLANK PAGE'];
export const STAGES = [];
[['OVER THE DESK', "ESCAPE FROM OL' BLOTTO", "OL' BLOTTO"], ['THE SECRET TUNE', 'ESCAPE FROM CRANKWORTH', 'MAESTRO CRANKWORTH'], ['UP THE GEARWORKS', 'ESCAPE FROM TICK-TOCK', 'OLD TICK-TOCK'],
  ['MIDNIGHT FEAST', 'ESCAPE FROM VON BOIL', 'BARON VON BOIL'], ['LIGHTS OUT', 'FLIGHT FROM JOLLY JACK', 'JOLLY JACK'], ['THE EDGE OF THE PAGE', 'ESCAPE FROM NOTHING', 'THE BLANK']]
  .forEach((n, w) => ['adv', w === 4 ? 'fly' : 'run', 'boss'].forEach((k, j) => STAGES.push({ w, k, name: n[j], story: 'w' + w + 'abc'[j] })));
export const KIND = ['Puzzle', 'Escape', 'Boss'];
export const STORY = {
  w0a: [['N', 'Psst! Smudge! The cartoonist nodded off, and the whole desk has come to life!'], ['S', "And Ol' Blotto tipped his ink over EVERYTHING. We have to get across."], ['N', 'I can draw things in. You can rub things out.'], ['S', "So you clear my way, and I'll clear yours. Deal?"]],
  w0b: [['B', 'WHO is scribbling on MY desk?!'], ['S', 'Uh oh. Nib? He looks thirsty.'], ['N', 'RUN! You rub out the walls, I bridge the pits!']],
  w0c: [['B', "Nobody puts a cork in OL' BLOTTO!"], ['S', "He's hiding behind pencil armour. I'll scrub it off..."], ['N', "...and I'll ink him right on the nose!"]],
  w1a: [['S', "Blotto's corked! But... do you hear music?"], ['N', 'Maestro Crankworth. He locks his doors with secret tunes.'], ['S', "I can see one from here! You can't? Then listen to me!"]],
  w1b: [['B', 'You played my tune WRONG! Nobody leaves before the encore!'], ['N', 'Leg it! Grab the keys on your side, they open MY gates!'], ['S', 'And yours open mine. Got it!']],
  w1c: [['B', 'Maestro Crankworth will play you OUT!'], ['N', 'Mind the needle, Smudge. Jump it!'], ['S', 'You mind the notes!']],
  w2a: [['S', "Bong... bong... Old Tick-Tock's keeping the whole house awake."], ['N', 'Then up through the gearworks we go. Lift me, and I lift you?'], ['S', 'All the way to the top, partner.']],
  w2b: [['B', 'LATE! LATE! YOU ARE BOTH VERY LATE!'], ['S', "He's coming down the stairs. All of them. FAST."], ['N', 'Stick together. Go, go, go!']],
  w2c: [['B', 'TICK... TOCK... NOBODY GOES TO BED!'], ['S', 'The house needs its sleep, partner.'], ['N', "Then let's put this clock to bed. Together!"]],
  w3a: [['S', "Tick-Tock's snoring at last. So why can I smell burning?"], ['N', 'The kitchen! Somebody is cooking at midnight.'], ['S', "There's a recipe on your side, and the orders are on mine."], ['N', 'One pot, two cooks. And keep your toes off the hot plates!']],
  w3b: [['B', 'My KITCHEN! My SOUP! Into the POT with the pair of you!'], ['N', "That's Baron Von Boil. He's about to blow his lid."], ['S', 'Then run! And step on the double pads WITH me!']],
  w3c: [['B', 'I have been on the boil for FORTY YEARS!'], ['S', 'Mind his lid. It comes back round!'], ['N', 'If he builds up steam, we both hold the valves!']],
  w4a: [['N', 'The Baron kept looking up at the attic. What was he so scared of?'], ['S', "I don't know. But every toy up here is hiding."], ['N', 'That switch changes the floor! Yours when it is dark, mine when it is light.'], ['S', "Then you switch and I'll walk. Then I switch and you walk."]],
  w4b: [['B', 'Peekaboo! Jolly Jack wants to PLAY!'], ['S', 'Quick, into the toy planes! You can fly one, right?'], ['N', 'I can draw one. Does that count?'], ['S', '...Fly through the rings together. We will be fine. Probably.']],
  w4c: [['B', 'Nobody goes home until somebody LAUGHS! Ha! HA! HA!'], ['N', "When he hides under the cups, only one of us can see which."], ['S', "Then whoever sees it, shout! And the other one pops it."]],
  w5a: [['S', 'Nib? The floor just stops. Everything is white.'], ['N', 'Something rubbed out the end of our cartoon.'], ['S', "So THAT'S what they were all running from. Blotto, the Maestro, every one of them."], ['N', "Stay close. Where we stand, there's colour."]],
  w5b: [['B', '. . . . . .'], ['S', "It's eating the page behind us!"], ['N', "Then we don't look back. Double pads, together, go!"]],
  w5c: [['B', 'NOTHING. THERE WILL BE NOTHING.'], ['N', "No. There's us."], ['S', "You draw, I clean up. Same as always, partner."]],
  end: [['N', "It's morning. Smudge, look! The page is full again!"], ['B0', 'Hmph. You drew my cork back on. ...Thank you.'], ['B1', 'An encore! For the little drop and the little eraser!'], ['B2', 'AND YOU ARE EXACTLY ON TIME.'], ['B3', 'Sit, sit! There is soup for everybody.'], ['B4', 'Ha! NOW somebody is laughing!'], ['S', 'Shh! The cartoonist is waking up. Places, everyone!'], ['N', 'Ready, partner?'], ['S', 'Always.']]
};
