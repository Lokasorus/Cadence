# Cadence follow-up

## Release closed

Feature work stopped at 1.12 at the owner’s request. These are residual limitations for future reference. Physical device testing, independently calibrated scoring, a managed grading service, full draft sync and human approval of private questions remain outside this release.


## Phase 2 · after 1.11

- Keep the four-palette reader checks in the release suite. Verify the OS roles chapter in Midnight on a physical WebView.
- The owner tested Gemini locally and the short live OpenRouter request succeeded. Verify the published call and OpenRouter review with fresh keys on a real phone. Check token creation, low latency, interruptions, transcript accuracy, tool calling, long-session recovery, speech overlap, bilingual support and provider errors. Use a disposable statement and no personal material. Do not put a key in chat. Test the Android microphone, authenticated pairing, USB-forwarded VM and phone lock.
- Monitor the separate Interviews site, repeat the signed-in diagnostic with a physical Android device alongside it and monitor the repaired weather fallback. Only update the original site after confirming access. Preserve each site's journal.
- Move from personal desktop VMs to a separately administered service with a queue, authentication, server-only fixture versions and authoritative grading. Extend the Python checkout and split-audit projects with full React, Node, SQL and CI repositories, service previews, calibration and additional item types. Add variant-specific test groups.
- Calibrate weighted ratings with strong, partial, incorrect and alternative-correct answers for every role. The 48 offline examples validate inputs, evidence references and withholding. Review the target ranges independently and run live calibration per model. Verify on-device PDF import, test the new saved-context removal on a real phone and extend spreadsheets, dashboards, data science libraries, diagrams and comparisons. Full cross-device attempt drafts and approved private sync remain pending.
- Continue human review of the private OCR appendix. Check near duplicates, missing screenshots, attribution, labels and formulas. Maintain separate private/public rights decisions. No OCR drafts in public assets or provider calls.

All 979 planned chapters are implemented. Start with [MODEL_HANDOFF.md](MODEL_HANDOFF.md) and check [VALIDATION_REPORT.md](VALIDATION_REPORT.md) for what has actually been tested.

## Completed SDE expansion

There are no remaining chapter assignments in [the approved curriculum](SDE_EXPANSION_PROMPT.md). Keep `python tests/curriculum.py` strict. Check example logs with `tests/study_audit.py` after changes. Keep the previous Drive upload separate. Web version 5 is deployed to the original site.

Additional third-party checks need suitable environments. Exercise Docker and Testcontainers on a disposable engine, use a temporary Kubernetes cluster and validate CI/CD on an isolated runner if authorized. Repeat the spreadsheet work in Google Sheets and check native Power Query, DAX, refresh, filters and access behavior in Power BI and Tableau. The product study uses synthetic inputs only.

## Android checks still requiring a device

1. Install the debug preview as `app.cadence.plus.study` on a test Android 10+ device. Verify it coexists with the standard package. Keep the learner's original installation and data intact.
2. In airplane mode, open a long HLD design, a formula-heavy AI article and Agentic AI → Projects → Agent platform. Repeat the four journeys in `tests/expansion.py` with a test Local caching note, including the final product decision. Check pinch or tap behavior where supported, code scrolling, rotation, large fonts, navigation and TalkBack.
3. Save a test note, pin a chapter, mark another complete, close the app and reopen it. Verify resume position and archive progress. Test printing and inspect the resulting PDF for page breaks, clipping and diagrams.
4. Use isolated journals, a test ChatGPT login and the original site on two devices. Exercise concurrent edits, conflict recovery and an offline reconnect. The pairing test simulates the Android bridge.
5. Check Android reminder permissions, timezone changes and reboot. Check calendar import and actual notification delivery. Verify a Google trigger, scoped key revocation and editor shutdown with test data.

## Maintaining the library

- Keep stable article IDs. Check the specific references in [SOURCES.md](SOURCES.md) when revising lessons. Use original explanations and self-contained examples. Preserve the Coder Army attribution, external notices and archive history.
- Run the build, chapter harness and reader checks in [SETUP.md](SETUP.md). The complete-coverage test deliberately reports a missing topic if the plan is extended before its chapter is written.
- Update the changelog, setup, validation record and model handoff together. Package from a clean commit with `course/handoff.py`. Production signing and hosted web publication are separate actions.
