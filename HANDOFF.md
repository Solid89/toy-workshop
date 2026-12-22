# Toy Workshop release candidate 1

Continues from checkpoint-35 (96424d4). `python3 tools/build.py`, `node --test tests/*.test.cjs`, `node tools/replay.cjs`, `python3 tools/export-smoke.py dist/index.html`.

## Map
- `app/` screen layer (canvas), progression (`campaign.js`), sound, cut art (`app/art`), fonts (Baloo 2, OFL).
- `tools/art.py` cuts `app/art` from `artwork-source/screens`. `tools/generate.cjs` + `solver.cjs` make `content/campaign/NNN.json` (level, verified replay, par).
- `drag.js` and `saves.js` are unchanged from checkpoint 35; `geometry.js` gained `glide` and `exitPath(..., from)`, `session.js` gained `remainingMs`.
- Browser checks: `tests/browser/` (playthrough.js, features.js, upgrade.js).

## Decisions made without asking
- Rebuilt the screen layer; the old renderers and their tests were removed (still in history at checkpoint-35).
- Level 51: screenshot layout on 7x8. Added gates for blue, green, orange, purple and a second yellow. Par 16 in whole drags (screenshot: 18), countdown 2:20 (not 1:15).
- Restart is free. New players get 500 coins and 3 of each tool. Win: 50 coins, 150 every tenth level, first time only. Prices: freeze 300, hammer 500, hourglass 400.
- Freeze 10s, hourglass +30s. Countdown = 25 + 4.5 x straight slides needed (6 x for levels 1-10), min 45.

## Changes after the first iPhone test
- Exits have no arrows. Blocks travel over a coloured floor and under the outer lip (`gateFloor`, `gateLip`, `openings` in `app/draw.js`).
- Magnetic exits. Lean starts 1.1 cells from the wall, the block is taken at 0.5 cells without lifting the finger. Tune (now in `app/glide.js`) `PULL_FROM`, `TAKE_AT`, `INTENT`.
- Live robot (`app/robot.js`), cut from the approved screenshot by `tools/art_robot.py`: brows and eyes worry more as time falls, and he hides behind the placard at time-out. While frozen he uses the screenshot's fixed frozen pose.

## Changes after the second iPhone test
- Free dragging (`app/glide.js`): any direction, sliding along obstacles and into gaps; arrow blocks keep to their arrows. Commits go through `geometry.glide`. The pull settings now live in `app/glide.js`. `drag.js` (straight slides) remains only for the replay checker.
- One drag is one move, so par was recomputed in whole drags (`node tools/generate.cjs pars`). 97 of 100 are proven minimums; 42, 45 and 50 are best found. Boards and countdowns are unchanged.
- Free dragging makes boards easier: in most levels par is now one drag per block. Harder boards would need regenerating with `solveDrags` as the target.
- Timer lamps drain smoothly (`session.snapshot().remainingMs`); the red lamp pulses, faster in the last 10 seconds, steady with reduced motion.
- Background cloth is synthesised without repeats (`weave` in `tools/art_lib.py`).

## Not done
- Ring puzzles are not in the campaign, and the ring lab has no screen (`circular.js` kept).
- Sand/hammer flight effects from checkpoint 35 were not ported.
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
