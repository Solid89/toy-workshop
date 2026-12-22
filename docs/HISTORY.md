# What changed, round by round

Notes from checkpoint 35 to the seventh iPhone test, kept for the reasons behind things. Much of it has been replaced since: `HANDOFF.md` says how the game is now.

## Release candidate 1

Continues from checkpoint-35 (96424d4). `python3 tools/build.py`, `node --test tests/*.test.cjs`, `node tools/replay.cjs`, `python3 tools/export-smoke.py dist/index.html`.

## Map
- `app/` screen layer (canvas), progression (`campaign.js`), sound, cut art (`app/art`), fonts (Baloo 2, OFL).
- `tools/art.py`, then `art_frame.py`, `art_robot.py`, `art_gears.py`, `art_map.py` cut `app/art` from `artwork-source/screens`.
- `app/stars.js` draws the stars and the end-of-level show; `app/sound.js` synthesises every effect; `tools/art_wood.py` makes the crate wood and small frost art.
- `app/hearts.js` draws hearts and the heartbreak; `app/arcade.js` is the gift, prize wheel, toy hunt, chest and bookshelf. Their rules are in `app/campaign.js`, which saves a prize before it is shown.
- `tools/render3d` models and renders the map robot, his cart and all clay and toy art (`robot.py`, `extras.py`), and `pack.py` trims them into `app/art` and `frames.json`. Needs Python 3.13 with `bpy`, numpy and Pillow; the game itself does not.
- `app/map.js` is the scrolling world map, `app/gears.js` the idle gears; `app/main.js` ties the screens together.
- Each level file also holds `shift`: how many extra drags it needs beyond one per block. `tools/generate.cjs` + `solver.cjs` make `content/campaign/NNN.json` (level, verified replay, par).
- `drag.js` and `saves.js` are unchanged from checkpoint 35; `geometry.js` gained `glide` and `exitPath(..., from)`, `session.js` gained `remainingMs`.
- Browser checks: `tests/browser/` (playthrough.js, features.js, sounds.js, upgrade.js).

## Decisions made without asking
- Rebuilt the screen layer; the old renderers and their tests were removed (still in history at checkpoint-35).
- Level 51: the screenshot's blocks on 7x8, but its two orange blocks became purple and green under the five-color limit, the second yellow exit is gone, and the red exit sits two squares lower so its block does not start beside it. Par 18, as in the screenshot; countdown 1:50 (screenshot: 1:15).
- Restart is free. New players get 500 coins and 3 of each tool. Win: 50 coins, 150 every tenth level, first time only, plus 25 once per level for using no items. Prices: freeze 300, hammer 500, hourglass 400.
- Freeze 10s, hourglass +15s. The clocks come from `tools/clock.cjs`; see the seventh iPhone test below.

## Changes after the first iPhone test
- Exits have no arrows. Blocks travel over a coloured floor and under the outer lip (`gateFloor`, `gateLip`, `openings` in `app/draw.js`).
- Magnetic exits. Lean starts 1.1 cells from the wall, the block is taken at 0.5 cells without lifting the finger. Tune (now in `app/glide.js`) `PULL_FROM`, `TAKE_AT`, `INTENT`.
- Live robot (`app/robot.js`), cut from the approved screenshot by `tools/art_robot.py`: brows and eyes worry more as time falls, and he hides behind the placard at time-out. While frozen he uses the screenshot's fixed frozen pose.

## Changes after the second iPhone test
- Free dragging (`app/glide.js`): any direction, sliding along obstacles and into gaps; arrow blocks keep to their arrows. Commits go through `geometry.glide`. The pull settings now live in `app/glide.js`. `drag.js` (straight slides) remains only for the replay checker.
- One drag is one move. (`par` in the level files counts drags; since the sixth test only the generator and tests use it.)
- Timer lamps drain smoothly (`session.snapshot().remainingMs`); the red lamp is steady until only it is left, then flashes (steady with reduced motion).
- Background cloth is synthesised without repeats (`weave` in `tools/art_lib.py`).

## Changes after the third and fourth iPhone tests
- All boards but 51 are new (`tools/generate.cjs`): replaced again after the fifth test, see below.
- Every exit is exactly as long as the largest block of its color needs (`needed` in `tools/generate.cjs`; tested).
- Because exits are now exact, they draw their block sideways into line while the finger pushes out beside them (`guide`, `REACH`, `DRAW` in `app/glide.js`). With the finger half a square off line, 95% of the exits in the stored solutions still take the block (29% before).
- Exits are a notch cut in the leather rim with a tray level with the board and a moulded bar. Finished colors fade back.
- Tool tiles, board frame and both headers were re-cut without leftovers from the screenshots.
- Corner gears are whole gears rebuilt from the visible slices. Each rests 2-10 seconds, then turns a few teeth; starts are staggered. They stop while the clock is frozen or motion is reduced.
- The world map is one track through all 100 levels, scrolled by finger, wheel or arrow keys. Ten districts of ten levels, each with its own cloth and scenery (names are placeholders in `DISTRICTS`, `app/map.js`). After a first win the robot rides a cart to the next level; reduced motion skips the ride.
- Saved progress carries over, although the boards behind the level numbers changed.

