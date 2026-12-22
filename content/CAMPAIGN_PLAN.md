# Toy Workshop build plan

One tap of **Next** authorizes one numbered checkpoint. A checkpoint ends with saved work, verification results, and the next number. Level-production checkpoints 43–46 and 49–53 are queues: one tap authorizes at most three levels, or one complex puzzle. If interrupted, Next resumes the open checkpoint. Usage per step cannot be guaranteed. Before a risky edit, record the last working revision. During longer steps save intermediate work. Never mark an interrupted or unverified step complete.

The first proposed release covers two worlds of 50 levels each. Later worlds use the same production process. The visual references are the approved yellow-block play screen, dimensional wind-up robot, simplified gates, world map, Level 51 and Freeze mockups. Level 51's arrangement is concept art; its playable layout must pass the same checks as every other level.

## Approved rectangular campaign requirements

No rectangular board may exceed 9 columns or 9 rows. Use these flexible targets: levels 1–5 6 × 6; 6–15 6 × 6 to 7 × 7; 16–30 7 × 7 to 8 × 8; 31–50 8 × 8 to 9 × 9; 51–75 7 × 7 to 9 × 9; 76–100 8 × 8 to 9 × 9. Smaller strategic boards remain welcome. The existing 5 × 5 Level 3 is a development/display fixture; authored campaign puzzles start at checkpoint 43.

Build difficulty through repositioning, constrained paths, unlocking dependencies, opposing moves and irregular shapes. Include nested colored shells, matching screws and screwdrivers, keys and locks, frozen blocks, and directional restrictions. Teach each mechanic before combining it. Prefer intentional chains and alternate routes that require evaluation. Avoid decorative obstacles, same-layout recolors or rotations, early straight-out exits for most pieces, and difficulty driven by density or timer pressure.

Assess required sequences and intermediate moves, immediately reachable exits, interdependence, maneuvering space, geometry, mechanic interactions and tempting but bad routes. Report proven minimum move counts separately from best-known replay lengths. Use occupancy and board size as supporting measures. Verify every released puzzle with retained real-engine replays without optional power-ups. Reject circular dependencies, unsolvable puzzles and layouts relying on unintended behavior. Tune countdowns through human playtesting. Test 9 × 9 touch targets, readable mechanic art and accurate gate clearance without sacrificing the approved style.

These requirements apply to rectangular row/column dimensions. Circular track counts and angular slots are separate mechanics metrics to specify in checkpoints 33–34.

## A. Establish a recoverable project
1. Inventory the editable game ZIP if provided, approved artwork, mockups and features. Record what can be reused and what is missing. If there is no source, record a fresh-build baseline. Save the project brief and checkpoint ledger.
2. Run the existing build, or create the smallest runnable project for a fresh build. Capture the baseline at phone and iPad sizes. Record any independently reproducible jitter.
3. Establish source versioning, a repeatable build command, a smoke check and a recoverable snapshot. Verify that restoring it produces the baseline.
4. Define editable settings for colors, materials, sizing, lighting, animation durations and motion preferences. Give gameplay values separate names and units.
5. Define versioned world, level, shape, gate, tool and artwork records with stable IDs. Validate the sample, independent per-level countdowns and the hard 9 × 9 cap.
6. Define versioned local saves for progress, coins, inventory and settings. Test round-trip, migration and recovery from an interrupted write.

## B. Make one honest playable puzzle
7. Implement occupied-cell shapes, variable board dimensions and collision rules. Test singles, bars and the empty elbow of an L.
8. Implement touch dragging, snapping and cancellation. Use a single position for drawing and collision. Check a slow drag held against a blocker.
9. Implement exits from all four sides with color, orientation and full-span clearance. Verify adjacent three-cell cyan and one-cell red exits.
10. Implement timer, moves, win, timeout, restart and app background/resume rules. Verify a single win or timeout can resolve only once.
11. Build the level replay checker using the game's movement rules. Replay a known solution without consumables and reject an illegal move.
12. Deliver one end-to-end playable puzzle. Test load, drag, collision, exit, win, restart and save on a portrait layout.
13. Prove offline packaging early: install a private test build, finish the initial download, cold-launch offline, solve a level, close and restore progress. Report simulator and physical-device checks separately.

## C. Match the approved visual design
14. Build responsive header, timer, board and toolbar placement. Reserve safe areas and clearance between gates and tool badges.
15. Implement dark multitone woven canvas and leather rim with short rounded cream stitches following the corner curves.
16. Implement satin pegboard and glossy raised pieces, including clean inner elbows, grounded shadows and visible seams between same-color pieces.
17. Implement simplified gate art and masking. Capture a piece over the ramp and under the lip. Confirm neighboring gates remain distinct and completed gates turn translucent charcoal.
18. Integrate the approved timer housing PNG, fixed-width digits and fitted live lenses. Verify digit changes cause no layout shift.
19. Integrate the dimensional robot art and its pose behind the placard. Establish separate controls for eyes, brows, fingers and body.
20. Install the four approved icon PNGs and live gold badges. Confirm accessible action names, comfortable taps and the unlabeled layout.
21. Review a full screen beside the approved mockup and profile resting, dragging, blocking and exiting. Save the first visually approved reference build.

## D. Add tools and character reactions individually
22. Freeze: pause only the countdown, consume once and leave touches working. Verify expiration, restart and resume.
23. Add Freeze visuals: blue environment, edge ice, timer icicles, lit stopwatch and robot response. Preserve block colors and gate readability.
24. Hammer: select an eligible target, lift the hammer out of its button, strike and resolve removal once. Define and test how destruction differs from a matching exit.
25. Sand Timer: add the configured seconds once and carry a stream of golden sand from the button to the timer.
26. Restart: rewind the board into its initial arrangement and verify the result against a fresh level start; define inventory behavior explicitly.
27. Animate robot idle, watching, worry, win and failure, including retreat behind the timer. Tune durations independently and provide reduced motion.

