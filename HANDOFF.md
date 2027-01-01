# Developer handoff for Cadence Plus

Start with [MODEL_HANDOFF.md](MODEL_HANDOFF.md) for the current study branch and its automatically updated work queue. The baseline below describes the older Android release.

## Version 1.5 baseline
Native Java Android host plus bundled HTML, CSS and JS. The release includes the planner, coding review, web notes, bookshelf, 307 lesson notes with interactive examples and Nextcloud journal sync. The browser edition is separately hosted; this repository snapshot covers the Android source and shared lesson assets, not a verified web deployment pipeline.

## Code map
- app/src/main/java/app/cadence/ — native WebView bridge, coding profiles, PDF reader, tutor and storage.
- Cloud.java and JournalMerge.java — Nextcloud login, conditional sync and merge logic.
- app/src/main/assets/ — UI, learning models, simulations, planner, notes and examples.
- course/reading/ and course/notes.py — editable course notes and compiler; other course scripts generate workshop material.
- Coverage.csv and Reading-map.csv — coverage and reference audit.
- tests/ — Node, Python browser and Java offline/network tests.

## Known limits and next work
- Learning models are explanatory simulations rather than general interpreters or live training systems. Verify the examples against source references.
- Real Nextcloud login, conditional WebDAV writes and cross-device sync still need end-to-end device verification. Concurrent edits to the same field use server-wins behavior; backups exclude PDF bytes and credentials.
- 1.5 uses a distinct application ID and signing certificate from 1.4. Avoid uninstalling the older app until migration is validated.
- No new APK was built during the repository synchronization. Node reading and intuition tests passed on the source snapshot.
- Cadence is a public repository: do not commit account details, keys, personal code archives, exported journals or signing files.

## Maintenance
Use SETUP.md for builds. Keep commits small, preserve attribution and notices, and update README, CHANGELOG and this file after meaningful changes. Test locally before publishing a release.

## Study library branch

The four learning routes now use the documentation reader in workshop.js and workshop.css. App navigation and Study map both go there. The 1.5 Run, Quiz and Practice routes have been retired. Historical comparison code remains available for the legacy Node tests. New chapters compile from course/chapters, independently of the original archive. Consult SETUP.md before rebuilding. Avoid editing generated assets directly.

The journal stores new completion keys under learn["Chapter "+id]. The workshop map holds pin, note, seen and position by article ID. Archived workshop titles use group.index IDs, HLD completions retain System lab N and quick notes retain their original labels. Preserve these keys when editing content. There is no bulk journal migration.

The 131 CS core articles include 35 OS, 31 DBMS, 35 networking, 14 OOP and 16 architecture and general fundamentals topics. LLD includes all 18 Object model, 15 Principles, eight UML, 23 Design patterns and 30 Machine coding chapters. The LRU cache keeps its original progress key. HLD includes all 18 Fundamentals, 16 Communication, 27 Databases, 13 Caching and 13 Messaging chapters. The example runner needs SQLite JSON functions. All 20 Distributed systems articles are present. Keep hld-db-replication separate from hld-replication and preserve the idempotency progress key. Install the development dependencies in course/requirements-communication.txt, course/requirements-caching.txt, course/requirements-messaging.txt and course/requirements-production.txt before running the full example test. Production has all 23 chapters including offline validation of the examples. All 161 HLD topics are complete. The 31 Case studies include the original URL shortener and 30 new interview designs. Keep these hypothetical designs distinct from the cited product material. The 12 Mathematics articles in Generative AI preserve the original cosine ID. All 12 ML topics use synthetic data and local Python examples. The 21 NLP topics include the existing causal self-attention article and 20 Python examples in files 2101 through 2121 with a gap at 2113. The 17 LLM chapters include working local examples of next-token data preparation, preference training, decoding and verification. Prompting includes 11 local examples. The schema exercise requires jsonschema. Install course/requirements-ai.txt as listed in SETUP.md. Vector search includes all 17 topics. Use npm ci in course for PGlite and pgvector. The vector clients and numerical dependencies are in course/requirements-ai.txt. All 21 RAG topics are available with offline data. Keep RAG Architecture distinct from LLMs Architecture. All 13 Optimization examples run on CPU. The Ollama exercise defaults to an offline fixture. The Generative AI Production module includes a loopback HTTP exercise, a FastAPI test client and a local Docker context generator. The Docker option is separate from the default test. All ten Generative AI projects are available in files 2801 through 2810. Keep the PDF Q&A title and its escaped image alternative text. Foundations examples cover perception, planning, decisions and bounded execution in Python. Tools uses the AI dependencies and Python 3.12 for schema checks, asyncio deadlines and a restricted SQLite report. Patterns uses local decision policies and recorded-style outputs so the checks can be repeated offline. Memory includes a local SQLite recovery exercise, scoped retrieval and context budgeting. Framework checks use isolated environments. Read SETUP.md and run python course/setup_runtimes.py before tests/chapters.py. LangGraph runs against version 1.3.6 with a SQLite saver in the persistence exercise. Use the dedicated MCP environment for protocol and transport tests. A2A task interpretation uses local JSON fixtures. Run node tests/locate.cjs when extending the curriculum, especially for repeated titles. For the current queue see MODEL_HANDOFF.md. Read VALIDATION_REPORT.md for evidence and limitations. See CONTENT_PROGRESS.md for implementation status and NEXT_TASKS.md for remaining work. The preview build uses a distinct package when -PstudyPreview is set. Hosted web, production signing and device sync remain separate.
