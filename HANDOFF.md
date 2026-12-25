# Toy Workshop: how it is now

A sliding-block puzzle game: 1000 levels in 20 worlds, played in a browser, as an installable offline web app, or as an Android app. One page of plain JavaScript on a canvas, no libraries. `docs/REVIEW.md` is the latest review with measurements and ideas; `docs/HISTORY.md` tells how it got here.

## Commands

```
python3 tools/build.py                     dist/index.html (+ audio, toys, avatar, scenes) and dist/offline
node --test tests/*.test.cjs               rules, engine, finger, all 1000 levels
node tools/replay.cjs                      every stored solution once more, through the engine
node tests/browser/features.js SHOTS_DIR   everything she can touch, in a real browser; add a part name for one part
node tests/browser/playthrough.js          all 1000 levels in one go with a scripted finger (about ten minutes, four workers)
node tests/browser/sounds.js               every sound and tune; cost.js: drawing time and memory; upgrade.js: old saves and offline
node tests/browser/exits.js                finished exits go grey and shut; every screen fills a wide window
node tests/browser/events.js               two events at once, the party for a finished one, its card leaving
node tests/browser/extras.js SHOTS_DIR|-    tokens on the blocks, daily puzzle, shop, symbols, toys that move, notes and photos
node tests/browser/quarters.js             the toy hunt's quarters
node tests/browser/holidays.js             greetings on the day, midnight on New Year's Eve, notes kept for a day, plain tokens
node tests/browser/stations.js             the change of cars after levels 10-40: a real win, hurried, less motion, missing pictures
node tests/browser/ipad.js                 iPads and iPhones upright and sideways: buttons, board, real wins sideways, turning in the middle of a drag
node tests/browser/page.js                 the page inside Claude: it stores itself, then the network goes away
node tests/browser/unpack.js               new toys and clothes dragged into place, event prizes held up, the robot's kind words
python3 tools/export-smoke.py dist/index.html
python3 tools/android.py ANDROID_JAR DX_JAR   dist/toy-workshop.apk, after build.py; then node tests/browser/android.js
```

`DIST=folder` in front of a browser test makes it use a copy of the build.

## Where things are

| What | Where |
|---|---|
| Rules: prizes, hearts, coins, good deeds, saving them | `app/campaign.js`, `saves.js` |
| Puzzle engine, clock, finger | `geometry.js`, `session.js`, `app/glide.js` |
| Levels | `content/campaign/NNN.json`, packed by `tools/pack-levels.cjs`; made by `tools/forge.cpp` (`tools/generate.cjs` for the old ones) |
| Easy and hard places within ten levels | `tools/rhythm.cjs`; run it, then the clocks, then build |
| Daily puzzles | `content/daily/NNN.json`; `tools/daily.cjs` picks them from what `tools/forge.cpp` made |
| Clocks | `tools/clock.cjs`: change it, run it, build |
| Puzzle screen, blocks, special blocks | `app/game.js`, `app/draw.js`, `app/fittings.js`, `app/frost.js` |
| Map, scenery, worlds and their names | `app/map.js`, `app/land.js`, `app/worlds.js` |
| New section, new world and finished event shows, winner stickers | `app/party.js` |
| Gift, wheel, toy hunt, chest | `app/arcade.js` |
| Bookcase and its 704 toys; how each moves and sounds | `app/bookcase.js`, `app/toys/shelves.json`; `app/toyplay.js` |
| Outfit shop | `app/shop.js`, `goods` in `app/campaign.js` |
| Notes and photos from him | `app/letters.js` |
| Love notes; the 500 deeds themselves | `app/love.js`; `app/deeds.js`, one line each |
| Timed events: dates, toys, star goals | `app/events.js`, screen in `app/calendar.js` |
| The portrait, a woman or a man, and the wardrobe | `app/avatar.js`, `app/portrait.js`, `app/avatar/` |
| Settings, guide, backup code | `app/settings.js`, `app/guide.js`, `app/backup.js` |
| Sound: player, notes, instruments | `app/sound.js`, `tools/audio/`: `lofi.py` makes the music, `noises.py` the effects (recorded instruments; sources and licenses in `orchestra.py`) |
| 3D art | `tools/render3d/` (needs Python with `bpy`; the game does not) |

