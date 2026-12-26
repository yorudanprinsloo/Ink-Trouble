# Nib & Smudge in Ink Trouble

A cartoon game for two phones, or for one player with a computer partner, in 3D with a hand-inked 1930s look. Play the story together, or party games against each other. Play it in the browser at **https://yorudanprinsloo.github.io/Ink-Trouble/**. It is made for Android and iPhone browsers.

![Pictures of the menu, three worlds, a boss fight, a party game, the wardrobe and the ending](docs/pictures.jpg)

## How to play together
1. Both of you open the link and turn your phones sideways.
2. One player taps **Host a game**, picks Nib or Smudge, and shares the 4-letter room code with **Send invite**.
3. The other player taps **Join a game** and types the code.

Both phones need internet. If one phone drops out, the game pauses and that player can join again with the same code.

## How to play solo
Tap **Play solo** and pick Nib or Smudge. The computer plays the other one everywhere: every chapter, the challenges and the party games. It solves its half of the puzzles, holds buttons for you and reads out the clues on its side. In puzzle levels, **Swap** trades places with it.

## Full screen
Tap **Full screen** on the title screen or in the pause menu. Android phones also do it by themselves when you choose a game.

- **iPhone:** Safari has no full screen for web pages. Swipe up once on the title screen and Safari folds its bars away. A tap on the top edge brings them back.
- **iPad:** full screen works, but dragging a finger down can close it.
- **Best on both:** tap Share, then Add to Home Screen, and open the game from its icon. It opens with no bars. It keeps its own progress, separate from Safari.

## Controls
Drag on the left side to move. The buttons on the right are JUMP, INK or RUB, a special move (Nib's SPLOT bouncy pad, Smudge's DASH) and, in fights, SUPER, which needs both players to press it. In the escapes, slide left and right to change lanes. In the flight, drag to fly and tap ROLL to roll.

On a computer: arrow keys or WASD to move, Space to jump, J to shoot, K for the special move, Q for SUPER, E to swap and Esc to pause. Game controllers work too.

## What's in it
- **Six worlds, eighteen chapters:** The Ink Desk, The Music Room, The Clock Tower, The Midnight Kitchen, The Toy Attic and The Blank Page. Each world is a puzzle level, an escape and a boss, with its own look, tunes and jokes, and the story has a proper ending.
- **Puzzle levels:** two paths side by side. What you do on your path opens your partner's, and the other way round. Nib inks dotted shapes into solid ground and Smudge rubs out pencil walls. Some clues show on only one phone, so you have to tell each other. You cook soup from half a recipe each, steer each other's puppet stage and run while the page is being rubbed out behind you.
- **Escapes:** the boss chases you down a road that splits, and your keys open your partner's gates. In the attic you fly toy planes instead, with a net between you to catch falling teddies.
- **Six bosses**, thirteen kinds of enemy, and three difficulties: Chill, Classic and Brutal.
- **Seven party games**, one against the other: Ink vs Rub, Star Scramble, Hot Inkwell, Crumble, Ink Hockey, Jump the Hand and Bump Off. The Ink Cup plays five of them in a row.
- **Challenges:** the Daily Doodle (one chapter a day with a twist, the same for everybody), Doodle Rush (waves through all six worlds, with twelve cards to pick from), Endless Escape and Boss Rush.
- **Things to collect:** stars to spend on 21 hats, colours, trails and charms that change a small rule. 39 stickers. 18 lost pages hidden in the puzzle levels, which tell who drew all this. A rank for every chapter.

Progress stays on the phone, in the browser. A save from the nine-chapter version carries over.

## Code
- `src/`: the game. These are the rules and have no graphics in them: `core`, `levels` and `levels2` (the puzzle levels), `adv` (what their pieces do), `foes`, `bullets`, `boss`, `boss2`, `run` (escapes), `fly` (the flight), `party`, `rush`, `modes` (the daily challenge and its twists), `story`, `game` and `cpu` (the computer partner).
- These draw it with three.js: `gfx`, `models`, `models2`, `world`, `world2`, `runview`, `flyview`, `partyview`, `portraits`, `wear` (hats, colours, trails) and `view`.
- `ui.js` is the buttons and results, `hub.js` the menu, `save.js` what the phone remembers, `audio.js` the sounds and the band, `net.js` links the two phones over WebRTC, and `screen.js` handles full screen.
- One phone, the host, runs the rules. Each phone moves its own player. Anything that happens is an event that both phones play out.
- `game.js`: the built game. Run `npm install` and then `./build.sh` after changing anything in `src/`.
- `peerjs.min.js`: PeerJS 1.5.5 (MIT). three.js is MIT. The fonts in `fonts/` are Ranchers and Josefin Sans (SIL Open Font License).
- `android/`: a WebView wrapper. Copy `index.html`, `manifest.webmanifest`, `style.css`, `game.js`, `peerjs.min.js`, `icon.png` and `fonts/` into `android/assets/`, then run `android/build.sh`. The signing key is not in the repo.

## Tests
`npm test` runs the ones that need no browser. They play the real rules with scripted or computer players:
- `node tests/puzzles.mjs` and `node tests/solo.mjs`: worlds 1 to 3 with two scripted players, and with one script and the computer partner.
- `node tests/bots.mjs [first world] [last world]`: every puzzle level with two computer players, also when one of them keeps stopping or being silly.
- `node tests/pages.mjs`: every lost page can be reached.
- `node tests/modes.mjs [runs] [boss] [party] [cup] [fair] [rush] [bossrush] [endless] [daily]`: everything else can be finished, and the party games are fair.

These need Playwright, and the folder served on port 8123 (`python3 -m http.server 8123`):
- `node tests/two-phones.cjs [first chapter] [last chapter] [lag ms]` plays the story in two linked browser tabs. `node tests/two-phones.cjs modes [name ...]` plays the party games and challenges.
- `node tests/rejoin.cjs [chapter or mode ...]`: a phone drops out in the middle of each kind of game and comes back.
- `node tests/reconnect.cjs`: the odd cases of dropping out and rejoining.
- `node tests/fullscreen.cjs`: the full screen button as an iPhone, an iPad, an Android phone and a computer see it. It runs in Chromium, so Safari's own bars are played by the test.
