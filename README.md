# Toy Workshop

Checkpoint 5 loads the layout and approved artwork from editable content records. The board and tools are a static layout fixture. The info dialog is interactive.

## Build and check

Run these commands from the project directory with Python 3 installed.

```sh
python3 tools/build.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/dist/ to see the standalone build. It can also be opened directly as a file. For the browser smoke check, visit http://127.0.0.1:8000/tools/smoke.html and wait for both PASS lines. The test uses a same-origin HTTP server and checks the sample pieces, artwork, viewport fit, info dialog and idle board position at phone and iPad sizes.

## Edit content

Edit `content/levels/003.json` for placements and gates, `content/catalog.json` for shared shapes, colors, worlds, tools and artwork, and see `content/manifest.json` for campaign constraints. IDs are stable. Coordinates and gate starts are zero-based logical cells. Shape rows use X for occupied cells and dots for empty cells. Gate spans run along their wall edge. The build validates records before compiling both the standalone preview and the content script used by the source entry. Rebuild after JSON edits.

The default time comes from tuning settings. An individual level can specify `countdownSeconds`. Current validation verifies static bounds, overlaps and directional gate clearance. Runtime reachability, obstacle dependency validation and verified solutions are future engine milestones. Gate records are validated at this step; the preview keeps the prior gate-free drawing.

## Tune the baseline

Edit a source setting and reload index.html. Run the build again to refresh dist/index.html.

| Change | Source setting | Units or behavior |
|---|---|---|
| Recolor yellow pieces, leather, canvas, thread or pegs | settings/theme.css, e.g. --block-yellow or --stitch-color | CSS color |
| Change board, placard, rim or toolbar size | settings/theme.css, e.g. --timer-width | CSS length or percentage; timer width is relative to layout width |
| Change the modeled light or depth | settings/theme.css, e.g. --light-angle or --rim-shadow | Degrees or CSS shadows; baked PNG highlights belong to the artwork |
| Change the starting time shown on the placard | settings/tuning.js, workshopGameplay.startingTimeSeconds | Non-negative whole seconds; 95 displays as 1:35 |
| Change the info dialog reveal | settings/tuning.js, workshopMotion.dialogRevealMs | Non-negative milliseconds |
| Choose reduced motion | settings/tuning.js, workshopMotion.preference | system follows the OS; reduced skips optional animation; full uses the configured timing |

Freeze, Hammer, Sand Timer and Restart have separate presentation settings reserved in workshopMotion. The proposed freezePauseSeconds and sandBonusSeconds are gameplay defaults for the later tool checkpoints. A gameplay duration is independent of how long its visual plays. This checkpoint still uses a static board.

## Restore history

Extract the checkpoint ZIP. In the extracted directory, run:

```sh
git clone Toy_Workshop.bundle workshop-restored
cd workshop-restored
git switch --detach checkpoint-07
python3 tools/build.py
```

The checkpoint-02 tag contains the baseline source. The checkpoint-03 tag adds the repeatable build and smoke check. To continue development after a restore, switch back to main. Compare the resulting dist/index.html with the standalone file in the archive; their SHA-256 digests should match the receipt in CHECKPOINT.md.

## Local saves (checkpoint 6)
Use `workshopSaves.open(window.localStorage)` from future campaign controllers. `load()` returns `{state,recovered}`; edit a copy and call `commit(state)` to persist with revision checking. Storage failures throw and must be surfaced by the caller. No automatic writes from the static preview. The initial zero inventory/coins are placeholders; campaign rewards and starting allocations are deferred. Progress is a contiguous completed-level count; no skipping is enforced by the future campaign controller. Saves are per browser origin; private mode, clearing site data, and concurrent tabs are not guaranteed. Run `node --test tests/saves.test.cjs`.

## Geometry (checkpoint 7)
`workshopGeometry.create(level, shapes)` validates initial placement and returns a board with `snapshot()`, `at(column,row)`, `inspect(id,dx,dy)` and `move(id,dx,dy)`. Displacements are integer logical cells along one axis. Inspect is nonmutating; move commits only if the entire path is clear. Blocked moves report clearSteps for the next checkpoint's drag controller. Geometry is shared with the static renderer. Gates, directional restrictions, continuous touch motion and obstacle rules are deliberately not implemented yet. Run `python3 tools/build.py && node --test tests/*.cjs`.

Checkpoint 8: drag.js provides axis-locked fractional movement, collision clamping, immediate snap and cancellation. Run python tools/build.py and node --test tests/*.cjs. Optional Chromium touch test: python tools/drag-browser.py.

## Core round controller (checkpoint 10)
`session.js` owns the countdown, move count and round state (ready, playing, won, failed). The first valid grab starts the timer. A committed nonzero translation or full exit counts once; canceled or blocked/no-op gestures do not. The countdown pauses when the document is hidden and the active drag is canceled; it resumes from the retained time. The player can restart at any point using the existing restart artwork. Terminal outcomes are latched. Restart restores the initial pieces, time and moves without consuming inventory or changing campaign progress. The time comes from each level's countdownSeconds or settings/tuning.js. Campaign persistence integration, tool effects and final presentation are later checkpoints.

Run `python3 tools/build.py && node --test tests/*.cjs`. The controller tests use a minimal simulated DOM and the real source scripts; they are not browser or device tests. Existing Chromium drag/exit regression scripts remain available when a working Chromium installation is present.

## Solution verification (checkpoint 11)
Add a version-1 JSON certificate at `content/solutions/<level-id>.json`. Its moves use stable piece IDs, signed logical-cell displacements (one axis), action (`move` or `exit`), and the exact gate ID for exits. The exit displacement must clear the entire piece. Every certificate is replayed using the real geometry engine and drag controller, with the configured axis threshold. Illegal, clamped, incomplete, trailing, wrong-gate and tool actions are rejected; original level definitions remain unchanged.

From the project root run `node tools/replay.cjs` to validate **fresh authoring content** and every level certificate. Missing and orphaned certificates fail the command. Run this alongside `python3 tools/build.py && node --test tests/*.cjs` before accepting a level. The current preview's single Level 3 certificate completes in nine moves without optional tools and is also used by the simulated DOM controller regression test. This is a verified solution length, not a certified minimum. The tool is not an automatic solution search, countdown fairness assessment or human playtest. New gameplay-affecting level, shape, gate and piece fields must be explicitly supported by the verifier and engine before new mechanic levels can pass; unrecognized fields fail closed. The authoring tool is not shipped in the playable HTML.

## Playable round and progress (checkpoint 12)
Winning the existing Level 3 practice preview records the player's best successful move count in the optional version-1 `practiceBestMoves` field of the existing browser save. The info dialog reports saved progress, missing progress or unavailable storage. A win displays SAVED or NOT SAVED. Restart, timeout and reloading the page never award progress or consume inventory. Reload starts a new puzzle and retains the saved best. Legacy version-1 saves lacking this optional field load normally. Older builds did not retain this field on writes, so do not use an older build to update the same live save.

The preview is intentionally not campaign progression: it is Level 3, but Levels 1–2 have not yet been authored. Winning it must not unlock later levels, increment completedThrough, award coins or silently skip levels. Campaign integration remains scheduled for later checkpoints. Browser storage is per origin and device; clearing that storage or using a file/preview context that blocks storage may erase or prevent saves. The standalone file remains offline-ready for gameplay, but installed offline packaging and cold-launch testing are checkpoint 13.

Touch interaction: a valid outward drag released at or just beyond the board's inner edge can commit the full exit when enabled by `workshopGameplay.edgeExitOnRelease`. The full swept path, color and width are still checked by the same geometry engine; invalid or canceled gestures cannot remove pieces. This avoids requiring a long block to be dragged beyond a narrow device's screen. Final masked exit animation is still deferred.

Regression commands: `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. For real portrait browser acceptance, run `python3 tools/playable-browser.py` with installed Playwright Chromium (optional WORKSHOP_CHROMIUM path). The simulated DOM tests passed; Chromium could not launch in the current execution environment, so actual portrait rendering and real touch acceptance are pending.

## Private offline packaging (checkpoint 13)

Build with `python3 tools/build.py`. The original self-contained `dist/index.html` is unchanged. The separate `dist/offline/` directory contains the installable web app, manifest, provisional app icons (derived from the existing Freeze tool artwork), and service worker. It requires no runtime CDN or server API. Serve it from a stable secure origin (HTTPS, or localhost for testing):

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/offline
```

Open http://127.0.0.1:8000/ and, in the info dialog, wait for **Offline package ready.** The status checks the controlling worker's required cached resources, not merely registration. Use the browser's own Install/Add to Home Screen command where supported. Close the app, disconnect network, reopen, solve the practice puzzle, close and reopen, and check the saved practice best. Keep the same origin and browser profile; a different hostname, port, profile or device has separate progress. For a phone, loopback on the development computer is not reachable as the phone's localhost; use a private trusted HTTPS host or device-local server. No hosting or public publishing has been performed. The standalone HTML can be shared and opened offline without an initial web install, but file URL storage behavior varies by browser.

The service worker pre-caches only the exact app resources, uses content-hashed cache versions, waits for older active clients to close before activating updates, and never clears unrelated caches or local saves. If the initial download fails, reconnect and reload. If a previously active package has missing resources, reconnect and unregister its service worker, then reload to reinstall; avoid clearing all site data if progress is important. OS storage eviction, private browsing, origin changes and manual data deletion can prevent persistence. The displayed offline readiness is not a guarantee against future eviction. The provisional app icon is not the final branding.

Verify via `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. With Playwright Chromium installed, run `python3 tools/playable-browser.py` and `python3 tools/playable-browser.py --offline`. The offline test disables network at the browser context, closes the page, cold-launches at the cached root, solves via touch, closes/reopens at the cached index, and verifies saved progress, timeout and restart. These tests model phone/tablet viewports, not actual installed home-screen applications. Node tests exercise actual built HTML scripts with no network and a mocked service-worker cache; they do not establish browser acceptance. OS-installed and physical-device checks remain pending.

## Responsive layout (checkpoint 14)

The page reserves safe-area insets on all four sides. The header uses equal side slots for the central title and 44px info control, without introducing unimplemented navigation or economy UI. The timer retains the approved housing artwork and intrinsic aspect ratio. The board occupies the remaining space instead of sizing the whole screen according to board width. Its SVG viewBox is unchanged; a CSS container fit uses actual rows/columns and equal-width rim on all sides. This avoids rectangular letterboxing caused by padding a square frame. Gate artwork and inventory badges are not yet implemented, but separate layout gutters reserve their space. The toolbar is below the board, with no labels or extra recessed tool status. On particularly short or landscape screens, a natural-flow fallback permits vertical scrolling instead of cropping controls. Modern stable viewport units avoid resizing the board when mobile browser controls appear or disappear; there is no per-frame layout script.

Editable settings are in `settings/theme.css`: `--screen-max-width`, `--safe-gutter`, `--layout-min-height`, `--section-gap`, `--timer-width`, `--timer-height-budget`, `--toolbar-width`, `--toolbar-height-budget`, `--rim-fraction` (0.055 corresponds to the prior 5.5% rim), `--gate-clearance-inline`, `--gate-clearance-block`, and `--badge-clearance`. The obsolete `--screen-height-limit` and `--rim-width` have been replaced with per-section height budgets and a dimensionless rim fraction. Rebuild after editing. Gameplay dimensions and geometry remain independently editable in the validated level content. A 9 × 9 board on a very narrow phone necessarily has smaller cells than a 5 × 5 preview; device usability is not yet certified.

Validation: `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. The layout tests evaluate the actual frame sizing equation for all 81 supported row/column pairs across four available-space budgets and inspect the bundled layout contract. They are not a CSS rendering test. Run `python3 tools/layout-browser.py` with working Chromium to check compact phone, notched portrait, larger phone, tablet and landscape layouts (including synthetic 9 × 9 and extreme rectangular display fixtures, safe-area and gap assertions, tap-size and stable readouts). Synthetic fixtures do not modify campaign levels. Also rerun `python3 tools/playable-browser.py` and `python3 tools/playable-browser.py --offline` for actual drag, timer, save and offline regressions. All three browser attempts remain blocked by missing Chromium in this environment. Physical-device checks remain pending.

## Workshop materials and stitching (checkpoint 15)

`settings/materials.css` contains the independent material layer definitions. `assets/Canvas_Weave.png` is an original neutral grayscale repeating weave tile with alternating over-under rounded yarns, multitone thread and crossing shading, and fine fibers. `assets/Leather_Grain.png` is a separate fine-grain relief tile. Both are generated deterministically from source using `python3 tools/make_materials.py` (standard library only). The build embeds the PNGs in the stylesheet as data URLs, leaving the private offline package self-contained. Neither modifies earlier approved PNG artwork.

Edit `settings/theme.css`: canvas tint and vignette (`--canvas-base`, `--canvas-lit`, `--canvas-shade`, `--canvas-light-origin`), actual yarn size (`--canvas-weave-size`), leather tint (`--leather-lit`, `--leather-mid`, `--leather-shade`), leather grain scale (`--leather-grain-size`), rim lighting and shadow (`--rim-highlight`, `--rim-shadow`, `--rim-inner-dark`, `--rim-inner-light`). The old straight-line yarn color settings are superseded by textured relief and independently editable base colors. The playing surface and block color/geometry are unchanged; the satin pegs and dimensional block rendering are checkpoint 16.

`stitches.js` draws the raised cream thread on a transparent, noninteractive canvas overlay, matching the outer frame's computed rounded perimeter. Set `--stitch-color`, `--stitch-highlight`, `--stitch-shadow`, `--stitch-width`, `--stitch-length`, `--stitch-gap` (CSS pixels), and `--stitch-inset-fraction` (fraction of the rim thickness; replaces the old percentage inset). Each dash has rounded caps; four arc segments, evenly fitted dash spacing, and a half-gap at the path closure avoid the long flat dashed corner lines. The canvas is painted on mount or when size/device pixel ratio changes only; there is no animation loop or input handling. It does not change geometry, movement rules or saves. Gate openings will mask/intersect the stitch line as part of the actual gate art in checkpoint 17; temporary gate indicators still live inside the board.

Run `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. The new automated tests evaluate stitch fit across all board dimensions, exact four-corner path, redraw behavior, generated grayscale tile variation, offline embedding and pointer transparency declarations. A swatch of both material textures was visually inspected (separate from browser rendering). With working Chromium run `python3 tools/materials-browser.py` for actual CSS texture layer checks, painted stitch isolation from the deck, resize stability and pointer transparency; also rerun the layout, playable and offline scripts. Actual browser visual acceptance remains pending because Chromium could not launch. Do not treat the material swatch or mock canvas tests as proof of actual browser rendering.

## Molded plastic and satin pegboard (checkpoint 16)

The separate `plastic.js` presentation module traces the union of the actual engine's occupied cells. It rounds external corners and limits inner-elbow rounding to the contour inset; internal shared cell edges are removed, and holes retain even-odd fill. Each piece has a soft contact shadow, darkened lower sidewall, raised bevel, glossy face and subtle edge light. Four studs per occupied logical cell use a shared SVG definition with shaded sides, upper-left highlight and local contact shadow. All layers belong to the existing single movable group so snap, cancellation, restart and removal cannot separate visual elements from the collision state. The deck uses a separate satin tile and slightly smaller raised pegs with per-peg shadows. The board surface is not woven, and same-color touching pieces retain an individual silhouette and visible seam.

Adjust `settings/plastic.js` for inset, bevel, radius, face lift, contact shadow offset and stud scale (units of a 100-unit logical cell; renderer clamps unsafe values for this visual geometry). Adjust `settings/theme.css` for base paint colors and variant, deck/peg tints, contact shadow opacity, bevel and face light/shade, fine edge width and stud glint. The shared gradient shapes are in the existing deck's SVG definitions in `index.html`. The new paint defaults enhance saturation toward the supplied mockup; these are editable and not final visual approval. No level, gate, physics, save, touch or offline-worker changes. The gate indicators are still temporary until checkpoint 17.

Run `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. Five new tests cover all connected 3x3 masks including concave corners, holes and extreme shapes, paint/material definitions, stud counts, offline embedding, and single group movement/removal. Existing tests use data-piece-face instead of counting every decorative path. A board-only static inspection render can be regenerated using `node tools/plastic-preview.cjs > board.svg` then `inkscape board.svg --export-filename=board.png --export-width=700`. This resolves CSS color tokens explicitly for the rasterizer, and is not a full browser-rendered game screenshot. Browser acceptance scripts: `python3 tools/plastic-browser.py`, `python3 tools/materials-browser.py`, `python3 tools/layout-browser.py`, `python3 tools/playable-browser.py`, and `python3 tools/playable-browser.py --offline`. These remain pending because Chromium did not launch; actual mobile performance and device acceptance remain unverified.

## Simplified exits and physical layering (checkpoint 17)

The separate `gates.js` renderer maps each validated gate's logical start and span into the existing deck viewBox on all four sides. The colored ramp occupies only the leather rim, the outer lip sits flush with the wall, and a narrow seam inside each gate's allocation distinguishes adjacent exits. The SVG now uses separate ramp, piece, and lip layers; each piece has a stationary clipping wrapper and its existing movable rendering group. The board clip stays in deck coordinates and an engine-approved drag may reveal only its specific gate corridor. A shared outer-frame clip keeps visual layers inside the rim's rounded silhouette. The original engine decides all clearance, color, collision, and removal; no modifications to geometry.js or drag.js. Gate width is exactly the validated cell span for clearance; a small inset seam is aesthetic only. The wall depth follows `--rim-fraction` (default .055) and the outer frame clip follows the existing percentage `--rim-radius`.

On full valid release, the engine commits removal and records the move immediately. The presentation-only departure continues from the actual drag offset under the outer lip to beyond the rim, clipped to the gate. `workshopMotion.gateExitMs` defaults to 250ms and respects reduced motion. A new touch, restart, or app background finishes any prior departure immediately to avoid stale visual blockers. No restart/animation can reinsert a removed block or award a second completion. All gates of the same color become semi-transparent charcoal with upright checkmarks only after all matching-color blocks are removed and the last visual departure finishes; restart restores active colors. Edit `--gate-arrow-color`, `--gate-check-color`, `--gate-complete-color`, `--gate-complete-opacity`, and the gate SVG gradients independently. `stitches.js` masks only the thread layer over the gate spans, adding half-stitch clearance so adjacent thread ends do not get chopped at the lip. Board dimensions, gameplay, plastic, existing canvas/leather artwork, and save/worker source stay intact.

Regression: `python3 tools/build.py && node --test tests/*.cjs && node tools/replay.cjs`. Nine new tests cover four-side exact spans across all permitted dimensions, adjacent distinct layer/corridor geometry, shared-color completion, stitch interruption masks, interpolation/idempotence, actual controller valid/invalid/canceled gate drags, restart and reduced motion, and embedded layer contract. Stage 17 also updates the layout browser fixture to hide real sample gate/piece coordinates while testing synthetic sizes. `node tools/gate-preview.cjs > gates.svg` and `inkscape gates.svg --export-filename=gates.png --export-width=700` produce a static display-only fixture showing all sides, adjacent gates, a partly exiting piece and completed gates. It is not an authored campaign level, and not a full browser screenshot; leather texture is simplified in this static inspection export. The live browser uses actual CSS materials and its canvas thread painter.

Browser acceptance: run `python3 tools/gates-browser.py`, `python3 tools/exit-browser.py`, `python3 tools/plastic-browser.py`, `python3 tools/materials-browser.py`, `python3 tools/layout-browser.py`, `python3 tools/playable-browser.py`, and `python3 tools/playable-browser.py --offline`. Chromium is still missing, so actual rendering, timing/performance, touch, offline browser cold launch and physical-device checks are pending.

### Checkpoint 18 — Metallic countdown presentation

The approved placard PNG remains byte-for-byte unchanged. Its sixteen inactive molded lenses remain visible until illuminated by calibrated SVG overlays. The red reserve is visible during the last ten seconds and extinguishes at zero. Amber lamps diminish from the perimeter end; ordinary levels use a 4.5-second cadence, with partially lit lamps fading and longer levels using an adaptive cadence to cover the full ring. Display digits use original rounded fixed-advance vector glyphs with cream-gold faces, depth and shadows. Minute slots are reserved from the starting countdown, and the overlay shares the housing's intrinsic aspect ratio. Rendering reads the existing session snapshot only; no second clock, layout measurement or gameplay changes are introduced.

Edit `settings/timer.js` for glyph size, spacing, placement, lens centerlines (absolute M/L/Q/H/V commands), stroke widths and timing thresholds; `settings/theme.css` for face colors, depth, lamp colors, glow, reflection and overall responsive width. Edit the level countdown separately in content. The inactive lens artwork is part of the approved PNG, so changing the geometry of inactive lenses requires revising that asset and recalibrating the overlays. Rebuild with `python3 tools/build.py`. Run `node --test tests/*.cjs`, `node tools/replay.cjs`, and `python3 tools/timer-browser.py` with Chromium installed. `node tools/timer-preview.cjs > timer-preview.svg` creates a static artwork alignment fixture using the actual renderer; it is not a browser screenshot.

### Checkpoint 19 — Dimensional robot rig

The dimensional wind-up robot uses a new transparent sprite atlas based on the approved mockup. The unmodified approved reference and source atlas are retained in `artwork-source/`. The runtime PNGs in `assets/` are isolated crops: shell/torso/arms/key, each eye, each raised eyebrow, top and side hand grips and two spare individual fingers. The fingers on each grip are painted together; this is a sprite rig rather than a fully articulated 3D skeleton. Spare finger sprites are hidden in the neutral pose and available for later expressive poses. The artwork is newly derived from the reference and is subject to user visual approval.

`settings/robot.js` owns scene dimensions, intrinsic housing coordinates, sprite rectangles, layer, pivot and neutral pose. `robot.js` owns the sprite rig: `robotView.setPose({body:{x:0,y:30,angle:3,scale:.95},eyeLeft:{scaleY:.4},browRight:{y:-12,angle:10},topGrip:{angle:4},fingerLeft:{opacity:1}})` demonstrates the independent controls. A pose specifies offsets from neutral rather than accumulating previous transforms. Body transform and opacity are identical in the rear and front groups; eyes and brows inherit body movement, as do both hand grips and spare fingers. `robotView.reset()` restores neutral. No autonomous clock, blinking, worry/reaction state machine or gesture listeners were added; that is checkpoint 27. Restart explicitly restores neutral.

The timer scene reserves a stable responsive envelope above and to each side of the original housing. The character body paints behind the approved PNG and two foreground grips paint above the housing, without intercepting touches. The housing, digits and perimeter light segments continue to share their original intrinsic geometry and relative alignment. A narrow or short viewport can constrain the scene within safe width; extra vertical space for the robot may reduce board size. This needs real-device acceptance. All art is bundled using the existing offline content-artwork registry, not fetched externally.

Rebuild `python3 tools/build.py`; run `node --test tests/*.cjs` and `node tools/replay.cjs`. Run `python3 tools/robot-browser.py` on a Chromium-equipped machine, plus layout, timer, playable and offline browser checks. Static renderer-derived fixture: `node tools/robot-preview.cjs > robot.svg` (or append `expression` for a hand/eyes/brows pose example). Both use the same mounted sprite renderer and timer renderer as the game; the flat background is only a preview fixture.
