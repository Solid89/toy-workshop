# Toy Workshop release candidate 1

Continues from checkpoint-35 (96424d4). `python3 tools/build.py`, `node --test tests/*.test.cjs`, `node tools/replay.cjs`, `python3 tools/export-smoke.py dist/index.html`.

## Map
- `app/` screen layer (canvas), progression (`campaign.js`), sound, cut art (`app/art`), fonts (Baloo 2, OFL).
- `tools/art.py` cuts `app/art` from `artwork-source/screens`. `tools/generate.cjs` + `solver.cjs` make `content/campaign/NNN.json` (level, verified replay, par).
- `geometry.js`, `drag.js`, `session.js`, `saves.js` are unchanged from checkpoint 35.
- Browser checks: `tests/browser/` (playthrough.js, features.js, upgrade.js).

## Decisions made without asking
- Rebuilt the screen layer; the old renderers and their tests were removed (still in history at checkpoint-35).
- Level 51: screenshot layout on 7x8. Added gates for blue, green, orange, purple and a second yellow. Par 25 (not 18), countdown 2:20 (not 1:15).
- Restart is free. New players get 500 coins and 3 of each tool. Win: 50 coins, 150 every tenth level, first time only. Prices: freeze 300, hammer 500, hourglass 400.
- Freeze 10s, hourglass +30s. Countdown = 25 + 4.5 x par (6 x par for levels 1-10), min 45.
- Par is the shortest solution the search found, not a proven minimum.

## Not done
- Ring puzzles are not in the campaign, and the ring lab has no screen (`circular.js` kept).
- Robot: blink and worry only; the checkpoint 35 robot rig and sand/hammer flight effects were not ported.
- Restart is a short glide, not a step-by-step rewind (`restart.js` kept, unused by the app).
- No mid-level save: closing the game restarts that level.
- Human playtesting of difficulty and timers.

## Checkpoints
36-58 were built together, not one at a time, so there is one tag (rc1) rather than one per checkpoint.

## Needs a real iPhone and iPad
1. Drag feel and accuracy, especially 9x9 boards (levels 32+).
2. Sound after first touch; ring/silent switch. (Safari has no vibration.)
3. Notch and home-bar clearance in portrait; installed home-screen mode.
4. Install over HTTPS or localhost, then cold launch in airplane mode.
5. Progress kept after closing and after an update.
6. Frame rate during freeze and hammer.
