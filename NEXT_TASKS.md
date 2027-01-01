# Study library follow-up

All 679 original chapters are implemented. Start with [MODEL_HANDOFF.md](MODEL_HANDOFF.md) and check [VALIDATION_REPORT.md](VALIDATION_REPORT.md) for what has actually been tested.

## Proposed curriculum extension

The [SDE expansion prompt](SDE_EXPANSION_PROMPT.md) proposes 120 MERN, 80 DevOps and testing, 80 data analysis and 20 product management chapters. All 300 are planned only. The original curriculum and generated counts remain unchanged. When the user requests implementation, start with the first MERN module and follow the prompt's per-batch verification and handoff instructions.

The user paused the separate Cadence Labs web update before any site edits or deployment. Keep it paused until explicitly resumed.

## Android checks still requiring a device

1. Install the debug preview as `app.cadence.plus.study` on a test Android 10+ device. Verify it coexists with the standard package. Keep the learner's original installation and data intact.
2. In airplane mode, open a long HLD design, a formula-heavy AI article and Agentic AI → Projects → Agent platform. Check pinch or tap behavior where supported, code scrolling, rotation, large fonts, navigation and TalkBack.
3. Save a test note, pin a chapter, mark another complete, close the app and reopen it. Verify resume position and archive progress. Test printing and inspect the resulting PDF for page breaks, clipping and diagrams.
4. For a separately authorized sync test, use isolated journals and a test Nextcloud account on two devices. Exercise concurrent edits, conflict recovery and an offline reconnect. Local merge tests cover only part of this flow.

## Maintaining the library

- Keep stable article IDs. Check the specific references in [SOURCES.md](SOURCES.md) when revising lessons. Use original explanations and self-contained examples. Preserve the Coder Army attribution, external notices and archive history.
- Run the build, chapter harness and reader checks in [SETUP.md](SETUP.md). The complete-coverage test deliberately reports a missing topic if the plan is extended before its chapter is written.
- Update the changelog, setup, validation record and model handoff together. Package from a clean commit with `course/handoff.py`. Production signing and hosted web publication are separate actions.
