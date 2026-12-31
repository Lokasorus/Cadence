# Study preview validation

The OOP checkpoint compiled 123 chapters. All 125 examples matched their published output and the browser test opened all 477 readings. The networking checkpoint compiled 109 chapters. All 111 examples matched the published output and the browser test opened all 463 readings across both collections. The following details describe the earlier preview. Of 679 planned topics, 11 have original long-form articles. There are 354 archived readings including 307 historical lesson notes, 31 quick notes, five design cases and eleven interview readings. Older materials keep their previous limitations.

## Initial preview checks

- Node compiled all 11 Markdown files and checked identity, inventory membership, HTTPS reference format, required sections, cross-links, fenced examples, equations and DOT graphs.
- Python executed 13 examples from the source articles and compared output, including both C++17 and Java implementations for Strategy and LRU, SQL with SQLite, NumPy with CPU PyTorch, and Python standard-library programs. Tests use deterministic examples and temporary databases. Production services were not involved.
- Playwright with Chrome and a simulated Device bridge opened all 365 readings. New chapters were checked at 360, 800, 1160 and 1500 px. The reader test covers search, notes, completion, bookmarks, reading position and resume, focus mode, the course tracker, archive data, MathML and decoding all 12 new diagrams. Checked screenshots of the Iris phone and desktop reader and Midnight architecture page.
- HLD archive checks passed for 300 numerical examples, five historical capacity calculations, 40 diagrams, search, completion and code. The legacy Node checks passed for 307 lesson identities, 921 prediction cycles and code intuition.
- Planner, focus, appearance, Study map, layout and simulated chat tests passed. Java JournalMerge tests passed for offline merge cases.
- Gradle 8.9 with JDK 17, Android SDK 35 and build tools 34.0.0 assembled the standard debug and side-by-side preview packages. Android tooling verified the preview package ID and v2 debug signature.

## Remaining verification

Device installation, printing and PDF pagination, release signing, real Nextcloud accounts, physical-device restore and production web deployment remain untested. Example runtimes are development tools. The Android reader shows code and recorded expected outputs. It does not embed interpreters.

Source links are listed in SOURCES.md. The Coder Army Strategy video identity was checked through YouTube metadata. No full transcript audit or independent technical review of every chapter was performed. Historical URLs have not all been rechecked. The chapter inventory records implementation separately from verification.
