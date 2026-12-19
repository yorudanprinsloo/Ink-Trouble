# Nib & Smudge in Ink Trouble

A two-player co-op cartoon game for phones, drawn in a hand-inked 1930s style. Play it in the browser at **https://yorudanprinsloo.github.io/ink-trouble/**. It works on Android and iPhone.

## How to play together
1. Both of you open the link and turn your phones sideways.
2. One player taps **HOST A GAME** and shares the 4-letter room code with the **INVITE** button.
3. The other player taps **JOIN A GAME** and types the code.

Both phones need internet. There is also a one-phone practice mode.

## What's in it
Three worlds: The Ink Desk, The Music Room and The Clock Tower. Each world plays in this order:
- **Puzzle.** Take turns solving rooms while the waiting player plays Hop Blot on the pocket phone.
- **Escape.** A 3-lane run while the world's boss chases you. Smudge erases pencil walls, Nib bridges ink pits, and you share 6 hearts.
- **Boss fight.** Smudge rubs off the armour and Nib's ink does the damage.

## Code
- `index.html`, `js/`: the game. Plain JavaScript with canvas, and no build step.
- `peerjs.min.js`: PeerJS 1.5.5 (MIT), used for two-phone play over WebRTC.
- `android/`: a WebView wrapper and `build.sh` for an Android APK. The signing key is not in the repo.
- `tests/`: Playwright playtest scripts.
