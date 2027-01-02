# Cadence release validation

## 1.12 · final Android and web release

The Android release build completed and passed signature verification. Its application ID and signing certificate match the Interviews 1.11 installation. The manifest has no debuggable flag. All bundled top-level assets matched the working source. The Sites version 7 worker was packaged from the same web tree. No database changes were needed.

The browser suites passed with the web assets and simulated Android bridge. Coverage includes saved diagrams, capacity calculations, invalid transitions, a guided follow-up, restoring an attempt, assessment selection and shortage reporting, select-all partial marks, numeric tolerance, code fragments, output prediction, section locks and comparable retakes. Voice transport was simulated. The new text actions were checked offline. No physical handset or live evaluator calibration was tested in 1.12. Prior live checks belong to the versions below.

Run these checks from the repository root with Node 26, Python 3.12, Playwright and CHROME_BIN configured.

```text
node tests/studio-labs.cjs
node tests/assessment.cjs
node tests/round-review.cjs
python tests/serve_practice.py web
python tests/serve_practice.py
python tests/live_voice.py web
python tests/live_voice.py
python tests/paired.py web
```

Run `node scripts/pack.mjs`, `node scripts/validate-artifact.mjs`, `node scripts/test.mjs`, `node scripts/check-sync.mjs` and `node scripts/test-weather.mjs` from web/ before checking pairing.


## 1.11 · Interviews site version 6

- The OS roles and types chapter passed all 24 combinations of browser and Android assets, theme and width. Checked 320, 517 and 1366 px. The marked heading measured 14.53 to 1 in Midnight and all sampled text measured at least 5.2 to 1. The document fit the viewport. A generated two-page PDF opened on the web, rendered both pages and resumed on page two after close and reimport. A fresh live guest with direct weather requests blocked displayed the labelled Dhanbad forecast.

- Hosted weather changed from HTTP 503 to 200 in Dhanbad, Mumbai and London. MET Norway supplied the hourly forecast. A blank city returned 400. The local worker test also covers invalid values, stale forecasts and rate limits. The UI suite verifies the complete Morning Brief, backup attribution, warning on refresh failure, no cross-city leakage and zero readings.
- OpenRouter listed the three supported free models. An unauthenticated request returned 401. A local masked input test using the owner's key received HTTP 200 and nonempty content for a greeting from `openrouter/free`. The key was transient. Seven browser requests to a simulated provider covered the three models and invalid key, quota, provider error inside HTTP 200 and empty content. Key removal and reload cleared the session. No live interview scoring or paid service was tested.
- The owner reported a successful live signed-in check with journal equality, pairing, two-way assessment sync and confirmed cleanup. This uses a browser device client. Separately, the local test used packaged web code, an in-memory database and a simulated Android bridge. DSA changes, chapter changes, offline expiry, exactly one submission and removal passed. Anonymous live journal and practice reads returned 401. No physical handset was attached.
- All three Android debug builds and signature checks passed. Both practice suites and both live voice fixtures passed. The latter verified that removing the selected source prevented another topic review from receiving its stored context. Private company records were excluded. Forty-eight synthetic responses passed offline ingestion and citation checks. Model accuracy remains unmeasured.

### Reproduce

In the web checkout run `node scripts/pack.mjs`, `node scripts/validate-artifact.mjs`, `node scripts/test.mjs`, `node scripts/check-sync.mjs` and `node scripts/test-weather.mjs`. From Cadence, with Playwright and CHROME_BIN configured, run the following commands. For the original checkout substitute `../Cadence-interview-web` for `../Cadence-web`.

```text
node tests/round-review.cjs
node tests/calibrate.cjs
python tests/reader_theme.py ../Cadence-web
python tests/provider.py ../Cadence-web
python tests/brief_weather.py ../Cadence-web
python tests/paired.py ../Cadence-web
python tests/serve_practice.py ../Cadence-web
python tests/serve_practice.py
python tests/live_voice.py ../Cadence-web
python tests/live_voice.py
```

For a separate optional model check, use a temporary OPENROUTER_API_KEY environment variable and `node tests/calibrate.cjs --live --role="Data Analyst"`. This sends four synthetic cases. `--all` sends 48. Requests consume quota. Pin one supported free model with `--model=google/gemma-4-31b-it:free` for repeatability and record the returned model. Expected score bands are provisional. Inspect each miss and unobserved dimension before changing the evaluator.

## 1.10 · hosted interview release