## E. Build and prove the puzzle vocabulary
28. Prove larger grids with original layouts, including 6×6, 7×8 and 9×9 examples. Check touch scale and full-width gates on the smallest supported screen.
29. Add single-direction and axis-only pieces. Verify movement restrictions in drag, collisions, exits and replay.
30. Implement linked keys and locks with visible feedback. Test matching IDs and blocked access.
31. Implement exit-count frozen blocks, visible counters and thaw. Test which exits count and prevent duplicate events.
32. Implement multi-block concealment crates. Verify concealed outlines and colors stay hidden until the required exits, then reveal the real pieces.
33. Build the circular board model and rotation controls. Check angular snapping, collisions and touch handling at ring boundaries.
34. Add radial transfers, matching outer exits and inner-key/outer-lock alignment. Validate one original concentric-ring puzzle end to end.
35. Test mechanic combinations in small fixtures, including tool actions and restart. In bounded substeps, add matching screw/screwdriver and nested-shell fixtures after the earlier mechanics, then test each individually before combining them. Flag impossible dependencies and ambiguous rule interactions.

## F. Build the campaign and prove its boundaries
36. Implement the ascending map, numbered markers, completed checks, current highlight and locked future levels.
37. Implement single-step progression and the upward travel animation. Test replays, repeated taps and reopening halfway through travel.
38. Implement the 50-to-51 world transition and the next world's theme loading. Test with a development save; release saves still unlock sequentially.
39. Connect coin rewards and tool inventory to the campaign save. Verify wins, restarts and repeated completion cannot duplicate an award.
40. Add the Clockwork Atelier visual theme and an original Level 51 key-and-lock puzzle. Match the approved concept and verify a real solution.
41. Add authoring and difficulty checks: clear lanes, dependency order, spare space, solvable without tools, replay validity and time budget. Set par from evidence; claim optimality only when proven.
42. Playtest a small mixed sampler including a beginner level, a strategic board at the 9 × 9 cap and a ring puzzle. Adjust touch, teaching pace and timer before producing the campaign.

## G. Produce original levels in resumable batches
43. World 1, Levels 1–10: teach movement, matching exits and L-shaped clearance.
44. World 1, Levels 11–25: introduce larger layouts and move-order puzzles; add quiet practice levels between tougher ones.
45. World 1, Levels 26–40: introduce selected restrictions and obstacles one at a time, with readable first encounters.
46. World 1, Levels 41–50: combine familiar rules sparingly and build a satisfying world finale.
47. Verify all 50 replays, progression saves, offline access and difficulty curve. Replace repetitive or frustrating layouts.
48. Play the real release path through 49, 50 and 51; verify the next map, locked 52 and saved world transition.
49. World 2, Levels 52–60: develop the key mechanic introduced in 51 and give players room to master it.
50. World 2, Levels 61–70: introduce rotation and alignment with generous room and time.
51. World 2, Levels 71–80: introduce limited dependencies and mix circular and rectangular puzzles.
52. World 2, Levels 81–90: increase planning depth with recovery levels between challenges.
53. World 2, Levels 91–100: build toward a finale with a small set of well-understood rules.
54. Run all release solution replays and review pacing, timer values, visual legibility, mechanic variety, human-tested timer fairness and sequential unlocks. Document the process for a new 50-level world.

## H. Polish, offline testing and delivery
55. Finalize audio, optional haptics, animation transitions, reduced-motion effects and settings. Verify essential cues remain legible without sound.
56. Profile real play on phone and iPad where available: slow drag, busy layouts, rings, heavy frost, hammer strikes and level transitions. Record actual device coverage.
57. Verify all worlds, art, sounds and previously unopened levels after an offline cold launch. Test a version update preserving existing progress and inventory.
58. Package a release candidate, full editable source, tuning guide and recovery checkpoint. Playtest installation, offline play and independent saves on a second device. Record any checks requiring the owner's device.
59. With the owner's approval, publish the verified build to a shareable address. Verify the friend-facing installation flow and provide the link and offline instructions.

## Editing map
- Colors, typography, materials and still artwork: theme settings plus replaceable assets.
- Animation tempo, easing, effects and robot poses: named motion settings and reaction states.
- Timer lengths, tool durations, inventory/rewards: gameplay settings, independent of visual playback.
- Piece layouts, gates, unlock counts and verified solutions: individual level records.
- World order, map scenery, landmarks and progression path: world records.
- Movement, collision and exits: shared rules used by play and solution replay.
- Progress and inventory: versioned saves with migration tests.

## A saved handoff includes
Last known working revision or source archive, exact checkpoint/sub-batch, what changed, checks passed or pending, preview for visible changes, and the next bounded action. A failed test stays attached to the open checkpoint. Full source snapshots at milestones; smaller commits or equivalent recoverable saves between them.

## Checkpoint 28 audit amendments

Use the authoritative benchmarks indexed in `DEVELOPMENT_STATUS.json`. Follow the risk-based verification and recovery procedure in `../audit/WORKFLOW.md`. Apply the visual acceptance details under “Amendments within the existing plan” in `../audit/VISUAL_AUDIT.md` at checkpoints 29–42, 48 and 55–58. Checkpoint numbering, progression, required features and approval gates continue as scheduled.