## Changes after the fifth iPhone test
- Board rules, all tested: at most five colors (red, blue, green, yellow, purple; orange and cyan are retired), one exit per color, no block starting beside its own exit. All 100 boards are new: 7 blocks on Level 1 rising to 19-25 on 81-100, and at least one block must be moved aside on every board (2.0 on average on Levels 1-10, 3.45 on 81-100). 73 pars are proven minimums, the rest are best found. 33 boards have a shuttered exit.
- Shuttered exits (`opens` on a gate): shut until that many blocks have left. Introduced on Level 14. Hammer breaks do not count, as with ice and crates.
- Stars: the par rule was replaced after the sixth test, see below. The best result per level is saved and shown on its medal.
- `saves.js` gained two additive fields, `stars` and `perfect`; older saves load unchanged and simply have no stars yet.
- Marks are moulded into the blocks (`piece` in `app/draw.js`); frozen blocks wear the freeze item's frost and icicles; crates are walnut and brass and break apart when they open.
- The freeze closes in from the edges and melts from the middle (`iceStep`, `meltMask`, `icy`, `meltwater` in `app/main.js`). The clock runs again as soon as the thaw starts.
- The hourglass pours its 30 seconds back into the lamps over one second. The armed hammer shows only on its own tile.

## Changes after the sixth iPhone test
- Par is gone from the game. A level starts with three stars; each item used drops one (it dangles, then falls off the screen), but never the last. That one falls only when time runs out.
- Losing: remaining stars fall one by one while the robot weeps and watches them, he slips behind the placard, and only then does the time-out dialog open (3.7 s with three stars). Reduced motion skips straight to it.
- Hearts: five. Only running out of time costs one, not restarting or leaving. The heart breaks in the dialog. Replenishing is undecided, so at zero a free refill stood in for it (replaced after the seventh test).
- Before the first move, after 4 seconds without a touch, the robot leans in, drums his fingers, bounces and looks at the player (`eager` in `app/robot.js`, `WAIT` in `app/main.js`).
- A held-up block that suddenly has a way round rushes along that way (`rush` in `app/main.js`, `path` from `app/glide.js`) instead of appearing at the finger. Letting go or reaching the exit mid-rush finishes the trip first.
- The map robot is a full-body 3D model of the game's robot with 185 rendered frames: waiting beside his level, hopping into the cart, riding, leaping onto the new medal, cheering, stepping down. The track now runs straight past each medal so the cart has somewhere to stop. Play works during the ride.
- Map icons. Gift: once a day, seven gifts in turn, icon gone once claimed. Wheel: one free spin a day plus one for each of three daily goals. Toy hunt: 4x4, 6 cars, 2 buttons, 8 empty; a new level earns one play and the first time with three stars one more; players with progress start with one play per finished level. A full set opens a chest with one of 12 clay toys, never a repeat until all are found, then 200 coins. Bookshelf: each full shelf of four pays 3 hammers, 3 freezes or 3 hourglasses. Days follow the device's clock.
- `saves.js` gained `hearts`, `daily`, `wheel`, `hunt` and `shelf`; older saves load unchanged.
- The frozen screen's frost now also covers the strip above the header on tall phones.

## Changes after the seventh iPhone test
- Hearts: all five come back each new day (local midnight), saved in `love.day`. Before that, the "For Him" screen (map icon, the hearts pill, or the dialogs at zero hearts) offers three good deeds for her husband. It runs on the honor code: tapping "I did it" pays at once. The first card pays a heart (up to 10 a day, and waits while all five are full), the second 100 coins (5 a day), the third a tool (3 a day). The day decides which deeds appear. Edit them in `DEEDS` in `app/campaign.js`.
- Deeds that are messages also have "Write it": suggested words to edit, a link that opens Messages, and Copy. The game never says a message was sent and never saves the words. The private page runs in a frame that may block the link; Copy is there for that.
- Toy hunt plays are scarce: one for every fifth new level (its medal carries a small card on the map), none for stars, one on day 7 of the gifts, and one wheel slice (about 1 spin in 19). A play is 4 scratches, so a full board takes four. The save field `hunt.left` holds the scratches left over. Saves from before have their plays counted again at one per five levels; toys already found stay.
- Chests fill one shelf at a time, so the first shelf's prize comes sooner.
- Clocks: 4s + 1.6s a drag (rising to 2.7s by level 50) + 3s for each block that must first move aside, with a little grace on levels 1-3, min 30, rounded up to 5. Level 5 went from 80s to 30s, 51 from 110s to 65s, 100 from 160s to 95s. Tuned on one report (level 5 done with over a minute left of 80s). To change them, edit `tools/clock.cjs`, run `node tools/clock.cjs`, then build. The win screen shows the time left, to help with this.
- The last ten seconds tick, the digits jump, and the robot's panic now scales with the clock's length.
- Losing: the robot lets go, hangs for a moment and drops straight down behind the placard, hands included. Nothing fades.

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
6. Frame rate during the thaw and the three-star show.
7. How the new sounds feel; they were measured (level, length, difference) but not heard.
