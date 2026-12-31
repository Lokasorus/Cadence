# Cadence study library · continuation brief

## Paste this instruction into the next model

Continue real implementation in https://github.com/Lokasorus/Cadence on branch `feature/study-library`. Read this entire brief, HANDOFF.md, SETUP.md, IMPLEMENTATION_PLAN.md, VALIDATION_REPORT.md and CONTENT_PROGRESS.md. Fetch the current remote branch first. Inspect local changes and avoid overwriting another session. Find the first pending chapter and complete substantial batches across the remaining modules in curriculum order. Do not stop at a sample or a plan. Research, author, compile, run examples, test the reader and build Android. Keep the tracker, sources, tests, README, CHANGELOG and handoff current. Push verified changes to the feature branch. Preserve main, signing keys, user data, existing journal identifiers and unrelated features. Report exact progress and any limitations.

## Where work lives

Clone with `git clone --branch feature/study-library https://github.com/Lokasorus/Cadence.git`. If the branch has since been merged, locate the latest commit containing course/plan.txt before continuing. Use `git status -sb` and `git log -5 --oneline`. This brief travels with the branch. For a ZIP checkout there is no .git history. Obtain a fresh clone before pushing.

- `course/plan.txt` contains the requested topics by subject and module. Semicolons separate topics. `CURRICULUM.md` and `CONTENT_PROGRESS.md` are generated. On PowerShell use `Select-String 'Pending' CONTENT_PROGRESS.md | Select-Object -First 10`. Check the actual article files too. A pending row alone is never an article.
- `course/chapters/*.md` is the editable source. First line is a JSON object, followed by Markdown. Use the exact title in the plan and a permanent unique lowercase slug. Keep filenames unique. Route `p` is book, system, lld or ai. For CS use module name in `g`. For AI use Generative AI or Agentic AI. For system design use the exact module or track. Match case. Generated order comes from the plan. Check `course/inventory.cjs` if adding modules with duplicate titles.
- Metadata includes level, tags, prerequisites, related, sources and date. `requires` is an optional array of prerequisite article IDs. Reference only real IDs. Write prerequisites in prose if an article is pending. Use HTTPS source links in the sources map. Verify them against the actual material. Don't fabricate citations or transcripts.
- `course/build.cjs` compiles chapters, renders Graphviz DOT figures into SVG, uses KaTeX MathML and highlight.js and writes `app/src/main/assets/chapters.js` and `SOURCES.md`. No remote renderer or runtime API is needed. Reject raw HTML and untrusted content. Never edit generated outputs as the primary source.
- `app/src/main/assets/workshop.js` and `workshop.css` implement the reader. Navigation comes from app.js and pulse.js. Java WebView assets are allowlisted in Main.java. Keep scripts local and compatible with CSP. PDF printing goes through Device.printArticle. The hosted web edition is a separate project.
- Keep independent reading with direct navigation, full-text search, module, level and collection filters, progress, resume, bookmarks, notes, outline, revision and interview modes, code copy, focus, printing and responsive themes. Keep forced quizzes, sliders and locked flows retired. Keep the video tracker and 354 archive readings accessible. Historical notes are excluded from the 679-topic rewrite. They may supply relevant second cases after checking assumptions.
- `db.learn["Chapter "+id]` stores completion. `db.workshop[id]` stores seen, pin, note and position. Preserve archived keys, JournalMerge rules, sync, authentication, planner, repositories, problem review, bookshelf and tutor. No mass migration or user data commits.

## Editorial contract

Write for a beginner growing into interview and production readiness. Favor complete explanations over a quota of words. Each chapter needs original reasoning, a real motivating problem, assumptions, terminology, internal mechanics, prerequisites, a worked example with trace or numerical derivation, a readable topic-specific diagram, complete executable code, setup, expected output, walkthrough, complexity, trade-offs, mistakes, alternatives and answered interview questions of increasing depth. Add concise revision notes. Never count a title, link, copied article, placeholder, repetitive boilerplate or a simulation alone as a completed lesson.