- Three Gradle builds passed and Android Build Tools verified the debug signatures. Version code 11. The Interviews variant uses its own ID and site. Physical Android installation and microphone permissions remain untested.
- Both asset trees passed the browser practice suites, six new case scores, saved metrics after refresh, CSV download and checkout project search. Voice fixtures passed on both trees. The owner separately reported that a local Gemini interview worked. No real OpenRouter request was made for verification.
- Twelve scoring contract plans passed. The checkout exercise failed on the supplied starter and the browser reference passed six independent groups plus the regression test. VM results were 15% for a broken implementation with a deleted test, 90% for correct code with a weak test and 100% with a detecting test. These are practice checks on an owner-controlled VM.
- Web packaging, asset round-trip, per-user SQLite isolation, conflict handling, revocation, simulated Android pairing, offline expiry and summary deletion passed. Public version 1 deployed at [https://cadence-interviews.onwardflea256.chatgpt.site](https://cadence-interviews.onwardflea256.chatgpt.site/#practice). The hosted interview scripts, app logic, styling and chapter assets matched local SHA-256 values. Sign-in redirected, journal and practice endpoints rejected unauthenticated reads, and contests returned HTTP 200. Real signed-in synchronization and a live hosted AI session are still unverified. Weather lookup from the device worked for Dhanbad, but the server fallback returned HTTP 503.
- The offline company audit accounted for every indexed source. Local Chrome checks verified the similarity filter and comparison view without changing review decisions. Source labels, transcription and rights still need human review. No private sources were bundled.

## 1.9 · adaptive interview and assessment preview

The standard and study debug builds passed with JDK 17 and SDK 35. Android Build Tools confirmed the v2 signature, package `app.cadence.plus.study`, version 10 and name `1.9-study`.

- `node tests/round-review.cjs` checked all 11 role selections and Library drill. Tests cover arithmetic for 0 through 4, missing evidence, quoted source IDs, invented quotes, duplicate dimensions, mismatched responses, hidden drafts, coverage, caps and private import exclusion. The fixtures exercise scoring logic. Real evaluator accuracy and consistency remain unmeasured.
- `tests/live_voice.py` passed twice, once for each asset tree, in Chrome with synthetic audio, a simulated token and socket, and mocked OpenRouter responses. Verified a generated text PDF, selected lines, blind mode, audio preflight, microphone consent, capture and playback, interruption, stale audio suppression, transcript correction, turn and topic guards, pause, rejoin, push-to-talk frame ordering, reconnection handle, Q&A exclusion, score review, transcript removal, retry dates, permission refusal and text fallback. Widths tested were 320, 390, 768 and 1366 pixels.
- Both `tests/serve_practice.py` runs passed. The two suites exercised 12 unscored samples, OA starts, section results, flag navigation, timing expiry, code repairs, interpreter checks, SQL, worksheet, interview tracks, loops, simulated prompts and private import review with dummy material.
- The web builder, artifact validator, journal and deadline checks, SQLite fixtures and `tests/paired.py` passed. The local desktop companion served both PDF modules as JavaScript. Its browser test exercised language drafts, a five-group VM run, section locks and the AI pipeline. No hosted deployment or migration was performed.
- Real Gemini and OpenRouter calls, model quality, end-to-end provider latency and reconnection behavior, physical Android microphone and file picker, and hosted accounts still need verification. A browser exercising Android assets uses a simulated bridge. Never use interview credentials or real candidate data in fixtures.


## 1.8 · conversational interview and execution

Both Gradle variants passed with JDK 17 and SDK 35. Android Build Tools verified the v2 signature for `app.cadence.plus.study`, version 9, 1.8-study.

- Chrome on both asset trees passed `tests/live_voice.py` using a synthetic microphone, intercepted token request and simulated provider socket. Checked consent, chosen context only, language and pacing, 16-kHz packets, scheduled audio, barge-in event, mute, topic changes, duplicate call suppression, typed input, rejoin, transcript, denial fallback and evidence review. Widths 320, 390, 768 and 1366. Live provider audio, native Android permission prompts and actual voice quality remain untested.
- Both `tests/serve_practice.py` runs passed including the previous interview and assessment flows, dragging a diagram node and calculating a four-point experiment difference. Browser and simulated Android pairing, summary deletion, loss of connectivity at timeout, immutable receipt and journal compatibility passed. Web build, artifact checks, worker and SQLite tests passed.
- `runner/check.py` executed Python 3.12, C++17 and Java 17 references in real networkless virtual machines. Each reference passed five groups. A constant-zero Python pipeline failed three groups and the corrected implementation passed all five. The desktop integration test used the actual project starter, reproduced the failing regression, confirmed removing the visible test still failed an independent check (4/5) and verified the repair (5/5). Language draft restoration, section lock across reload and time jumps passed.
- Reviewed the local desktop layout. No paid inference, live user microphone, real device, hosted release or private source upload was used. Review all remaining limits in [the next tasks](NEXT_TASKS.md).

## 1.7 study preview · local and simulated checks

Both Android Gradle builds succeeded under JDK 17 and SDK 35. The preview identifies as `app.cadence.plus.study`, version 8, 1.7-study. Android Build Tools 34.0.0 verified the v2 APK signature. A physical phone, live voice recognition, paid model calls and production sign-in on this version have not been verified.

- Ran `tests/serve_practice.py` against both asset trees with Chrome and a simulated Android bridge. Checked widths 320, 390, 768 and 1366, all 11 tracks, 2,937 library prompts, ten test choices, reordered Data Analyst loop, resume after reload, independent reports, text diagram, simulated expiry, company import and reimport, saved notes, bookmark and attempt filters, simulated AI follow-up and cited evaluation.
- Nested loops triggered a 100,000-input probe. A hash map prompted a duplicate and memory probe. The repeated-event implementation passed 5/5. The wrong SQL join failed 0/4 and a grain-preserving fix passed 4/4. Tested second SQL task, sliding window, graph, PM numerical answer and AI split leakage. Order starter failed checks, fix passed 4/4, autocomplete fix passed 3/3.
- Web pack, validation, worker and SQLite checks passed. `tests/paired.py` used the local worker with synthetic accounts. Verified paired DSA and chapter writes, optional summary visibility and deletion, identity isolation, immutable receipt, plus an offline last-minute timeout with a preserved draft and one summary on reconnect. Server and device clock differences still need physical-device testing.
- Earlier in this preview cycle, rhythm, expansion, curriculum, interaction, chat and connector tests passed. Private review smoke checks used a disposable profile for filtering, editing, approval and export on phone and desktop layouts. No approvals were applied to the original collection.
- See [setup](SETUP.md) for repeatable commands and [coverage](docs/PRACTICE.md) for limitations. No preview deployment, external OCR service or live inference charge was needed.

## Web version 5 · OAuth entry points

Web source `ee175c7be2e40cf468d53818291d1938b59e18c5` adds direct sign-in to Today, moves Accounts beside Today and separates coding profile imports from OAuth. The public site redirected to auth.openai.com. Local browser checks exercised the one-time Accounts return and expired-session prompt using synthetic responses. Guest controls passed at 320, 390, 768 and 1366 pixels. Browser to simulated Android pairing and worker tests passed again. No personal account was used. Completing hosted login and transfer on a physical device remains unverified. Android 1.6-study is unchanged.

## Cadence 1.6 · web version 4 and Android preview

The [primary site](https://cadence-study-labs.ceruleanray128.chatgpt.site) deployed web commit `10684fd301baeed27314f0c0a4c99c155b32ca77`. Live responses for chapters.js, sync.js and Cadence-Session.vsix matched the build byte for byte. Both Gradle debug builds passed. The preview has package `app.cadence.plus.study`, code 7, version 1.6-study and a verified v2 debug signature.

- Playwright exercised DSA review, reload, interview and session saving, weather for Dhanbad, contest reminders and layouts at 360, 800, 1160 and 1500 pixels. The local bridge recorded a simulated alarm. The hosted guest run downloaded an iCalendar event with a 15-minute alarm. A primary-site feed check returned 15 upcoming events across all four organizers. Counts vary. Anonymous journal reads returned 401 and sign-in redirected to the identity provider.
- The paired browser test ran the actual web worker with an in-memory SQLite adapter, synthetic account and simulated Android bridge. It sent a Two Sum mark from Android to web and MERN progress back to Android after that merge. The regression originally lost the web edit because the baseline shared a live object reference. The worker checks exercised account isolation, one-time pairing, stale revisions, scoped writes and revocation. Connector tests used synthetic Google and editor APIs.
- Reader expansion, strict curriculum and planner interaction tests passed. The earlier chapter examples are unchanged. Their historical results follow below. See SETUP.md for commands and docs/FRAZ.md for index scope.
- No physical phone, real signed-in account pair, live Google trigger, personal inbox, installed editor extension, calendar delivery or contest registration was tested. Check device permissions, timing and reconnect before relying on notifications. External providers and redirect targets can change.

## Final verification · 979 chapters in 68 modules

All 300 additions are implemented. The 354 archive records remain independent. See `Cadence-checkpoint.json` for the commit packaged with the source ZIP, standalone brief and side-by-side debug APK.

| Content | Chapters | Diagrams | Displayed formulas | Answered questions | Example runs |
|---|---:|---:|---:|---:|---:|
| Original library | 679 | 839 | 108 | 2,037 | 736 |
| MERN full stack | 120 | 120 | 3 | 360 | 120 |
| DevOps and testing | 80 | 80 | 6 | 240 | 80 |
| Data analysis | 80 | 80 | 20 | 240 | 80 |
| Product management | 20 | 20 | 6 | 60 | 20 |
| Total | 979 | 1,139 | 143 | 2,937 | 1,036 |

### Reconciliation and execution

- Ran `node course/build.cjs`, `node tests/locate.cjs` and the strict `python tests/curriculum.py`. The plan, stable IDs, module ordering, filters, cross-subject search and generated checkpoint agreed. Zero pending rows. All 679 baseline Markdown paths listed by `git ls-tree -r --name-only c330c79 course/chapters` were absent from the changed-file list relative to that commit.
- Replayed the four expansion tracks using `python tests/chapters.py --match "*-mern-*.md"` and the corresponding `devops`, `analysis` and `product` patterns. All 300 matched expected output. They include 217 multi-file projects and 83 standalone examples (34 Python, 22 JavaScript, 19 HTML and 8 TypeScript). A project counts once regardless of the number of internal assertions. The original 736 results are from the earlier run documented below.
- `python tests/study_audit.py` with the five disjoint stdout logs verified every filename, language and execution count and checked rendered figures, math and interview headings. Omitting and duplicating the product run each caused the expected failure. The optional consolidated `Cadence-979-example-checks.log` in the output directory has SHA-256 `39e5d0caedd7e75549810973a6c2c35ab11ca27804224da8428772a5f792bc2d`. Pass its path as the sole argument to reproduce the comparison. These structural checks cannot judge teaching quality.
- Host runs included Chrome interactions, React builds, Express APIs, disposable MongoDB, SQLite, Python analytics, notebook execution and Excel 16.0 build 20625 via `./tests/excel.ps1`. Vite warned about dependency directives. Jupyter warned about its Windows selector thread and unencrypted local TCP on synthetic fixtures. The DevOps recovery drill logged 6,059 ms on this host.

### Reader and platform

- `python tests/workshop.py` opened all 1,333 readings and exercised 84,684 numerical inputs. Checked figures, formulas, saved progress, resume, focus, themes and archive notes. `python tests/expansion.py` checked Local caching alongside the first MERN chapter, a Docker failure, a cohort and the final product memo. It tested search, copy, interview mode, Study map, offline reload and article fit at 360, 800, 1160 and 1500 CSS pixels.
- A subsequent visual review found the longer track names clipped at 1150 px. Updated `motion.css` to wrap labels and reduced phone navigation padding. Reran the expansion test with sidebar and bottom navigation checks at ten widths from 360 through 1500 px. The updated screenshot at 1150 px showed both names in full. A temporary copy of the same test with its ID selection widened to all 979 chapters passed all four article widths again after that adjustment.
- A local offline file load in Chrome 159 at 390 × 844 recorded 528 ms to the load event. A separate timing loop visited the five chapters above five times each. From route selection through article open, diagram decoding and layout, the median was 17.2 ms and the nearest-rank 95th percentile was 59 ms. This is a small desktop sample with a simulated Device bridge. Android WebView performance can differ.
- `python tests/interaction.py`, `python tests/chat.py`, `python tests/labs.py`, `node tests/notes.cjs` and `node tests/intuition.test.cjs` passed. The offline Java tests in README passed for MergeTest, ArchiveTest, WebNotesTest and TutorTest with JDK 17. No live account was used.
- Built `./gradlew.bat :app:assembleDebug` and then `./gradlew.bat -PstudyPreview :app:assembleDebug` with Android SDK 35. Verified `app.cadence.plus.study`, version `1.5-study` and APK v2 signature with aapt and apksigner. Package separately from a clean commit using `python course/handoff.py` and an output directory outside Git. The packager checks each bundled reader asset against the working tree.

### Remaining external checks

No physical Android install, printing, TalkBack, live Nextcloud, Docker engine, Testcontainers, Kubernetes cluster, hosted CI/CD or cloud deployment was exercised in this release. Local parsers, process fixtures and simulated failures are identified per module below. Google Sheets, native Power Query execution, DAX, Power BI and Tableau still require their own environments. The product case is synthetic. Web publication remains paused. The earlier Drive APK is unchanged.

## SDE expansion checks

These checks supplement the original release below. The existing examples have not all been re-executed for each incremental change.

### Delivery and product decisions · 979 of 979

- Completed the final ten lessons from the PRD to a decision memo, including a measurement plan, experiment, staged rollout and diagnosis of wrong destinations. Python 3.12 with standard-library fixtures. Added release.py, the product note journey in tests/expansion.py and tests/study_audit.py. Updated the setup, handoff and maintenance instructions. All 20 product examples passed. The fictional cue improves timed returns by eight percentage points but fails its destination guardrail. No tracking or actual rollout was added.
- All ten passed `python tests/chapters.py --match "68??-product-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 68 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 20,761,784 bytes, preview APK 8,623,493 bytes. Device and live sync remain untested.

### Product discovery and prioritization · 969 of 979

- Added ten discovery chapters about resuming a long lesson, including an interview guide, a reversible priority decision and a one-page prototype proposal. Python 3.12 with no external packages. Documented the fictional case in SETUP.md. Tested eight fabricated observations, timing boundaries, a RICE reversal at 2,560 possible continuers and stale-location fallback. No real interviews, tracking or changes to the reader's resume behavior. Reran all 120 MERN, 80 DevOps and 80 analysis examples successfully with the previously noted Vite and Jupyter warnings.
- All ten passed `python tests/chapters.py --match "67??-product-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 67 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 20,540,412 bytes, preview APK 8,563,877 bytes. Device and live sync remain untested.

### Analytics portfolio · 959 of 979

- Completed all 80 Data analysis chapters. The final ten include a versioned pipeline, reconciliation cases, a queue simulation, a timed SQL interview and an exportable study. Python 3.12, SQLite 3.45.3, NumPy 2.5.4 and SciPy 1.18.1. Updated SETUP.md and added pipeline.py. Verified weekly.csv and memo generation, the SQL and Python counts, a failed release preserving the last valid snapshot, both refund schedules, pending customer windows and synthetic staffing scenarios. No live sales or study data used.
- All ten passed `python tests/chapters.py --match "66??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 66 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 20,351,377 bytes, preview APK 8,510,105 bytes. Device and live sync remain untested.

### Product and business metrics · 949 of 979

- Added ten metric chapters covering a seven-day funnel, SQL retention and sessionization, sales, attribution, forecasts and a usage decline. Python 3.12 and SQLite 3.45.3. Extended tests/expansion.py to reopen the cohort interview and verify its saved note and the Local caching note across reload. Verified null versus zero retention, 15,000 gross cents and 12,700 net, a late session merge and a threshold sensitivity check. Forecasts and lifetime values are synthetic scenarios. See SETUP.md.
- All ten passed `python tests/chapters.py --match "65??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 65 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 20,011,744 bytes, preview APK 8,428,749 bytes. Device and live sync remain untested.

### Business intelligence · 939 of 979

- Added ten BI chapters with Power BI and Tableau build steps, conditional measures, accessibility checks, row visibility and an offline browser dashboard. Python 3.12, Node 26.7, @microsoft/powerquery-parser 6.1.0 and Playwright 1.66.1. Updated the npm lock, tests/projects.py, course/check-powerquery.cjs and SETUP.md. Verified M syntax only, including a negative parser control. Checked underlying rows and aggregates independently. Tested dashboard.html offline at 360 and 900 px including every filter, table value, label and reset, and visually checked the mobile output. Native Power BI and Tableau were unavailable. DAX, connector refresh, role enforcement, native charts and desktop interactions remain unverified.
- All ten passed `python tests/chapters.py --match "64??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 64 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 19,696,453 bytes, preview APK 8,361,861 bytes. Device and live sync remain untested.

### Statistics and experiments · 929 of 979

- Added ten statistics and experimentation labs with percentile definitions, sampling, intervals, power, allocation diagnostics, multiple testing, regression and a launch decision. Python 3.12, NumPy 2.5.4 and SciPy 1.18.1. The separate trial.py and effects.py fixtures use fixed synthetic counts. Tested a 50,000-run null simulation and a 4,000-account teaching example with activation up 4 points and errors up 1.5 points. The decision is to defer. No live study or inference about real users. See SETUP.md and the updated dictionary.
- All ten passed `python tests/chapters.py --match "63??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 63 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 19,293,262 bytes, preview APK 8,260,677 bytes. Device and live sync remain untested.

### Python for analysts · 919 of 979

- Added Python for analysts, ten labs from fresh Jupyter execution through an automated report and exception ledger. Python 3.12, nbformat 5.11.1, nbclient 0.11.0, ipykernel 7.4.0, NumPy 2.5.4, pandas 3.1.2, PyArrow 27, Matplotlib 3.11.2, Seaborn 0.13.2. Added local project PNG embedding to course/build.cjs and inspected the rendered weekly chart and ten diagrams. Matched Excel and SQLite weekly counts. SETUP.md records isolated dependencies. Notebook runs emitted a Windows selector fallback and a warning about unencrypted kernel TCP on local synthetic runs. No external kernel used. Installation into isolated target directories warned about unrelated existing sherlock-project, google-genai and Streamlit version constraints.
- All ten passed `python tests/chapters.py --match "62??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 62 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 19,048,218 bytes, preview APK 8,199,645 bytes. Device and live sync remain untested.

### SQL for analysts · 909 of 979

- Added ten executable SQLite chapters covering aggregation, join errors, missing dates, ranking and a reusable weekly query. Python 3.12 with SQLite 3.45.3. Ran each report.sql through the in-memory warehouse.py fixture. Verified counts 3, 4 and 2 against spreadsheet controls, duplicate rejection, eight empty dates and zero qualifying rows. A 16,000-row history changed from a scan with a temporary sort to a covering index search with identical rows. Plan text is version-specific. See SETUP.md.
- All ten passed `python tests/chapters.py --match "61??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 61 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 18,679,868 bytes, preview APK 8,091,489 bytes. Device and live sync remain untested.

### Excel and Google Sheets · 899 of 979

- Added ten spreadsheet chapters from typed imports to a refreshable KPI workbook. The tests use the same formulas as the reader. Python 3.12, PowerShell 7.7.0 and desktop Excel 16.0 build 20625. Ran pwsh -File tests/excel.ps1 on a temporary workbook. Verified formulas, duplicate and missing IDs, timestamp round trips, spilled arrays, PivotTable calculated minutes, chart inputs and refresh controls. Counts 3, 4 and 2 matched Python. Changing a duplicate to a valid extension and updating independent controls changed the final week to three. Documented setup in SETUP.md. Google Sheets, import dialogs and chart formatting were not exercised.
- All ten passed `python tests/chapters.py --match "60??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 60 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 18,318,882 bytes, preview APK 7,997,589 bytes. Device and live sync remain untested.

### Analytical thinking · 889 of 979

- Added ten Analytical thinking chapters with an event dictionary, synthetic study and business data, six learners and a reproducible seven-file audit. Python 3.12, SQLite 3.45.3 and tzdata 2026.6. Updated course/build.cjs and tests/projects.py to render and stage shared source files from course/examples/_shared. SETUP.md describes standalone use. Verified the 21 deliveries, 16 accepted measurements, 6,790 seconds, weekly active counts of 3, 4 and 2 and a corrupted export with unchanged totals. No real learner data.
- All ten passed `python tests/chapters.py --match "59??-analysis-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 59 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 17,957,992 bytes, preview APK 7,901,549 bytes. Device and live sync remain untested.

### Operations and reliability · 879 of 979

- Finished all 80 DevOps chapters with telemetry, capacity, incident analysis and a full browser-to-MongoDB disaster recovery rehearsal. Node 26.7, Python 3.12, Playwright 1.66.1, OpenTelemetry API and SDK 1.46.2, MongoDB 8.3.16 and Database Tools 100.20.1. Updated SETUP.md. Verified tracing with and without propagated headers, a controlled local overload and actual mongodump/mongorestore. The replacement was healthy with zero records. Restoring all four tasks, authorizing two accounts and committing revision three passed in two local runs (5,725 and 5,910 ms from stop request to final check). No external telemetry or production recovery tested.
- All ten passed `python tests/chapters.py --match "58??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 58 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 17,630,400 bytes, preview APK 7,825,613 bytes. Device and live sync remain untested.

### Continuous delivery and infrastructure · 869 of 979

- Added delivery and infrastructure through a release rehearsal with approval, backward compatibility, canary reversal and post-recovery verification. Terraform 1.14.3, hashicorp/local 2.9.1, actionlint 1.7.12, Git 2.46, Python 3.12, Node 26.7 and MongoDB 8.3.16. Updated SETUP.md. Confirmed actual local Terraform drift, database migration conflicts and blue-green HTTP switching. The registry, GitOps target, approval identities, canary metrics and promotion are synthetic. No cloud provisioning or hosted workflow execution.
- All ten passed `python tests/chapters.py --match "57??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 57 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 17,338,753 bytes, preview APK 7,754,545 bytes. Device and live sync remain untested.

### Kubernetes operations · 859 of 979

- Added Kubernetes operations including storage, scheduled jobs, access rules, HPA calculations, disruption budgets, chart comparison and rollout recovery. Kubeconform 0.8.0, Helm 4.3.3, kubectl 1.35.0 with Kustomize 5.7.1, Python 3.12 and Node.js 26.7. Updated SETUP.md. Verified equal Helm and Kustomize staging manifests, schema-valid broken and fixed templates, and actual local HTTP 404 then 200. Storage, identity, network enforcement, scheduling, autoscaling and rollback were checked with local fixtures or models only. No live cluster.
- All ten passed `python tests/chapters.py --match "56??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 56 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 17,120,491 bytes, preview APK 7,694,405 bytes. Device and live sync remain untested.

### Kubernetes essentials · 849 of 979

- Added Kubernetes essentials with runnable process fixtures, workload and routing checks and a disposable kind deployment guide for the complete MERN planner. Kubeconform 0.8.0, Kubernetes 1.35.0 schemas, kubectl 1.35.0, PyYAML 6.0.5, Node.js 26.7 and dockerfile-parse 2.0.1. Extended tests/projects.py and SETUP.md. Validated the built-in manifests, separately checked HTTPRoute using the Datree CRDs catalog and inspected diagrams. Host tests covered shared directories, configuration, probe traces, placement arithmetic and service contracts. No live cluster, controller, Secret access, image load or in-cluster browser test.
- All ten passed `python tests/chapters.py --match "55??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 55 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 16,888,313 bytes, preview APK 7,636,325 bytes. Device and live sync remain untested.

### Continuous integration · 839 of 979

- Added ten CI projects ending with a planner workflow for the source build, Docker Compose acceptance, diagnostic artifacts and cleanup. Python 3.12, PyYAML 6.0.5, actionlint 1.7.12, Compose 5.8.1, Node.js 26.7.0 and an additional Windows path check using Node.js 24.14.0. Changed SETUP.md and tests/projects.py to compare the full capstone against the planner and its Docker packaging. Locally linted all ten workflows, checked the gate's sixteen outcomes, exercised failure reports and reproducibility and rejected the broken health route. Hosted jobs, branch rules, artifact transfer, Linux runners and Docker execution remain untested. Workflows are nested lab files only.
- All ten passed `python tests/chapters.py --match "54??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 54 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 16,571,602 bytes, preview APK 7,563,525 bytes. Device and live sync remain untested.

### Integration testing · 829 of 979

- Added integration testing through the planner recovery suite. A real MongoDB process stopped, liveness returned 200 and readiness 503. Restart restored Grid at revision two and cleanup removed four tasks. Node 26.7, npm 11.19, @testcontainers/mongodb 12.2.4, MongoDB 8.3.16, Python 3.12 and Playwright 1.66.1. Updated tests/projects.py, SETUP.md and course npm dependencies. npm retried several tarballs before success. The intentional browser failure generated a validated temporary trace. SQLite, Supertest, local HTTP, Chrome and actual MongoDB ran. The container variant with MongoDB 8.0.40 requires Docker and remains unrun.
- All ten passed `python tests/chapters.py --match "53??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 53 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 16,249,464 bytes, preview APK 7,487,821 bytes. Device and live sync remain untested.

### Docker · 819 of 979

- Added ten Docker projects with parsed Dockerfiles, Compose topology checks, probe tests and a two-service deployment and outage drill using the MERN planner. Node.js 26.7, npm 11.19, Python 3.12, dockerfile-parse 2.0.1, PyYAML 6.0.5 and standalone Compose 5.8.1. Extended tests/projects.py to run multi-file Python checks and compare the planner with its MERN original. Tests/expansion.py now revisits a Docker failure note and Local caching after reload. Verified image tags and digests against Docker Hub, executed host fixtures and Compose config, including negative cases. No running engine. Image builds, UID checks, container networking, volume recovery and container outage remain unverified.
- All ten passed `python tests/chapters.py --match "52??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 52 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 15,960,468 bytes, preview APK 7,417,149 bytes. Device and live sync remain untested.

### Systems for developers · 809 of 979

- Opened DevOps with processes, permissions, configuration, shell status, sockets, TLS proxying, memory, Git, release tags and a recoverable startup incident. Python 3.12, Bash 5.2.26, Git 2.46, OpenSSL 3.4.0 on Windows. Updated SETUP.md and tests/expansion.py for offline reloads and direct DOM clicks during layout coverage. Fixed initial WSL launcher selection by resolving Bash from PATH. TLS, TCP, subprocesses and local Git histories ran. Windows used the cooperative shutdown control line and permission model. POSIX-only branches remain untested.
- All ten passed `python tests/chapters.py --match "51??-devops-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 51 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 15,660,660 bytes, preview APK 7,347,953 bytes. Device and live sync remain untested.

### MERN testing and projects · 799 of 979

- Finished MERN with ten testing and project chapters covering component and API checks, MongoDB isolation, a forced booking race, transactional inventory and the private planner. Node.js 26.7.0, Express 5.3.0, React 19.3.1, MongoDB 8.3.16 and Python Playwright 1.66.1 with Chrome. Extended tests/projects.py and tests/react_examples.py. The initial planner locator failed on a filled textarea. Role-based lookup now passes. Distinct sort orders, pagination, stale edits, two-way note isolation and logout passed on loopback. Disposable demo accounts only. No external deployments.
- All ten passed `python tests/chapters.py --match "50??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 50 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 15,477,060 bytes, preview APK 7,294,189 bytes. Device and live sync remain untested.

### Full stack integration · 789 of 979

- Built ten full-stack labs with local React and Express integration checks. Two browser contexts verified stale claim recovery on MongoDB. Node.js 26.7.0, React 19.3.1, Express 5.3.0, Vite 8.4.6, MongoDB 8.3.16 and Chrome. Updated tests/projects.py, tests/browser_examples.py and tests/react_examples.py. The job queue uses timers and session restoration uses a demo account. Live browser tests covered SSE and a real loopback API. Vite emitted dependency-level use client warnings in the cache lab.
- All ten passed `python tests/chapters.py --match "49??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 49 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 15,153,587 bytes, preview APK 7,217,473 bytes. Device and live sync remain untested.

### Identity and production backend · 779 of 979

- Added ten identity and backend projects with a two-client private workspace test. Node.js 26.7.0, Argon2 0.45.3, express-session 1.19.0, csrf-sync 4.2.1, Multer 2.5.0, express-rate-limit 8.7.6 and Nodemailer 11.4.1 passed. Updated course dependencies. Fixed a 403 by completing guest bootstrap before constructing the Supertest login request. Synthetic accounts, simulated TLS termination, in-memory objects and local stream mail only. Verified independent logout, owner isolation and denied writes.
- All ten passed `python tests/chapters.py --match "48??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 48 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 14,872,312 bytes, preview APK 7,156,057 bytes. Device and live sync remain untested.

### MongoDB and Mongoose · 769 of 979

- Added ten MongoDB and Mongoose projects ending with an owner-scoped searchable notes repository. MongoDB 8.3.16, mongodb 8.0.0, Mongoose 9.14.2 and mongodb-memory-server-core 12.1.0 ran locally. Updated course dependencies and tests/projects.py. The one-seat race yielded one acceptance and seven rejections. The forced plans examined 1000 versus five documents for five results. Verified rollback and commit on a single-member replica set. No replica failover test. npm retried downloads before succeeding.
- All ten passed `python tests/chapters.py --match "47??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 47 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 14,634,600 bytes, preview APK 7,097,425 bytes. Device and live sync remain untested.

### Express and API design · 759 of 979

- Added ten Express and API design projects from HTTP resources to a versioned notes service. Express 5.3.0, Supertest 7.3.2, Zod 4.6.7 and Swagger Parser 13.1.1 passed in local Node projects. Updated course dependencies. The two competing edits returned 200 and 412. Persistence is process-local and the OpenAPI response assertion covers the exercise subset. npm retried tarball downloads before installation succeeded.
- All ten passed `python tests/chapters.py --match "46??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 46 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 14,396,784 bytes, preview APK 7,041,765 bytes. Device and live sync remain untested.

### Node.js backend · 749 of 979

- Added ten Node.js backend lessons from module loading to a streaming CSV importer. Node.js 26.7.0 ran local files, workers, loopback HTTP and controlled shutdown. csv-parse 7.0.3 handled quoted fields and partial chunks. Changed course dependencies and tests/projects.py. Verified read failures, concurrent file creation, transfer ownership and staged import rejection. The deadline test triggers shutdown directly without OS signals.
- All ten passed `python tests/chapters.py --match "45??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 45 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 14,158,634 bytes, preview APK 6,985,033 bytes. Device and live sync remain untested.

### Advanced React · 739 of 979

- Added ten Advanced React projects through a searchable revision dashboard with one-step undo. React Router 8.5.5 and TanStack Query 5.109.0 passed the tests in tests/react_examples.py. The build emitted dependency-level use client warnings for these browser bundles. Updated course dependencies. Reads and optimistic responses are simulated locally. Confirmed lazy chunk loading and corrected the four-file copy instruction before rebuilding both APKs.
- All ten passed `python tests/chapters.py --match "44??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 44 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 13,966,333 bytes, preview APK 6,931,921 bytes. Device and live sync remain untested.

### React fundamentals · 729 of 979

- `python tests/workshop.py` passed with 84,684 numerical inputs and 1,083 readings opened, including the 354 archived readings. Covered the saved archive note, reading position and resume, focus mode, cross-subject math search, themes and diagram decoding at four viewport widths.

- Added ten runnable React projects covering component identity, state, keyboard focus, subscriptions and a study timer. React and React DOM 19.3.1, Vite 8.4.6 and Chrome passed the interaction tests in tests/react_examples.py. The timer used a controlled clock and verified interval cleanup. Updated course dependencies and project harness. The broader python tests/interaction.py regression passed all viewports.
- All ten passed `python tests/chapters.py --match "43??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 43 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 13,731,792 bytes, preview APK 6,877,425 bytes. Device and live sync remain untested.

### TypeScript and tooling · 719 of 979

- Added ten lessons on TypeScript, reproducible dependencies, browser builds and a typed task client. TypeScript 7.1.2 and Node.js 26.7.0 checked and ran eight programs. npm 11.19 verified lockfile drift and Chrome loaded the Vite 8.4.6 build. Updated course/package.json and lock, tests/chapters.py, tests/projects.py and tests/browser_examples.py. Replaced a deprecated Vite option before the clean rerun. The API client uses six local response fixtures.
- All ten passed `python tests/chapters.py --match "42??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 42 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 13,525,629 bytes, preview APK 6,828,577 bytes. Device and live sync remain untested.

### Browser programming · 709 of 979

- Added ten browser programming lessons and a copyable offline catalogue with a service worker. Playwright and Chrome ran HTML against disposable files and Python 3.12 loopback servers. The tests cover CORS, reversed search completion, IndexedDB rollback, geometry and an offline reload of course/examples/mern-offline. Multi-file rendering and verification live in course/build.cjs, tests/browser_examples.py, tests/chapters.py and tests/projects.py.
- All ten passed `python tests/chapters.py --match "41??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 41 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 13,334,953 bytes, preview APK 6,777,481 bytes. Device and live sync remain untested.

### JavaScript fundamentals · 699 of 979

- Added ten JavaScript chapters from input coercion through a tested planner filter. Node.js 26.7.0 ran each standalone ES module. Checks include stale history, duplicate credits, shared module state and stable task order.
- All ten passed `python tests/chapters.py --match "40??-mern-*.md"`. Inspected diagrams at 330 px. Ran `node course/build.cjs`, `node tests/locate.cjs`, `python tests/curriculum.py --partial` and `python tests/expansion.py`. Verified 40 module filters, search, note reload, copy, interview view, map and four reader widths with the simulated bridge.
- Standard and study preview debug builds passed. Preview identity and v2 signature verified. Reader data 13,137,535 bytes, preview APK 6,725,921 bytes. Device and live sync remain untested.

### Web and frontend foundations · 689 of 979

- All ten files 3901–3910 passed `python tests/chapters.py --match "39??-mern-*.md"`. Inspected ten diagrams at 330 px. Browser exercises cover native form validity, keyboard toggles, responsive boundaries and focus after removal.
- `node tests/locate.cjs`, `python tests/curriculum.py --partial`, `python tests/expansion.py` and `python tests/interaction.py` passed. Checked 39 module filters and original IDs, notes on Local caching and MERN after reload, Study map, saved progress, interview view and copied markup. Expansion articles passed image decoding and width checks at 360, 800, 1160 and 1500 px. Chrome uses a simulated Device bridge.
- Both Android debug builds passed with SDK 35. The preview package and v2 signature were verified. Screen-reader, physical device and live sync behavior remain untested.

## Original study library checkpoint · 679 chapters

Relative to `0830d26`, 387 chapters were added from Local caching through Agent platform. A separate source check confirmed that each has a worked example, implementation, sources, prerequisite text, related links, three interview questions and revision notes.

The build contains 679 of 679 planned chapters, with all 131 CS core topics, all 94 low-level design topics, 161 high-level design chapters, 152 generative AI chapters and 141 agentic AI chapters. The reader also retains 354 archive readings. They comprise 307 historical lessons, 31 quick notes, five design cases and eleven interview readings. No archive item counts toward the rewrite.

- Node compiled 679 Markdown articles. It validated IDs, inventory membership, HTTPS reference format, required sections, cross-links, fenced examples, equations and Graphviz diagrams. The sources contain 839 diagrams, 108 displayed formulas and 2,037 answered interview questions.
- The sample harness executed 736 programs and queries in a fresh run over the entire curriculum and matched their published outputs. These include 550 Python, 22 SQL, 107 C++17 and 57 Java programs or queries. The tests use fresh SQLite databases and PGlite for the PostgreSQL procedure and pgvector example. The Git program creates a temporary repository. The shell pipeline ran with Git Bash. Network traces use local fixtures.
- The pinned Ragas 0.4.4 imports produced two deprecation warnings. The MCP server implementation exercise deliberately calls the catalogue with a negative position and asserts an error result. The SDK logs the rejected call on stderr. The test process exited successfully and the filenames and languages in all 736 pass records matched the executable blocks.
- The independent curriculum check matched all 679 titles in exact track and module order. The browser returned the expected ordered IDs for all 38 module filters at 390 px. Both Local caching and Agent platform opened from cross-subject search.
- Chrome with Playwright and a simulated Device bridge opened all 1,033 readings. The reader test checked new articles at 360, 800, 1160 and 1500 px, including image decoding, horizontal fit, search, notes, completion, saved items, position and resume, focus, course tracker, archive data and MathML.
- The historical checks covered 84,684 numerical inputs, 300 HLD examples, five archived capacity models, 40 HLD diagrams, search, completion and code. Legacy Node tests passed for 307 lesson identities, 921 comparison and prediction cycles, 76 AI calculation guides and code intuition.
- Planner, focus, appearance, Study map, layout and simulated chat checks passed. Java checks passed for local JournalMerge cases, archive indexing, tutor request and response handling and web note extraction.
- Gradle 8.9 with JDK 17, Android SDK 35 and build tools 34.0.0 assembled the standard debug and side-by-side preview packages. Android tooling verified preview package `app.cadence.plus.study` and the v2 debug signature. The preview archive passed its integrity check. Its bundled chapters.js matched the compiled file byte for byte.

## Limits

Device installation, printing and PDF pagination, release signing, real Nextcloud accounts, physical-device restore and production web deployment remain untested. Example runtimes are development tools. The Android reader shows code and expected output. It does not embed interpreters.

## Editorial and example checks

### Core and low-level design

See SOURCES.md for individual references. Coder Army lectures 2–4 were checked against the public video descriptions and repository notes. The C++ files in lectures 2 and 3 and the class and relationship diagrams in lecture 4 were inspected. The SOLID chapters reference the public examples in lectures 5 and 6 and the two video descriptions. The Strategy video identity was checked separately.

The 22 additional patterns include 21 with references to corresponding Coder Army repository examples and video descriptions. Interpreter references GeeksforGeeks. All 30 UML and pattern figures and the 29 additional machine coding diagrams were also inspected at 330 px width.

The Coder Army machine coding references include video descriptions and repository examples where available. The chess program checks 20, 400 and 8,902 opening paths at depths one through three against the displayed example, plus targeted special moves.

Payment, delivery and playback cases run offline. No full transcript audit or independent technical review of every chapter was performed. Historical URLs have not all been rechecked. Execution checks compare reproducible examples with recorded results and are separate from editorial review.

### High-level design

All 18 Fundamentals programs passed the chapter harness and their 36 figures were inspected. Their traffic, budgets and rates are hypothetical inputs, not service benchmarks. The curriculum resolver tests covered ambiguous titles, duplicate rows, wrong routes and shared titles across subjects. All 16 Communication programs passed with the dependencies in course/requirements-communication.txt. The HTTP, WebSocket and gRPC tests used loopback ports. GraphQL executed in process. The remaining programs use focused fixtures. All 32 Communication diagrams were inspected.

All 27 HLD Databases examples passed. The 54 diagrams were inspected, including the ordered leaf links and the recovery sequences. Local SQLite 3.45.3 was used for executable database exercises. The distributed cases are teaching models without live database clusters or load measurements. A separate browser check verified independent notes and completion for the two Indexes chapters and tested interview view and Replication note persistence.

All 13 Caching programs passed, including Redis operations using fakeredis and a local model of Memcached compare-and-swap. The 26 Caching diagrams were reviewed at phone width. The filenames and languages in the test logs were reconciled with the runnable blocks, excluding one fragment.

All 13 Messaging programs passed and 26 diagrams were inspected. The Kafka test uses librdkafka’s local mock broker and the RabbitMQ case uses Kombu’s memory transport. Live broker durability and group failover are outside these tests.

All 19 additional Distributed systems examples passed, including durable vote recovery, replica history checks and asynchronous permit cancellation. Their 38 diagrams were inspected at phone width. No live quorum or cross-region failover was tested.

All 23 Production programs passed and 46 diagrams were inspected. OAuth, OpenID Connect, token checks and secret rotation used isolated fixtures. Prometheus, OpenTelemetry, SQLite backup and the loopback HTTP service ran locally. The Kubernetes manifest was parsed with PyYAML and checked for the sample rollout. Docker image build and API-server validation were not run because Docker and kubectl were absent. No real infrastructure was deployed.

All 30 new Case studies passed with 60 figures inspected, including local HTTP-free crawling, in-memory receipts, synthetic payment events and an exact NumPy retrieval baseline. No vendor deployment, production load or proprietary architecture was validated.

### Generative AI

The 23 additions in Generative AI Mathematics and ML passed with 23 diagrams inspected, including the shared-weight backward pass, independent finite differences and entropy reduction. CPU examples used Python 3.12, NumPy 2.5.4 and PyTorch 2.16.0+cpu.

The 20 new NLP articles passed their example checks and 20 diagrams were inspected at 330 px. The tiny language model intentionally memorizes a single sequence. The exercises use synthetic data with no hosted model, network or model weight download.

All 17 LLM programs matched their published outputs and their diagrams were inspected at 330 px. The reward, tool, multimodal and evaluation examples isolate the algorithms with synthetic fixtures. No production model, provider benchmark or live API has been tested.

The 11 Prompting examples matched their displayed outputs and the diagrams were inspected at 330 px. JSON Schema validation ran locally with jsonschema 4.26.0. Response samples are controlled fixtures for testing prompts and graders. They do not measure live model quality.

All 17 Vector search programs matched their displayed outputs and their diagrams were inspected at 330 px. Local runs used FAISS CPU 1.16.1, Chroma 1.5.9, Qdrant client 1.21.0 and the PGlite vector extension. Pinecone and Weaviate examples test request and response contracts with in-process fixtures. No vendor accounts or benchmarks were used.

All 21 RAG programs matched their published outputs and the diagrams were inspected at 330 px. Ragas 0.4.4 computed ID precision and recall without a provider. Both compatibility imports emitted deprecation warnings. The corpus examples use synthetic passages, controlled generation and local state. No live model or production retrieval service was measured.

All 13 Optimization examples passed with their diagrams inspected at 330 px. The CPU exercises include a LoRA merge check, a uniform four-bit teaching quantizer, deterministic scheduling, block allocation and an actual PyTorch reload. NF4 kernels, a vLLM server, a live Ollama instance and GPU throughput were not tested.

All 18 Generative AI Production examples passed from isolated working directories. Their figures were inspected at 330 px. The API uses loopback, the FastAPI client runs in process and the Docker exercise builds a context and runs its worker locally. No container build or live model calls were tested.

All ten Generative AI projects passed, including a generated PDF, FTS5 transaction rollback, a learned retrieval model, a damaged chart and an adapted GRU reloaded from disk. The diagrams were inspected at 330 px, with the RAG retry edge relabeled after the first render. These are controlled local tests without a running Ollama instance, real learner data or live production traffic.

### Agentic AI

All 13 Agentic AI Foundations examples passed and their figures were inspected at 330 px. The controllers use local deterministic policies, simulated observations and in-memory SQLite. Checks include mismatched observations, missing feedback, cycles, lost replies, conflicting intent and budget exits. No user records, real calendar actions or model endpoints were involved.

The 12 new Tools programs passed and all 13 Tools diagrams were reviewed at 330 px. The existing Parallel calls example ran in the full suite. Exercises cover typed dispatch, JSON Schema, deadlines, approval replay and fixed SQLite reports. The database example tests application controls in one process and does not claim OS isolation. Provider calls are simulated.

All 14 Patterns programs passed. The diagrams were checked at 330 px. Tests include varied observations, dependency cycles, concurrent reviews, lost coverage, stale collaborative edits and contradictory citations. Scripted responses and local evaluators exercise the orchestration without live generation.

All 13 Memory programs passed and their diagrams were inspected at 330 px. Tests cover replay, corrections, duplicate delivery, cross-owner isolation, a real temporary SQLite file, rollback and retrieval diversity. The vectors and utility scores are illustrative. The database test uses a raised exception, without a power failure.

The eight Frameworks programs passed against installed libraries, with all diagrams inspected at 330 px. Tests used a local LangChain chat model, a compiled LangGraph graph, a nonstreaming OpenAI Agents SDK model fixture, CrewAI Flow, AutoGen replay clients, Google ADK events, PydanticAI retry feedback and LlamaIndex workflows. No provider inference was used. The shared requirements resolved in a pip dry run. The setup script used supplied interpreter paths and pip check passed for the isolated framework environments.

All 15 new LangGraph examples passed on LangGraph 1.3.6. Inspected all 16 figures including the existing checkpoint chapter. Tests include a SQLite saver reopened on disk, interrupt re-entry, conflicting approvals, subgraph isolation, version-one streaming and task replay. These tests use local fixtures and do not simulate a machine failure.

Ran 19 MCP programs with in-memory clients, loopback JSON and SSE, a separate STDIO process and local token validation with temporary keys. No live OAuth server or remote MCP service was used. Inspected the 19 diagrams at 330 px.

All 14 multi-agent programs passed and all 14 diagrams were inspected at phone width. The A2A exercise uses local task snapshots. Scheduling, role permissions, correlated outcomes, evidence verification and comparison against a baseline use synthetic cases.

All 18 production examples passed. Checks included local LangSmith traces, in-memory OpenTelemetry spans, competing SQLite writers, simulated lost acknowledgments and a file-backed outbox reopened after a connection restart. All 18 diagrams were inspected at phone width. No hosted trace export or live deployment was tested.

All 13 final projects matched the displayed output. Their diagrams were inspected at 330 px. Cases include a real in-memory four-page PDF, a restricted read-only SQLite connection, AST analysis without code execution, a local MCP server and a temporary SQLite job queue reopened between claims. The scheduling, review, contact and research scenarios use synthetic data. No messages, meetings or repository actions were created by the programs. The platform is a runnable teaching example without a deployed service.

The generated handoff reports coverage independently of these checks.
