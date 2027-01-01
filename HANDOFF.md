# Developer handoff for Cadence Plus

Start with [MODEL_HANDOFF.md](MODEL_HANDOFF.md) for the current study branch and its generated coverage summary. The baseline below describes the older Android release.

## Completed Android study preview

The feature branch has 979 chapters across 68 modules and 354 separate archive readings. All 300 additions are complete, ending with `product-decision`. The exact source revision and preview hashes are in `Cadence-checkpoint.json`. Give the next model `MODEL_HANDOFF.md` and `Cadence-source-handoff.zip`. Use [the validation report](VALIDATION_REPORT.md) to distinguish the browser and local example runs from checks requiring a physical device or external services. The full 1.6 bundle also includes web version 5 and its source. See MODEL_HANDOFF.md for the primary deployment.

## Version 1.5 baseline
Native Java Android host plus bundled HTML, CSS and JS. The release includes the planner, coding review, web notes, bookshelf, 307 lesson notes with interactive examples and Nextcloud journal sync. The browser edition is separately hosted; this repository snapshot covers the Android source and shared lesson assets, not a verified web deployment pipeline.

## Code map
- app/src/main/java/app/cadence/ — native WebView bridge, coding profiles, PDF reader, tutor and storage.
- Cloud.java handles native device pairing. Shared sync.js owns journal merging. Alerts.java handles reminders. JournalMerge.java retains the Java merge utilities.
- app/src/main/assets/ — UI, learning models, simulations, planner, notes and examples.
- course/reading/ and course/notes.py — editable course notes and compiler; other course scripts generate workshop material.
- Coverage.csv and Reading-map.csv — coverage and reference audit.
- tests/ — Node, Python browser and Java offline/network tests.

## Known limits and next work
- Learning models are explanatory simulations rather than general interpreters or live training systems. Verify the examples against source references.
- Hosted sign-in, Android pairing and cross-device sync still need end-to-end device verification. Concurrent edits to the same field use server-wins behavior; backups exclude PDF bytes and credentials.
- 1.5 uses a distinct application ID and signing certificate from 1.4. Avoid uninstalling the older app until migration is validated.
- The current feature branch builds a separate debug preview. See VALIDATION_REPORT.md for the latest verification.
- Cadence is a public repository: do not commit account details, keys, personal code archives, exported journals or signing files.

## Maintenance
Use SETUP.md for builds. Keep commits small, preserve attribution and notices, and update README, CHANGELOG and this file after meaningful changes. Test locally before publishing a release.

## Study library branch

The four learning routes now use the documentation reader in workshop.js and workshop.css. App navigation and Study map both go there. The 1.5 Run, Quiz and Practice routes have been retired. Historical comparison code remains available for the legacy Node tests. New chapters compile from course/chapters, independently of the original archive. Consult SETUP.md before rebuilding. Avoid editing generated assets directly.

The journal stores new completion keys under learn["Chapter "+id]. The workshop map holds pin, note, seen and position by article ID. Archived workshop titles use group.index IDs, HLD completions retain System lab N and quick notes retain their original labels. Preserve these keys when editing content. There is no bulk journal migration.

The original 679 chapters and 354 historical readings remain intact. The [300-chapter extension](SDE_EXPANSION_PROMPT.md) is complete. Both editions now serve 979 chapters. See VALIDATION_REPORT.md for checks.

- Edit the original Markdown in `course/chapters`. Rebuild with `node course/build.cjs` and run `node tests/locate.cjs`. Identical titles in different tracks or modules require distinct permanent IDs.
- Run `python course/setup_runtimes.py` for the isolated SDK environments after installing the main requirements. Run `python tests/chapters.py` to compare outputs, `python tests/curriculum.py --partial` to check the implemented subset and module order during expansion, omit `--partial` for the full release, and the browser suite in SETUP.md to exercise navigation.
- The final 13 Agentic AI projects are self-contained. Production examples demonstrate local data handling, recovery and deployment decisions without publishing anything. Never add a real user database to an exercise.
- The preview uses `-PstudyPreview` and `app.cadence.plus.study`. Keep learner data, production signing, hosted web changes and live sync separate. See NEXT_TASKS.md for follow-up checks.