Use level-two headings, including exactly `Worked example`, `Implementation`, `Interview questions` and `Revision`. Other level-two headings become reader navigation. Use level-three headings for questions. Put code in language-tagged fenced blocks. Use dot for a diagram, math for formulas and text for output. Keep each example self-contained. The current test expects the final text block to equal the stripped output of each executable block. Extend the harness for new languages, multiple outputs and multi-file projects. Avoid accidentally treating incomplete fragments as runnable code. No credentials, paid API calls or live mutations in tests.

### Track requirements

1. CS core covers operating systems, DBMS, networking, OOP and architecture plus fundamentals. Prefer GeeksforGeeks, InterviewBit, textbooks and official standards. Include scheduling timelines, database schemas and results, networking arithmetic and comparative examples. The original archive's Reading-map.csv is a starting index, not a verification record.
2. Low-level design follows Coder Army's public [playlist](https://www.youtube.com/playlist?list=PLQEaRBV9gAFvzp6XhcNFpk1WdOcyVo9qT) and [repository](https://github.com/adityatandon15/Low-Level-Design-Course), supplemented by Refactoring Guru, official docs and interview sources. Verify individual videos. C++17 is primary. Add Java for major patterns and cases. Cover OOP, SOLID, UML, all planned patterns and machine coding. Show naive and corrected designs, object contracts, diagrams, runnable entry points, tests, error handling, extension, concurrency and follow-up questions.
3. High-level design uses primary engineering blogs, cloud architecture references and System Design Primer. Label product designs hypothetical unless documented. Include requirements, scope, assumed load, peak traffic, storage and bandwidth math, APIs, schema, diagrams before and after scaling, read and write sequences, failure recovery, consistency, security, observability, alternatives and interview reasoning. Preserve the existing MannieTech MIT notice.
4. Generative AI covers mathematics through transformers, training, inference, retrieval, fine-tuning, production and projects. Use Python, NumPy and PyTorch. Check papers and current official docs. Derive small examples, check shapes and probabilities, include evaluation, privacy and cost.
5. Agentic AI covers execution loops, structured tools, state, memory, approvals, frameworks, LangGraph, MCP, multi-agent design and production projects. Verify versions using current official sources. Include least privilege, bounded execution, cancellation, idempotent recovery, tests with local fixtures and actual deployment instructions. Distinguish simulations from live integrations.

## Reproduction

Use a clean environment and run commands in the repo root. Tools for this workspace are installed alongside the checkout, outside Git. Other machines should install equivalent dependencies. Node 26, Python 3.12, JDK 17, Android platform 35, build tools 34.0.0 and g++ worked here. Set PYTHONUTF8=1 on Windows. Provide CHROME_BIN, JAVA_HOME, ANDROID_HOME and add the JDK bin directory to PATH. Install NumPy, CPU PyTorch and Playwright for Python. Use a current Chrome executable.

```sh
npm ci --prefix course --ignore-scripts
node course/build.cjs
python tests/chapters.py
python tests/workshop.py
python tests/labs.py
python tests/interaction.py
python tests/chat.py
node tests/notes.cjs
node tests/intuition.test.cjs
./gradlew :app:assembleDebug
./gradlew -PstudyPreview :app:assembleDebug
git diff --check
```

Use `.\gradlew.bat` on Windows. The second build overwrites the first debug artifact at `app/build/outputs/apk/debug/app-debug.apk`. Confirm package `app.cadence.plus.study` and the signature before sharing a preview. It has independent local storage. Keep test sync accounts separate. Do not publish or sign a production release. Browser tests use a simulated Android bridge. Real Android printing, physical installs and cross-device Nextcloud verification remain separate.

Run only reviewed repository examples. The PostgreSQL example executes in an ephemeral PGlite database via course/check-postgres.cjs. Other SQL examples use a fresh SQLite database per block. If a test fails, fix the implementation or explain the genuine limitation. Run builds after the final content change. Update actual counts, source caveats, next topic and validation evidence before handing off again.
