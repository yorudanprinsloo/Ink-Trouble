# Nib & Smudge in Ink Trouble

A co-op cartoon game for two phones, or for one player with a computer partner, in 3D with a hand-inked 1930s look. Play it in the browser at **https://yorudanprinsloo.github.io/Ink-Trouble/**. It is made for Android and iPhone browsers.

## How to play together
1. Both of you open the link and turn your phones sideways.
2. One player taps **HOST A GAME**, picks Nib or Smudge, and shares the 4-letter room code with **INVITE**.
3. The other player taps **JOIN A GAME** and types the code.

Both phones need internet. If one phone drops out, the game pauses and that player can join again with the same code.

## How to play solo
Tap **PLAY SOLO** and pick Nib or Smudge. The computer plays the other one in every chapter, Doodle Rush and Boss Rush. It solves its half of the puzzles, holds buttons for you and reads out the clues on its side. In puzzle levels, **SWAP** trades places with it.

## Full screen
Tap **FULL SCREEN** on the title screen or in the pause menu. Android phones also do it by themselves when you choose a game.

- **iPhone:** Safari has no full screen for web pages. Swipe up once on the title screen and Safari folds its bars away. A tap on the top edge brings them back.
- **iPad:** full screen works, but dragging a finger down can close it.
- **Best on both:** tap Share, then Add to Home Screen, and open the game from its icon. It opens with no bars. It keeps its own progress, separate from Safari.

## Controls
Drag on the left side to move. The buttons on the right are JUMP, INK or RUB, a special move (Nib's SPLOT bouncy pad, Smudge's DASH) and, in boss fights, SUPER, which needs both players to press it. In the escapes, slide left and right to change lanes.

## What's in it
- **Three worlds:** The Ink Desk, The Music Room and The Clock Tower. Each one is a puzzle level, an escape run and a boss fight.
- **Puzzle levels:** two paths side by side. What you do on your path opens your partner's, and the other way round. Nib inks dotted shapes into solid ground and Smudge rubs out pencil walls. Some clues show on only one phone, so you have to tell each other.
- **Escapes:** the boss chases you down a road that splits, and your keys open your partner's gates.
- **Seven kinds of enemy**, including a paperclip that grabs one player until the other frees them.
- **Doodle Rush:** survive waves of enemies for a high score. There is also a boss rush.
- **Three difficulties:** Chill, Classic and Brutal.

## Code
- `src/`: the game. `core`, `levels`, `adv`, `foes`, `bullets`, `boss`, `run`, `cpu` and `game` are the rules and have no graphics in them. `cpu` is the computer partner. `gfx`, `models`, `world` and `view` draw it with three.js. `net.js` links the two phones over WebRTC. `screen.js` handles full screen.
- `game.js`: the built game. Run `npm install` and then `./build.sh` after changing anything in `src/`.
- `peerjs.min.js`: PeerJS 1.5.5 (MIT). three.js is MIT. The fonts in `fonts/` are Ranchers and Josefin Sans (SIL Open Font License).
- `android/`: a WebView wrapper. Copy `index.html`, `manifest.webmanifest`, `style.css`, `game.js`, `peerjs.min.js`, `icon.png` and `fonts/` into `android/assets/`, then run `android/build.sh`. The signing key is not in the repo.

## Tests
- `node tests/puzzles.mjs` plays the three puzzle levels from start to finish with two scripted players.
- `node tests/solo.mjs` plays the puzzle levels with the computer partner, as each friend.
- `node tests/two-phones.cjs [first] [last] [lag ms]` plays the story in two linked browser tabs. It needs Playwright, and the folder served on port 8123.
- `node tests/reconnect.cjs` checks dropping out and rejoining between two tabs. It has the same needs.
- `node tests/fullscreen.cjs` checks the full screen button as an iPhone, an iPad, an Android phone and a computer see it. It has the same needs. It runs in Chromium, so Safari's own bars are played by the test.
