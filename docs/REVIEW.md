# Code and game review, December 22, 2026; levels, prizes and suggestions updated December 23

This covers the rules, puzzle engine, levels, drawing, sound, saving and offline use. What was wrong was fixed on the spot.

## Found and fixed

| Where | What was wrong | Now |
|---|---|---|
| Tied blocks | On 22 levels the stored solution could not be done with a finger: a block stood in front of its exit while its partner on the rope was stuck. | A good tug lets the rope give. All 1000 solutions are tested with the real finger rules (`tests/glide.test.cjs`). |
| Hearts and clock | Restart gave a full new clock for free, and leaving cost nothing, so no one ever had to lose. | Restart puts the blocks back while the clock keeps running. Leaving a puzzle whose clock has started costs a heart; the game asks first. |
| Bonus time | With a running clock, sending out the same clock block after every restart would have given endless time. | It pays once per attempt. |
| Toys and coins | In simulated play an average player finished level 1000 with 284 of 683 toys and 45,000 coins that bought nothing. | A gift level holds two toys from world 6 and three from world 13, and once half of a shelf is won, coins (750 each) finish it. Same player: about 480 toys, coins spent all along. |
| Memory | Every screen left its backgrounds behind: 39 MB grew to over 450 MB in one tour, enough for a phone to reload the page. | The store of ready-made pictures has a limit (`LIMIT` in `app/draw.js`). All pictures together stay under 300 MB. |
| Start | A blank screen while the first 8.8 MB arrived. | A loading sign after 0.14 s with real progress, 7.6 MB, and a "Try again" button if something fails. |
| Battery | The screen was redrawn at full speed even when no one touched it. | Half speed after eight quiet seconds. |
| Progress | It lived in one browser only. Moving to another phone or app meant starting over. | Settings, Back up: a code to copy and paste. |
| Sounds | Seven finished sounds were never played. | Connected: two-star fanfare, his sigh and yawn, nesting dolls, one-way squares, applause at the end, sleigh bells. |
| World cards | The store for toy and scene pictures dropped pictures still on the screen, so "Every world" showed blank cards. | It only drops what is not in use; `tests/browser/cost.js` checks every screen for it. |
| Files | 15 pictures nothing used. | Removed. |

## Puzzles

| World | Blocks | Moves | Seconds | Seconds a move | Board filled | New |
|---|---|---|---|---|---|---|
| 1 Toy Workshop | 16 | 19 | 56 | 3.0 | 62% | arrows, ice, closed exits, crates, screws |
| 2 Clockwork Atelier | 20 | 25 | 83 | 3.4 | 72% | keys and locks, blocks in blocks |
| 3 Candy Kitchen | 21 | 25 | 86 | 3.4 | 69% | posts, clock blocks |
| 4 Gift-Wrap Hall | 22 | 25 | 83 | 3.3 | 71% | wrapped blocks |
| 5 Parade Street | 21 | 25 | 82 | 3.3 | 72% | parade blocks |
| 6 Paint Studio | 21 | 27 | 87 | 3.2 | 71% | bare wood and paint |
| 7 Carousel Fairground | 22 | 26 | 84 | 3.2 | 72% | turning blocks |
| 8 The Switchyard | 22 | 26 | 84 | 3.2 | 72% | button and bars |
| 9 Harbor Lights | 21 | 26 | 86 | 3.3 | 72% | one-way squares |
| 10 Little Theater | 22 | 26 | 84 | 3.2 | 73% | two-color exits |
| 11 Clock Tower | 22 | 26 | 83 | 3.2 | 73% | alarm blocks |
| 12 Lantern Forest | 20 | 23 | 84 | 3.6 | 67% | lights out |
| 13 Rainbow Garden | 22 | 26 | 83 | 3.2 | 72% | rainbow blocks |
| 14 Sail Loft | 22 | 27 | 86 | 3.2 | 72% | tied blocks |
| 15 Key Vault | 22 | 26 | 83 | 3.2 | 73% | padlocked exits |
| 16 Nesting Dolls | 22 | 28 | 88 | 3.1 | 73% | nesting dolls |
| 17 Dinosaur Valley | 22 | 27 | 87 | 3.2 | 73% | big crates |
| 18 Treasure Island | 22 | 27 | 86 | 3.1 | 73% | golden blocks |
| 19 Cloud Castle | 21 | 27 | 89 | 3.3 | 75% | steamed-up exits |
| 20 Toymaker’s Palace | 23 | 28 | 87 | 3.1 | 75% | all of it together |

