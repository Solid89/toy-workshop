# Checkpoint 28 visual and efficiency audit

## Evidence

Three byte-preserved benchmarks in `artwork-source/approved/` govern visual acceptance. Main gameplay is Level 3, advanced gameplay is frozen Level 51, and the map spans Levels 48–52. SHA-256 and source Library identities live in the development status manifest. Existing runtime PNGs were not reprocessed.

Checkpoint 28 recorded 166 passing tests and four verified tool-free solve routes. For this audit the exact published CP27 and CP28 standalone exports and CP28 offline HTML each started in the Node controller harness, with populated pieces, digits, lenses, both robot layers, four embedded tool images and working restart. They have no required external artwork or script download. Local Chromium launch and installer were unavailable. Cloud auto-review denied access to the local server because the private project could be disclosed. No browser pixels or iOS Quick Look behavior were verified. The frozen and unfrozen screenshot comparisons below use fresh renderer-derived composites from CP28. These reveal component and composition differences with lower confidence for live CSS, timing and device appearance. No JavaScript failure reproduced in the tested harness. The iOS file preview suppressing script or handling the document differently remains a plausible hypothesis. A browser-specific initialization error remains possible. Diagnose on a supported local browser and the iPad in a real browser context before selecting a packaging fix.

## Main gameplay

| Component | Classification | Gap and acceptance check |
|---|---|---|
| Petrol-teal woven fabric | Implemented but requires visual refinement | Visible weave and hue. Reference has deeper local falloff, directional lighting and richer cloth relief. |
| Recessed board, leather rim and cream stitches | Implemented but requires visual refinement | Short rounded stitches and gate breaks are present. Reference has visibly deeper inner trough, thicker leather roll and stronger stitch relief. |
| Teal pegboard | Implemented but requires visual refinement | Studs read as dimensional. Reference has more legible square tiles and clearer falloff into the recess. |
| Continuous glossy blocks, L-shapes, rounded bevels, raised studs | Implemented but requires visual refinement | Shape continuity and dimensional studs are evident. Contact shadows, rounded corners and specular placement need a focused close-up at intended phone scale. |
| Color-coded gates | Implemented but requires visual refinement | Current compact flush bars are distinct. Reference shows larger molded lips, troughs, stronger shadows and raised arrows. Add visible depth around the same collision aperture. |
| Physical exit masking | Unable to verify | Actual mask and logical passage are supported by recorded tests. Mid-exit browser capture is pending. |
| Metal countdown | Implemented but requires visual refinement | Housing, digits and lenses are visible. Reference has brighter bevel highlights and a stronger fit between the placard and robot. |
| Expressive wind-up robot | Implemented but requires visual refinement | Existing layered approved sprite and reactions are in use. Review its relative scale, placement and light direction in the full screen. Preserve the approved sprite identity. |
| Four power-up icon designs | Implemented and visually matches the approved reference | Motifs and order match in the render. Button depth and shadow still need refinement. |
| Tool buttons and gold inventory badges | Implemented but requires visual refinement | Gold stock badges are wired. Fresh practice inventory is zero, while reference numbers depict a populated game state. Capture both states when testing. |
| Typography, spacing, composition and unified lighting | Implemented but requires visual refinement | Gameplay has a centered header, timer, board and toolbar. Current render has larger gaps, a smaller perceived timer and flatter shadows. Back, settings, coins and visible par need campaign integration. |

## Advanced gameplay

| Component | Classification | Gap and acceptance check |
|---|---|---|
| 9×9 cap and strategic arrangement | Implemented but requires visual refinement | 9×9 practice exists with a verified 44-move route and only two immediately exitable pieces. Clockwork Level 51 composition and human difficulty remain pending. |
| Shapes and colors | Implemented but requires visual refinement | T, L, bar, single and square geometry exists. Advanced reference adds blue, green and purple, which need a legible shared material palette. |
| Keys, locks and exit-count frozen blocks | Planned for a later checkpoint | 30 and 31 cover linkage and state feedback. Add readable dimensional gold hardware and Ice at playable cell size. |
| Frost, ice, icicles | Implemented but requires visual refinement | Frame frost and timer icicles exist. Present frost reads as an even border with a detached-looking top strip. Reference uses heavier irregular branching frost, adhered ice on the rim and jagged hanging icicles. |
| Freeze control and clock | Implemented but requires visual refinement | Cyan activation and timer lenses are visible. Reference has richer blue spill and a clear snowflake on the dial. Keep digits and gates readable. |
| Robot reaction and state clarity | Implemented but requires visual refinement | Cold pose and status exist. Test readability with locked/frozen/directional cues layered together at full board density. |

## World map

| Component | Classification | Gap and acceptance check |
|---|---|---|
| Numbered circular markers and completed, current and locked states | Planned for a later checkpoint | CP36 covers state and markers. Specify beveled brass housings, readable numbers and distinct states that work without color. |
| Distinct world environments and transition | Planned for a later checkpoint | CP38 and 40 cover the transition and theme. Add a physical bridge or portal with a continuous railway across the boundary. |
| Winding metallic railway, dimensional workshop props, companion staging, metallic title/interface and raised Play Level button | Missing from the development plan | Map structure is scheduled, but these reference-specific treatments were not explicit. Add them to existing checkpoints below. No map screen or production map scenery was evidenced in CP28. |

## Amendments within the existing plan

- **29–35** use a shared cue layer with clear stacking, contrast and states for arrows, keys, locks and frozen pieces. Verify small-scale readability when each cue enters play. Keep authoritative guides separate from runtime art.
- **36–38** use a data-driven map scene, curved twin rails and sleepers, gold dimensional markers, active highlight, visible lock/check symbols, reusable workshop props, robot companion staging, title plating and raised Play button. Keep markers and button live. At the world boundary match the reference's bridge, material transition and changes in lighting. Confirm the view and travel animation at 48.
- **39–42** expose coins and inventory from the existing save, add functional back/settings and evidence-based par, then compare actual main and frozen advanced screens against the two approved targets. Tune spacing, rim and gate relief, palette, frosted seams, snowflake treatment and composition. Check early and dense boards on phone and iPad before level production.
- **55–58** verify material and light consistency, live exit masking, dense mechanics, browser startup, touch, offline installation, update and saved progress. Fix findings before release. Resume image comparison only for changed visual systems.

The SVG/PNG/CSS architecture is suitable for the responsive board and readable interactive state. Reference-level metal, cloth relief and integrated frost will require calibrated layers and contact shadows. The map needs a layered scene with baked local scenery and reusable brass materials plus interactive, data-driven track, markers and layout. A static full-screen mockup would undermine responsiveness and state changes. No engine rewrite or artwork regeneration is needed for this audit.

## Efficiency findings

Historical 27 and 28 records each document a full baseline run followed by post-change tests and a clean rebuild/retest. Archive retrieval and integrity evidence already establish the baseline identity. Reuse a matching baseline receipt and run targeted post-change checks. Preserve clean restores at scheduled gates and when the packager, delivery paths or dependencies change. Consolidate replay validation, asset fingerprints, startup testing and publication evidence into scripts. Reuse same-revision evidence across 47/48 and 54/58 where applicable while retaining their distinct device, transition, timing and release assertions. Avoid re-exporting reference imagery and screenshots for logic-only changes. The amount saved has not been measured.

Recovery retains source, complete playable exports, evidence, design references and independently recoverable Git history. The workflow and focused smoke/package tools are included. No checkpoint renumbering, gameplay or runtime-art change was made during this audit.