## The rules in numbers

- **Stars:** three to start; each item used drops one; the last falls when time runs out.
- **Hearts:** five, all back every midnight. Running out of time or leaving a puzzle whose clock has started costs one. Restart is free but the clock keeps running. Love wins them back: things she did for him, things he did for her, on the honor code. One card a day fills them all.
- **Deeds:** 250 for him and 250 for her, in six lists. Each list is walked from end to end in a fixed mixed order; the save's `love.at` holds the places. It moves on with every deed, with the round arrow ("another idea", free) and with every new day, so nothing returns before its whole list has gone by.
- **Hard levels:** from 61 on, every level ending in 7. It has the heaviest board of its ten and a tighter clock, wears a sign on the map and pays 100. Places 1, 5 and 8 are the lightest boards with more time.
- **Quiet help:** every three times the clock runs out on the same level give ten seconds more there, up to thirty (`help`, the save's `stuck`). Nothing on the screen mentions it. Winning it, or losing on another level, starts the count again.
- **After a loss** the game says how many blocks were left, when there were six or fewer and it was the last part of the board.
- **Coins:** 50 a new level, 100 a hard one, 150 every tenth, 25 once per level for using no items. Tools cost 300 to 500, a missing toy 750 once half its shelf is won.
- **Wheel:** one spin for each finished section of ten levels. No free spins. The toys and clothes a spin can pay are chosen beforehand (`slices` in `app/campaign.js`), so every slice pictures the very prize it gives. The kind of prize won last (`wheel.last` in the save) is a third as likely on the next spin; otherwise the odds in percent are: one scratch 25, 300 coins 16, a freeze pair 13, something to wear 12, a hammer pair 11, an hourglass pair 10, three scratches 7, one toy 6.
- **Freeze:** the header's gears are the game's own, frozen or not; `behind_gears` in `tools/art_lib.py` takes the painted ones out of the icy art.
- **Toy hunt:** a new level with all three stars adds a star to the card; a lost star or a lost level takes one off. Three stars win one scratch, which opens one square. Scratches are shown as quarters (`art/quarters.webp`, twelve coins from `tools/render3d/quarters.py`): a smeared stack, the top one leftmost, and a digit; no words. She drags the top one to a square or starts right on the square. Rubbing there spends it, passing over does not; a half-done square keeps its quarter and waits; at 80% the rest fades (`ENOUGH` in `app/arcade.js`). A plain tap scratches by itself. Six cars and two buttons open the chest: three toys and something to wear. It takes about 15 scratches. The scratch is meant to be the most common prize of all (the owner, December 24, 2026).
- **Ordinary toys are earned:** three in a chest, three for a whole world with every star, a rare one on the wheel. Nothing small gives a toy. Scratches come from the card, from levels ending in 5 (one, for all three stars), a whole section with every star (one), the wheel, the daily puzzle and the daily gift (days 2 and 7).
- **Finishing a section** also wins something to wear; a world its trophy, backdrop and frame.
- **Putting away:** a toy or something to wear is hers the moment it is won, and stays in the save's `fresh` list until she drags it to its shelf or onto her portrait (`app/unpack.js`). Only its name is written there, no instructions and no count. The numbers on the bookcase and the portrait count that list. What an event pays is also held up on its own before the ride to the next level.
- **Kind words:** forty lines (`PEP` in `app/robot.js`) take turns whenever time runs out or she restarts; the save's `pep` remembers whose turn it is.
- **Finished exits:** an exit turns grey and a steel door shuts once no block left can use it (hidden doll colors, unpainted and rainbow blocks count as able to).
- **A woman or a man:** a new game asks who is playing; the Me tab changes it at any time, and each keeps a look of their own (`look.sex`, his things as `m-hat` and so on in the save). `women` and `men` in `app/avatar/avatar.json` list what is only for one of them; the rest is shared, with the shared clothes rendered again for his shoulders (`-m`). Prizes and events only pay what fits (`fits` in `app/campaign.js`, `HIS` in `app/events.js`). Hair and beards are free. His pictures sit in files of their own, fetched only when needed. The models are in `tools/render3d/men.py`; render, look at and pack them with `avatar.py`. The love notes are still written for a wife about her husband.
- **Events:** one every month, eighteen holidays (every federal one, and Valentine's, St. Patrick's, Easter, Mother's, Father's, Halloween and the first night of Hanukkah), her birthday and the anniversary (both set in Settings). Stars won while one is on count toward its limited toys. Events that run together lie fanned out on the map, the first to end on top. Winning the last prize of one brings its own party (the save's `feted` keeps it to one; a missed party is held when the map next opens), then its card leaves the map. Stars needed: a month 40, 100, 180, 280, 400; a holiday 45, 90; the two private weeks 30, 65, 105, 150. Saves from before these goals are moved up once, keeping what was won and how far along the next prize was (`climbed` in `app/events.js`, marked `goals-2` in the save).
- **The day itself:** on each of those days, her birthday and the anniversary, the first visit to the map opens with a greeting (`GREET` in `app/events.js`, `day` in `app/party.js`; the save's `feted` keeps it to one, as `day-` and the event). Memorial Day, Veterans Day and Dr. King's day are quiet: no cheering, no dancing. On December 31 a clock over the map counts down; midnight is greeted there and then.
- **Notes for a day:** a hidden note or photo can carry `on`, one of the ids in `GREET`. It leaves the usual order and comes out after that day's greeting, or the next time the map opens. Which year is meant follows from the time in the note's own id.
- **Tokens on the blocks:** each month has its own (`TOKENS` in `app/events.js`). Three plain blocks carry one on a new level or a daily puzzle, one on a replay, and one on a board that is full of signs already (`BUSY` in `app/game.js`). Every one counts as one: no numbers on them, no shining ones, no doubling. Every 20 win a scratch, 200 coins, a tool or 200 coins, in turn; the 360th wins the month's golden toy. The month therefore stays on the map after its last star prize.
- **Daily puzzle:** one a day once level 30 is done, also after level 1000. No heart, 100 coins, a scratch, tokens, and every fifth brings two scratches and a note from him. A puzzle waits until she has met every kind of block on it.
- **Outfit shop:** four things a day, the same all day, only what suits the portrait and never what only an event brings. 600 to 1,800 coins (`TAGS`).
- **Symbols:** a switch in Settings, off at first. Red heart, blue ring, green triangle, yellow star, purple diamond, on blocks and exits.
- **Notes and photos from him:** Love Notes, From him. One comes out with every chest, every fifth daily puzzle (a note first) and every finished world (a photo first), oldest first. Words are kept under `toy-workshop.notes` and photos in the browser's own database, both only on her phone: they must never go into this project or onto the public page. The backup code carries the notes, not the photos. Starting over leaves them alone.
- **Music:** calm lofi, 66 to 80 beats a minute, one radio for the whole game (`track` in `app/worlds.js`): a world opens with its own track and every second level brings the next of the twenty. No bells, music boxes or old tunes, and no change on holidays: nothing in it should sound like Christmas. It does not speed up when time runs short; the ticking does that job.
- **On the way:** her portrait and the icons fade out as he drives off and in again when he arrives (`FADE` in `app/main.js`).
- **Every prize is saved before it is shown.**

## Decisions made without asking

- The puzzle bench looks the same in every world, true to the approved screenshots.
- Level 51 keeps the approved screenshot's layout (with purple and green for its two orange blocks, one yellow exit, and the red exit two squares lower).
- The map lamp made way for her portrait. Daily goals are gone, so nothing on the map is a to-do list.
- Restart, leaving, toy numbers and prices as above.
- The card for "in the mood tonight" shows a jar of roses and words, nothing more.

## Releasing

**Two versions are in use** (the owner, December 24, 2026): the web version on the Home Screen and the private page in Claude. Release each round to both. The Android file is an extra, only made when asked for. Never change that address or the save's key, `toy-workshop.save`: progress lives on her phone under both. A phone fetches an update while the game is open and online, and shows it once the game has been fully closed and opened again.

- **Private page** (claude.ai): `dist/index.html` plus the five folders. Claude allows no worker, so it cannot be *opened* without a network. `app/files.js` stores every file in the background, in the browser's own store or else in memory; from then on the open page plays on without a network, and a later visit fetches only the page.
- **What an update costs:** the page alone, about 0.5 MB packed. Art, sounds and toys lie beside it and are fetched again only when they change. The worker (`offline/worker.js`) installs a version only if the page and every picture it cannot open without have the exact fingerprint expected.
- **Offline web app:** upload `dist/offline` to any https address. Every build gets its own version; phones update themselves the next time they are online.
- **Android:** raise `VERSION` and `NAME` in `tools/android.py`, build, install over the old one. `android/test.keystore` signs it and must stay the same, or phones refuse the update and progress would be lost. It is a test key kept with the project: make a private one before putting the app in a store.
- The public web address (GitHub Pages) serves the files of `dist/offline`, copied into the separate repository `toy-workshop-play`. Copy them there with every release.
- Progress is separate in each of these. Settings, Back up moves it.
- **Looking around:** Settings, Back up, "I have a code to paste", then type `open level 500` (any number to 1000) instead of a code. Everything before that level is open, with toys, spins and scratches to try. It replaces the progress on that device, so copy the backup code first.

## Needs real phones

1. Dragging on 8x9 and 9x9 boards, and roped blocks (level 651 on).
2. How the music and effects sound through a phone speaker.
3. Notch and home bar in the installed web app; first start in airplane mode.
4. Installing the Android app, the Back key, and opening Messages from a love note.
5. Heat and battery after half an hour.
6. How hard the levels feel. The winner screen shows the time left.
7. Choosing photos for the notes box inside the Home Screen version, and whether they are still there after a few weeks.

## Cars and stations (round 23)

- Each neighbourhood of ten levels gets its own car. Ready: the five of world 1 (red cart, streetcar, brick car, gear engine, parade coach). From level 51 on he keeps the parade coach until more are made. `CARS` in `app/map.js` says how many exist; stations, extra height and the show follow from it.
- After levels 10, 20, 30 and 40 `map.travel` plays the change (`PLAN`, `CUES`, `changing`, about 13 s): old car into the dead end, across the platform, off with the new one. The Play button hurries it; reduced motion skips it. The car of a station ahead is only a dark shape with a question mark.
- The robot is stored once without a car (`art/bot_ride|into|out|cross|seat`); a car is one sheet of 28 pictures. Cars 2 and up and all stations are in `app/cars` and load on demand; the red car stands in until then.
- Another car: a class in `tools/render3d/cars.py` and its line in `CARS`, a function in `stations.py`, then `frames`, `pack`, `render`, `pack`, `CARS` one higher in `app/map.js`, a line in `WOW`, and `python3 tools/build.py`. A seam between two big worlds (after level 50, 100, ...) has the tunnel and needs its own place for a station.

## iPad and screens held sideways (round 24)

- Same web version, same address, same saves. Upright, every screen is the 1024-wide column as before.
- Sideways (wider than 1.15 times the height) a level has its own arrangement: `measure` in `app/main.js` sets a lower, wider stage and `seats` in `app/game.js` places its three parts (header, board, tools). Anything new drawn in a level goes inside one of these parts.
- On the map `env.apart()` moves the portrait and the icons out beside the track and enlarges them. The other screens keep their column.
- `cost.js` takes a screen size: `node tests/browser/cost.js 1180,820,2`.

## Events take turns (round 25)

- A star counts for one event only. `events.active` gives the order: big days and private weeks by what ends first, the month last. `cheer` in `app/campaign.js` fills the first until its last prize is won and hands the rest on. The month's tokens are separate and always count.
- Goals are unchanged. At ten new levels a day (about 28 stars) a month's 400 stars take some 14 days and each big day some 3, so December with all three of its big days still fits.

## The iPhone and iPad app (round 26)

`ios/` is a real app: `App/Main.swift` shows the finished game full screen from files inside the app (address `workshop://game/`), so it never needs the
internet. It adds what Safari does not have: vibration, a clipboard, and a second copy of the progress in the app's own file (`progress.json`), put back
if the page's own store is ever lost. His notes and photos stay in the page's store only. Bundle name `app.toyworkshop.game`, iOS 16 and later.

- Pack: `python3 tools/build.py && python3 tools/ios.py`, then open `ios/ToyWorkshop.xcodeproj` in Xcode.
- Without a Mac: push to the branch `ios`. `.github/workflows/ios.yml` builds it on one of GitHub's Macs, plays level 1 in the simulator with real touches
  (`Tests/Play.swift`) and leaves the unsigned app, pictures and logs on the branch `ios-build`.
- An iPhone only installs a signed app, and only the owner's own Apple account can sign it.
- The app and the web game keep separate progress: move it with the backup code in Settings.

Fixed on the way: the month's collectibles had no picture for their flight back to the map, which stopped the map's drawing for 0.8 seconds after a win.

## Exits, jar, countdown (round 27)

- A won level leaves through `app/gates.js`: a random shape (red, yellow or purple) with the sideways arrow of the levels, a blue exit to replay and a green one to go on, each named in its colour. Dragging is the only way (tapping a name wiggles the block and shows the hint) (out-of-sight buttons remain for screen readers and keyboards).
- `app/jar.js`: during an event with collectibles, each one flies from its block's exit into a jar left of the clock.
- The map's squares have no titles. The event square has a rim that runs down and the time left; red in the last day.
- Stars sit on a plate: on the won screen and under levels on the map.
- Not built yet: the iPad layout in `docs/ipad-mock/` (the small robot stays on the clock).
- The checks press buttons that a big day's greeting covers. Set `TODAY=2026-12-23T12:00:00` to run them as on an ordinary day; `tests/browser/ways.js` covers this round.

## Robot, replay words, inset countdown (round 28)
- His original art is kept (the user disliked drawn arms). `together` in `app/robot.js` limits every movement but the letting-go when time runs out, so no joint comes apart; to let him wave again we need new art of him whole, arms out (asked for).
- Replaying a finished level (from the map or Replay) he waves and says one of `AGAIN` in `app/game.js`.
- The event countdown is one bar lying in a groove pressed into the icon square (`groove` in `app/arcade.js`), the empty part the same leather only deeper, amber, red in the last day.
- The move counter is gone from the puzzle screen (user asked); the stars sit centred on their plate. Saves still keep `practiceBestMoves`.

## Later mechanics (round 29)

- Rules in `geometry.js`: `holes` (squares cut from the board), gate `rests` (the last exit used shuts until another is used; it never rests if nothing else could get out), `lift` with `lifted` blocks (they come up once the floor over the platform is clear). A bomb is a `fuse` (seconds) on a block: at zero it takes one star and play goes on. Fuses use game time, so Freeze stops them.
- New shapes `t i z s x` in `tools/shapes.cjs`; the packed line stores the shape index in base 36.
- Levels: `tools/enrich.cjs` reads `content/campaign` (unchanged) and writes changed boards to `content/extras`; `pack-levels.cjs` uses those in their place. Each one is played through by the engine before writing. Run `node tools/enrich.cjs 10 1000` then `node tools/enrich.cjs news`.
- First seen: barrier squares (wood or hole, drawn inside the ordinary frame; the user wants the frame unchanged) 10, T 21, resting exit 30, bomb 40, zigzag 55, platform 73, cross 102. The robot says so on that level.
- Drawing is in `app/mech.js`. Checks: `tests/mech.test.cjs`, `tests/browser/mech.js`.
- Not measured: how hard the changed levels feel. A solvable replay proves they can be won, not that the clock is comfortable.

## The leather look (round 30)
- `app/look.js`: crumpled-leather grain (generated, no drawn lines) for floor, fabric, header and blocks; 1x1 and 2x1 floor pieces; the border is one padded, stitched leather ring with the exit openings cut out of it (`bezel`); block thickness and cast shadows (drawn once per block picture and kept); worn item icons.
- Exits are the owner's four pictures (`artwork-source/exits`). `python3 tools/exit_art.py && python3 tools/exit_colors.py` cuts them out, removes the arrow and recolors them into `app/art/exit_*`. In `app/draw.js`: the flat part lies in a notch cut through the wall, the raised bar rests on the leather.
- Exit slide is ease-in-out. No squishing and no gate jaws (owner's choice). Neighbouring holes are drawn as one.