- Each level has a stored solution that passes the engine, the finger rules and a real browser.
- From world 3 on, size and pace stay level. Later worlds get harder through new kinds of blocks and mixing them, not through bigger boards; 22 blocks is about what a phone-size board holds.
- How hard a level feels has only been judged by the owner on the first few. The clocks (`tools/clock.cjs`) are a rule of thumb.

## Easy and hard, since round 18

Inside every ten levels from 61 on, the boards were put in a new order by weight. Averages: the hard seventh level has 29 drags and 3.1 seconds for each, the easy ones (first, fifth, eighth) 23 to 25 drags and 3.6 to 3.7 seconds. No board was changed.

## Prizes, simulated

Ten levels a day, one daily puzzle, two good deeds, tokens as an ordinary player finds them.

Goals and prizes as of December 24, 2026, 60 days; in brackets the same player under the rules of the day before.

| Player | Levels reached | Scratches won | Chests | Ordinary toys | A month's last prize |
|---|---|---|---|---|---|
| 10 levels a day, wins 92%, 8 of 10 with three stars | 550 | 295 (141) | 19 (9) | 72 (173) | day 16 (5) |
| 10 a day, wins 80%, just over half with three stars | 458 | 192 (47) | 12 (3) | 48 (99) | day 19 or 20 (5) |
| 5 a day, wins 80%, just over half with three stars | 232 | 138 (26) | 9 (1) | 32 (51) | not reached (9) |

- Fewer toys, and nearly all of them out of a chest that took about 15 scratches.
- Chests are still rare for some, so a note from him also comes with every fifth daily puzzle.
- The coins are what is left when nothing is bought. The outfit shop now gives them a use: four things a day, 600 to 1,800 each.

## Graphics and speed

Measured at iPhone size and sharpness with the processor slowed four times (`tests/browser/cost.js`).

- Script takes at most 3.4 of the 16 ms a picture may take. Each picture paints the screen over three to eight times, with at most a dozen live shadows.
- One long session of 250 levels does not grow.
- All 20 worlds have their own cloth, railway, toys, music and arrival scene. The puzzle bench looks the same everywhere on purpose, to stay true to the approved screenshots.

## Loading, saving and memory, December 24, 2026

| | Before | After |
|---|---|---|
| The page itself, packed | 5.8 MB | 0.5 MB |
| Download for an update of the program | 6.2 MB with the icons | 0.5 MB |
| First visit until it opens (10 Mbit, slowed processor) | 9.5 s | 7.6 s |
| Opening it from the phone (slowed processor) | 4.5 s | 4.0 s |
| One save late in the game | 20 ms | 5 ms |
| Clothes and stickers kept in memory | up to 160 pictures, no limit in bytes (over 150 MB) | 40 MB, more only while all are on screen |

Looked at and left alone: the effects take about 70 MB once unpacked. One channel would halve that, but they are truly stereo and would lose width and up to 4 dB. Unpacking the pictures ahead of the first screen gained nothing.

## Offline

- Web version (`dist/offline`): the first visit stores all of it; after that it opens and plays without a network. iPhone and Android. It needs an https address.
- Android app (`dist/toy-workshop.apk`): everything inside, and no permission to use the internet at all.
- The private Claude page cannot be opened offline: Claude does not allow the helper program (a service worker) that keeps a page on the phone. Once open and loaded it plays on without a network.

## Not checked

- Any real phone: feel of dragging, heat, sound through a phone speaker, the Android app's installation.
- The sounds were checked by pitch, loudness and length, not by ear.

## Known limits

- An iPhone cannot vibrate from a web page, and its silent switch mutes the game.
- Closing the game in the middle of a puzzle starts that puzzle over, without costing a heart.
- `drag.js`, `hammer.js`, `restart.js` and `circular.js` are from before the rebuild and only used by old tests and checkers.

## Suggestions still open

1. **His words and pictures.** The box for notes and photos is there; it is empty until he fills it.
2. **Clocks from real play.** After a few weeks, a list of her times would show which levels are too tight or too easy.
3. **A level for two.** A puzzle now and then that needs both their thumbs on the screen.
4. **A husband's version of the love notes**, for when he plays.
5. **A real iPhone app** would add vibration and "your hearts are full" messages. It needs a Mac and a paid Apple developer account.
