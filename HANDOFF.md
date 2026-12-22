# Toy Workshop release candidate 1

Continues from checkpoint-35 (96424d4). `python3 tools/build.py`, `node --test tests/*.test.cjs`, `node tools/replay.cjs`, `python3 tools/export-smoke.py dist/index.html`.

## Map
- `app/` screen layer (canvas), progression (`campaign.js`), sound, cut art (`app/art`), fonts (Baloo 2, OFL).
- `tools/art.py`, then `art_frame.py`, `art_robot.py`, `art_gears.py`, `art_map.py` cut `app/art` from `artwork-source/screens`.
- `app/map.js` is the scrolling world map, `app/gears.js` the idle gears; `app/main.js` ties the screens together.
- Each level file also holds `shift`: how many extra drags it needs beyond one per block. `tools/generate.cjs` + `solver.cjs` make `content/campaign/NNN.json` (level, verified replay, par).
- `drag.js` and `saves.js` are unchanged from checkpoint 35; `geometry.js` gained `glide` and `exitPath(..., from)`, `session.js` gained `remainingMs`.
- Browser checks: `tests/browser/` (playthrough.js, features.js, upgrade.js).

## Decisions made without asking
- Rebuilt the screen layer; the old renderers and their tests were removed (still in history at checkpoint-35).
- Level 51: screenshot layout on 7x8. Added gates for blue, green, orange, purple and a second yellow. Par 17 in whole drags (screenshot: 18), countdown 1:40 (screenshot: 1:15).
- Restart is free. New players get 500 coins and 3 of each tool. Win: 50 coins, 150 every tenth level, first time only. Prices: freeze 300, hammer 500, hourglass 400.
- Freeze 10s, hourglass +30s. Countdown = 20s + 4s a drag + 6s for each block that must first move aside, rounded up to 5s, min 45.

## Changes after the first iPhone test
- Exits have no arrows. Blocks travel over a coloured floor and under the outer lip (`gateFloor`, `gateLip`, `openings` in `app/draw.js`).
- Magnetic exits. Lean starts 1.1 cells from the wall, the block is taken at 0.5 cells without lifting the finger. Tune (now in `app/glide.js`) `PULL_FROM`, `TAKE_AT`, `INTENT`.
- Live robot (`app/robot.js`), cut from the approved screenshot by `tools/art_robot.py`: brows and eyes worry more as time falls, and he hides behind the placard at time-out. While frozen he uses the screenshot's fixed frozen pose.

## Changes after the second iPhone test
- Free dragging (`app/glide.js`): any direction, sliding along obstacles and into gaps; arrow blocks keep to their arrows. Commits go through `geometry.glide`. The pull settings now live in `app/glide.js`. `drag.js` (straight slides) remains only for the replay checker.
- One drag is one move, so par counts whole drags.
- Timer lamps drain smoothly (`session.snapshot().remainingMs`); the red lamp is steady until only it is left, then flashes (steady with reduced motion).
- Background cloth is synthesised without repeats (`weave` in `tools/art_lib.py`).

## Changes after the third and fourth iPhone tests
- All boards but 51 are new (`tools/generate.cjs`): 7 blocks on Level 1 rising to 20-25 on 81-100, and every one needs at least one block moved aside first. 79 pars are proven minimums, the rest are best found.
- Every exit is exactly as long as the largest block of its color needs (`needed` in `tools/generate.cjs`; tested).
- Because exits are now exact, they draw their block sideways into line while the finger pushes out beside them (`guide`, `REACH`, `DRAW` in `app/glide.js`). With the finger half a square off line, 95% of the exits in the stored solutions still take the block (29% before).
- Exits are a notch cut in the leather rim with a tray level with the board and a moulded bar. Finished colors fade back.
- Tool tiles, board frame and both headers were re-cut without leftovers from the screenshots.
- Corner gears are whole gears rebuilt from the visible slices. Each rests 2-10 seconds, then turns a few teeth; starts are staggered. They stop while the clock is frozen or motion is reduced.
- The world map is one track through all 100 levels, scrolled by finger, wheel or arrow keys. Ten districts of ten levels, each with its own cloth and scenery (names are placeholders in `DISTRICTS`, `app/map.js`). After a first win the robot rides a cart to the next level; reduced motion skips the ride.
- Saved progress carries over, although the boards behind the level numbers changed.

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
