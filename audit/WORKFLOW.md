# Checkpoint workflow

Start with `content/DEVELOPMENT_STATUS.json` and the relevant plan entry. Check the latest saved archive hash against its receipt and read its handoff. If the hash matches an already integrity-checked archive, reuse that evidence and restore its source once. Verify the revision and local status. Run a baseline reproduction only when a result is questionable or the next change needs a measured baseline.

For each change, list affected code and consumers in the handoff. Use this test routing as a starting point.

| Changed area | Focused end-of-checkpoint coverage |
|---|---|
| Geometry or drag | Geometry, drag, exits, direction restrictions, replay, affected pointer and restart paths |
| Board graphics, assets or layout | Relevant renderer test, export smoke, focused comparison with the corresponding approved image, smallest affected viewport |
| Saves or progression | Saves, progression transitions and reload, relevant migration and offline compatibility |
| Timer, tools or robot | Session and affected tool or pose tests, cancellation, restart and relevant combinations |
| Content batch | Validate schemas, layouts, bounds and replay certificates for changed records. Recheck all records when rules change |
| Build or offline delivery | Bundled startup, resource completeness, offline service worker and save recovery as affected |

For each delivered playable HTML, execute the compiled controller startup test and run the browser smoke on the actual export with a local supported Chromium. Run `node --test --test-name-pattern='export startup smoke' tests/controller.test.cjs` and `python3 tools/export-smoke.py dist/index.html`. Supply exact historical paths via the JSON array in `WORKSHOP_SMOKE_HTML` when diagnosing a previous export. A failed or unavailable browser check stays explicitly pending. Passing the controller test establishes JavaScript initialization in the test harness. Browser smoke establishes real DOM visibility and image decoding. It does not replace physical touch, iOS preview or installed offline acceptance.

Run full regression at integration and release gates (35, 42, 47–48 where shared integration is affected, 54 and 58), substantial shared changes or a suspected broad regression. Schedule the suite once against a given revision and reuse results between adjacent gates when the relevant code and data are identical. Keep independent human/device tests at the appropriate checkpoints. Preserve certificate verification, save migration, offline cold starts and release-device testing. Store logs as artifacts and report counts and failures in chat without replaying passing individual lines.

Build once per relevant revision. Use the SHA-256 artwork inventory to find changes and retain source assets. Keep raw assets and references out of model context for logic work. On an artwork change check the changed file and the linked benchmark. Use a single evidence capture for review and handoff. Avoid routine standalone preview images, fresh archive rebuilds and duplicated reports for nonvisual changes.

Use `python3 tools/package-checkpoint.py <tag-or-branch> <new-archive.zip> --evidence <directory>` after building and testing the chosen revision. For documentation-only updates the previously verified build can be reused after verifying its exact bytes and confirming that no build inputs affecting output changed. The package includes exported HTML, offline files, a source snapshot and Git bundle. Keep the digest in the external Library receipt or handoff, and verify saved bytes once. Do a clean rebuild/restore for integration milestones, packaging changes that affect reconstructability, or discrepant integrity evidence. Do not extract or recompress the preceding ZIP merely to establish a new baseline. Store concise test evidence, exclusions, revision/archive identity and next objective.

Use Sol 6.2 Work Light for documentation, routine packaging, data/copy adjustments and established content-batch workflows. Use Medium for standard feature integration. Use High when complex interactions or hard-to-reproduce bugs justify it, especially ring transfers, combined mechanic deadlocks or migration failures. Use Astra 6.3 when an identified engineering blocker warrants escalation after a safe handoff. Test runtime, archive size and asset count alone do not justify escalation.

Track wall time, number of full runs, build/archive operations, failures and output sizes for the next several checkpoints. Track actual model usage if available. Do not estimate token savings as a percentage without measurements. Preserve checkpoint numbers and approvals.
