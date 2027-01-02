# Cadence 1.12 setup

## Final release

Download the APK and checksum from [v1.12](https://github.com/Lokasorus/Cadence/releases/tag/v1.12). On Windows run `Get-FileHash .\Cadence-Interviews-1.12.apk` and compare with SHA256SUMS.txt before installing. Cadence Interviews uses `app.cadence.plus.interviews`, version code 13 and Android API 29 or newer. The original signing certificate from the 1.11 preview was retained for sideload updates. It is a development certificate. The final APK has debugging disabled.

Clone this repository and check out `v1.12` to reproduce this checkpoint. Use JDK 17, Android SDK 35 and the included Gradle wrapper. From the root, `./gradlew -PinterviewPreview :app:assembleRelease` produces an unsigned build for your own signing identity. Only the original signer can reproduce the upgrade path with `./gradlew -PinterviewPreview -PusePreviewCertificate :app:assembleRelease` on the machine that retains its original preview keystore. Never commit the keystore.

For web development, use Node 26 and run `node scripts/pack.mjs` then `node scripts/validate-artifact.mjs` in `web/`. Run `node scripts/dev.mjs` for guest practice. For VM-backed tasks, rebuild the images with `python runner/image.py` and run `python runner/judge.py --web web/public` from the repository root after setting up QEMU as documented in runner/README.md. Use `web` instead of `../Cadence-web` for tests in this combined checkout. Older sections describe earlier preview layouts.


## Interview installation

Use [the new Practice page](https://cadence-interviews.onwardflea256.chatgpt.site/#practice). Build `./gradlew -PinterviewPreview :app:assembleDebug` for the separate Cadence Interviews app. Keep a copy before building the other variants. The original Study Preview and the new Interviews app use different application IDs and journals. Pair through Accounts → Link Android on the corresponding site. Do not enter credentials in chat. Enter a fresh Gemini key in the join dialog and configure optional OpenRouter feedback through Set up OpenRouter → Add key. Keep browser tabs open while using session-only keys.

## Check the installation

1. Refresh the Interviews site after deployment. If an older tab still shows dark text in Midnight, close and reopen it to activate the latest cached styles. Use Appearance to change palettes. In Morning brief → Personalize, save a city and verify Weather. MET Norway readings give the precipitation forecast for the next hour. If a refresh fails, the time of the last available reading stays visible.
2. In Practice → Interview → Set up OpenRouter, supply a fresh key, select Auto (free) and test the connection. Use the app setup on Android. A browser reload forgets the browser key. The test sends a greeting. Reviewing actual evidence is a separate choice.
3. Sign in and open Accounts → Test app and web sync → Run sync check. This replaces unused pairing codes. Wait for cleanup confirmation before creating a new Android code. Check History and device access if interrupted. Existing device tokens are independent.
4. For a real device test install Cadence Interviews. Pair through Link Android, change one disposable study item on each side, sync and confirm both. Restore the test values. Never mix pairing codes or journals across Cadence sites.

## Live audio and guest practice

Follow [the companion guide](runner/README.md) for the desktop app and language runtimes. Open [local Practice](http://127.0.0.1:8769/#practice) in Chrome. Use **Start live AI interview**, enter your own key from [Google AI Studio](https://aistudio.google.com/apikey) in the app and approve microphone use. A Gemini model with Live access and quota is required. Costs depend on your account and session. The optional OpenRouter text feedback uses separate settings. Manual rejoin asks for the key again. For a practice run, select Blind mock, try Check mic and speaker, and pick Hands-free or Push to talk. Use a modern WebView. Text-only interviews are available separately.

Run `node tests/round-review.cjs` for local scoring contracts. Run `python tests/live_voice.py` and `python tests/live_voice.py ../Cadence-web` with Chrome and Python Playwright. These tests use a synthetic microphone and local fixtures. With the companion serving the web assets run `python tests/companion.py`. Do not point browser tests at a production account.

## Interview and assessment preview

The worker and its licenses are bundled. To rebuild them run `npm ci` then `npm run build` inside `practice` with Node 26. Copy shared changes in `live-input.js`, `live-room.js`, `interview-tools.js`, `interview-review.js`, `pdf.min.mjs`, `pdf.worker.min.mjs`, `PDFjs-LICENSE.txt`, `computer-lab.js`, `case-labs.js`, `workbench.js`, `interviews.js`, `practice-bank.js`, `practice-worker.js`, `practice.css` and `Practice-Licenses.txt` from Android assets to the web `public` folder. Preserve platform-specific HTML, boot, account and bridge code.

Build `./gradlew -PstudyPreview :app:assembleDebug` last to produce `app.cadence.plus.study` version 13 (1.12-study). Back up existing data first. A debug key from another machine may differ. Preserve older installations if Android refuses an update. Never uninstall to work around a certificate mismatch without a tested backup.

Run the commands below from the Android source root with Python 3.12, Playwright, CHROME_BIN pointing to Chrome, Node 26 and the separate web folder beside it.

```sh
python tests/serve_practice.py
python tests/serve_practice.py ../Cadence-web
python tests/paired.py ../Cadence-web
```

From the web folder run `npm run build`, `npm run validate`, `node scripts/test.mjs`, `node scripts/check-sync.mjs` and `node scripts/dev.mjs --port 5296`. Local static preview supports guest practice. Hosted account checks need the original Sites project. See [Practice](docs/PRACTICE.md) for the private workflow.

## Android build

Install Android Studio with JDK 17, Android SDK 35 and Platform Tools. From the repository root:

```sh
./gradlew :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

On Windows use `gradlew.bat`. Android 10+ and an up-to-date Android System WebView are required. The application ID is `app.cadence.plus`; the release signing key is excluded. Cadence Labs 1.4 has a different app ID/signing key. Follow the README backup and restore procedure to migrate, and keep the old installation until verified.

## Legacy archive and testing

Bundled assets make offline use possible. To regenerate the reading notes and verify them, install Python 3 and Node.js, then:

```sh
python3 course/notes.py
node tests/notes.cjs
node tests/intuition.test.cjs
```

See the README's workshop checks for C++ generation (g++, clang-format), optional Python/Playwright and Chromium browser tests, and JDK/org.json merge and archive checks. The existing online web edition is linked in README; its hosting environment is separate from the Android build. No hosted account service or API key is bundled.

## Optional integrations

Use [Accounts](https://cadence-study-labs.ceruleanray128.chatgpt.site/#account) for ChatGPT sign-in and Link Android. See the [connection guide](https://cadence-study-labs.ceruleanray128.chatgpt.site/connections.html) for opt-in integrations. Configure an optional OpenRouter key or read-only GitHub token locally. Do not put secrets or backups into Git. Use a test account for sync and confirm restoration before relying on it.

## Study library branch

The committed chapters.js allows an Android build without npm. Use JDK 17, platform android-35 and Android build tools 34.0.0. For a debug preview with its own app ID app.cadence.plus.study and empty journal, run:

```sh
./gradlew -PstudyPreview :app:assembleDebug
```

Without the property the normal application ID stays unchanged. Avoid replacing a signed install with a debug package. Use test data in the preview. Connecting both packages to the same Cadence account can still merge the two journals.

### Practice, reminders and sync tests

Use Node 26 and Python with Playwright. Set `CHROME_BIN` to a Chromium executable. Set `CHECK_WEATHER=1` to include a network weather check. From the Android checkout with the unpacked `Cadence-web` source alongside it, run the following commands.

```sh
node tests/connectors.cjs
python tests/rhythm.py
python tests/rhythm.py https://cadence-study-labs.ceruleanray128.chatgpt.site
cd ../Cadence-web
node scripts/pack.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
node scripts/check-sync.mjs
python scripts/test-sign-in.py https://cadence-study-labs.ceruleanray128.chatgpt.site
cd ../Cadence
python tests/paired.py ../Cadence-web
```

The pairing test binds a loopback server on an ephemeral port and uses synthetic identity and in-memory SQLite. Run it against a fresh web build. Preserve the Sites project and schema for deployment. Static previews do not provide hosted authentication. `connectors/vscode` and `connectors/google` contain source for optional capture. Refresh the packaged VSIX and Apps Script downloads in the web tree if those sources change.

### Editing chapters

Install the per-module prerequisites below before running all 979 examples. For a complete local run use Python 3.12 in a virtual environment with Playwright, a Chrome installation selected by CHROME_BIN, a C++17 compiler, Git Bash, JDK 17 and Node. Set PYTHONUTF8=1 on Windows. Keep JAVA_HOME and ANDROID_HOME pointed to the local JDK and Android SDK. Use separate virtual environments for the SDK examples via the setup script below.

Use a recent Node release (tested with Node 26). Start a file in course/chapters with JSON metadata on one line followed by Markdown. Use a unique permanent ID, match the exact title from course/plan.txt and set g to the module or subject name. Use level-two headings. Declare prerequisites and related IDs in metadata. Use fenced dot for Graphviz and math for KaTeX. No raw HTML or external images. Rebuild from the root:

```sh
python -m pip install playwright
npm ci --prefix course --ignore-scripts
node course/build.cjs
node tests/locate.cjs
python -m pip install -r course/requirements-communication.txt -r course/requirements-caching.txt -r course/requirements-messaging.txt -r course/requirements-production.txt -r course/requirements-ai.txt
python course/setup_runtimes.py
python tests/chapters.py
python tests/curriculum.py
python tests/expansion.py
python tests/workshop.py
python tests/labs.py
python tests/interaction.py
python tests/chat.py
```

Use `python tests/curriculum.py` without the partial flag for all 979 articles at release. The partial check verifies the original 679 identities and the complete set of implemented rows against the plan and handoff. `python tests/expansion.py` tests the cross-subject note workflow, reload, code copy, Study map, navigation at ten widths and article layouts at four widths. `python tests/chapters.py --match "39??-mern-*.md"` selects the first module. Self-contained HTML examples run in a fresh Chromium context and expose their initial result in `#report`. Browser actions live in tests/browser_examples.py. Browser programming exercises use temporary loopback servers with free ports for Fetch, CORS and storage. No external account or network service is needed. JavaScript examples use Node.js 26 ES modules. The reader renders source as escaped highlighted text. For a multi-file chapter set `project` to true in the first-line JSON, add a standalone `@@project` line under Implementation and put a `lesson.json` manifest in `course/examples/<id>/`. Its files map gives copy order, filenames and highlight languages. See `mern-offline` for the browser entry point. The compiler embeds those files and tests/projects.py stages only listed files in a temporary directory. The catalogue test reloads with the network disabled and verifies the response came from its service worker.

For TypeScript and tooling use Node.js 26.7.0 with npm 11.19.0 and run `npm ci --prefix course` before the chapter harness. The lock pins TypeScript 7.1.2 and Vite 8.4.6. The harness checks .mts files with strict, exactOptionalPropertyTypes and noUncheckedIndexedAccess before Node runs them. The npm lesson installs only its local dependency in a temporary copy, including a deliberate manifest mismatch. Vite lessons build in a temporary directory under course so dependencies resolve from the locked install. Browser checks serve the production output from a loopback server. Run `python tests/chapters.py --match "42??-mern-*.md"` for this module.

React lessons use a complete example directory per chapter with React and React DOM 19.3.1. The project harness verifies pinned direct versions against the course install, builds the copied files with Vite and opens the output in Chrome. `tests/react_examples.py` runs the actions after collecting each initial status. The timer test uses a Playwright clock and tracks outstanding interval handles. Run `python tests/chapters.py --match "43??-mern-*.md"` for React fundamentals. Advanced React uses React Router 8.5.5 and TanStack Query 5.109.0. Run `python tests/chapters.py --match "44??-mern-*.md"`. Vite can warn about dependency-level `use client` directives when bundling these client-only examples. The recovery exercise deliberately renders one invalid record. Check the fallback and successful retry.

Node backend programs run locally with Node.js 26.7.0. The lab manifest uses runtime `node` and main.mjs for multi-file projects, or a standalone JavaScript block for built-in-only programs. Run `npm ci --prefix course` to install the pinned tools and `python tests/chapters.py --match "45??-mern-*.md"`. Use a machine that allows temporary files, worker threads and local HTTP on ephemeral loopback ports. No production services or account settings are required.

The Express labs use Express 5.3.0, Supertest 7.3.2, Zod 4.6.7 and Swagger Parser 13.1.1. Run `python tests/chapters.py --match "46??-mern-*.md"`. Each test makes local requests to its own app. In-memory records exist only for that process.

MongoDB examples use mongodb 8.0.0, Mongoose 9.14.2 and mongodb-memory-server-core 12.1.0. After `npm ci --prefix course` run `python tests/chapters.py --match "47??-mern-*.md"`. The first database test downloads the official MongoDB 8.3.16 server for the host platform into the tool cache, around 882 MB compressed on this Windows host. Allow network access, local loopback listeners, child processes, disk space for extraction and up to 30 minutes for the initial download. Subsequent examples reuse the binary with separate temporary storage. No external connection string is necessary. Transaction examples run a disposable one-member replica set.

For identity and production backend labs run `python tests/chapters.py --match "48??-mern-*.md"`. Pinned course dependencies include Argon2 0.45.3, express-session 1.19.0, csrf-sync 4.2.1, Multer 2.5.0, express-rate-limit 8.7.6 and Nodemailer 11.4.1. Use a platform supported by the Argon2 native binding. Accounts and grant values are generated in memory. The cookie configuration check simulates HTTPS termination. Mail is rendered to a local buffer and objects are stored in a local map. These programs require no real accounts, secrets, uploads or email delivery.

Full-stack examples use runtime `full`. The harness stages the exact displayed files, builds the React client, starts Express on a loopback port chosen by the OS and checks interactions through Chrome. It closes the temporary service after each exercise. Run `python tests/chapters.py --match "49??-mern-*.md"`. These lab builds are separate from Cadence web publishing.

Run `python tests/chapters.py --match "50??-mern-*.md"` for the final MERN projects. When a local full-stack project includes check.py, the harness also executes that learner-facing Playwright test against the newly built application. Python Playwright 1.66.1 uses CHROME_BIN when set. Keep these examples local. The planner uses generated synthetic study data, test accounts and a disposable database.

For Systems for developers use Python 3.12 with Bash 5.2 and its standard utilities, Git 2.46 and OpenSSL 3.4 on PATH. On Windows put Git for Windows bash ahead of the WSL launcher. Run `python tests/chapters.py --match "51??-devops-*.md"`. The tests use disposable repositories, a temporary TLS certificate and loopback listeners. On Windows the cancellation lab uses a control message and permissions are modeled. POSIX hosts use SIGTERM and also check a real directory mode change.

For Docker use `python -m pip install dockerfile-parse==2.0.1 PyYAML==6.0.5`, Node 26.7, npm 11.19 and Docker Compose 5.8.1 (plugin or standalone on PATH). Run `python tests/chapters.py --match "52??-devops-*.md"`. The host suite stages the files from each lesson manifest in an isolated folder, checks the Dockerfiles and resolves Compose configuration. It runs no container daemon. The optional engine exercises in these chapters need a disposable Linux container environment. In a temporary copy of course/examples/devops-planner generate the npm lock before the build, use the separate browser.py test against fresh data and follow the chapter's scoped cleanup instructions.

For integration testing refresh course dependencies with `npm ci --prefix course`. Use Python 3.12 with Playwright 1.66.1 and the same CHROME_BIN or Chromium setup as the browser projects. Run `python tests/chapters.py --match "53??-devops-*.md"`. The integration entry point builds the client and exercises a real temporary MongoDB 8.3.16 process, including stop, restart and record checks. The separate Testcontainers project uses @testcontainers/mongodb 12.2.4. Its default runs real MongoDB directly. Run `node main.mjs container` in an installed standalone copy only with a disposable local Docker environment. This optional run uses mongo:8.0.40.

For Continuous integration use the Docker host-check tools plus actionlint 1.7.12 on PATH. Run `python tests/chapters.py --match "54??-devops-*.md"`. Use Node.js 26.7.0 exactly for the matrix fixture. The embedded workflow examples live under course/examples, outside the repository workflow directory. Checks lint their YAML, run local fixture code and validate intended behavior. ShellCheck and Pyflakes integrations are disabled for portable actionlint runs. No hosted jobs or deployments run in this test. Generate and include the lock file before using the full planner project in a disposable practice repository.

For Kubernetes essentials add kubeconform 0.8.0 on PATH with access to the Kubernetes 1.35.0 schemas. Optionally point CADENCE_SCHEMA_CACHE to a writable schema cache outside the checkout. Use PyYAML 6.0.5, dockerfile-parse 2.0.1 and Node 26.7. Run `python tests/chapters.py --match "55??-devops-*.md"`. The checks validate built-in schemas, parse HTTPRoute separately and run local examples. For the independent cluster exercises use an isolated Linux container engine with kind 0.31.0 and kubectl 1.35.0. Create a fresh lab with `kind create cluster --name cadence-lab`, verify the context and remove only that lab afterward with `kind delete cluster --name cadence-lab`. The complete planner lab has a separate name and its own teardown. Live ingress and Gateway routing also need a suitable controller.

Kubernetes operations adds Helm 4.3.3 and kubectl 1.35.0 (Kustomize 5.7.1) on PATH. Run `python tests/chapters.py --match "56??-devops-*.md"`. Both renderers run locally without applying resources. The rollout lab uses an actual local Node listener with two candidate probe paths. Live tests require an isolated cluster and, depending on the lab, a storage provisioner, network policy enforcement, metrics API or suitable multi-node capacity. Treat all claims and lab data as disposable only in that environment.

Continuous delivery and infrastructure uses Terraform 1.14.3 on PATH, Git 2.46, actionlint 1.7.12, PyYAML 6.0.5, Node 26.7, the course npm install and MongoDB 8.3.16. Run `python tests/chapters.py --match "57??-devops-*.md"`. The drift test downloads hashicorp/local 2.9.1 and applies one local_file in its own fresh temporary directory, then inspects drift without applying the proposed repair. Terraform state, synthetic releases and Git history stay in temporary folders. There are no cloud resources or remote deployments.

Operations and reliability uses `python -m pip install opentelemetry-api==1.46.2 opentelemetry-sdk==1.46.2 playwright==1.66.1` with Python 3.12, the course npm install and Chrome as above. Put MongoDB Database Tools 100.20.1 (mongodump and mongorestore) on PATH. Run `python tests/chapters.py --match "58??-devops-*.md"`. The drills use temporary archives and disposable loopback MongoDB processes. The outage test starts an independent replacement, restores its tasks, checks two accounts and reports measured drill duration on standard error. No external telemetry backend is required.

For Data analysis read `course/examples/_shared/DICTIONARY.md`. Use Python 3.12 with `python -m pip install tzdata==2026.6` for portable time zone rules. For each lab copy the files named in `lesson.json` under `shared` from `course/examples/_shared` into a fresh copy of that lab and run `python check.py`. The chapter harness stages these automatically. To generate the seven synthetic study CSVs run `python activity.py` in the staged audit lab. Existing files with the same names there are overwritten. No accounts, network or real data required after dependency setup.

For the spreadsheet lessons run `python tests/chapters.py --match "60??-analysis-*.md"` for the independent calculations. On Windows, `pwsh -File tests/excel.ps1` uses PowerShell 7.5+, Python 3.12 and desktop Excel for Microsoft 365. It reads formulas directly from the lessons, tests a pivot and refresh scenarios in a disposable Excel instance and closes it without saving. Use a locale supporting English date format tokens. The Google Sheets walkthroughs require separate verification.

SQL for analysts uses SQLite 3.45.3 in Python 3.12 and in-memory STRICT tables. Run `python tests/chapters.py --match "61??-analysis-*.md"`. For individual lessons stage the manifest including `warehouse.py` and `report.sql`. SQLite 3.37+ supports the required syntax. The captured EXPLAIN QUERY PLAN output can differ on other versions even when the rows match.

For Python for analysts, use an isolated Python 3.12 environment with `python -m pip install nbformat==5.11.1 nbclient==0.11.0 ipykernel==7.4.0 numpy==2.5.4 pandas==3.1.2 pyarrow==27.0.0 tzdata==2026.6 matplotlib==3.11.2 seaborn==0.13.2`. Run `python tests/chapters.py --match "62??-analysis-*.md"`. The notebook exercise starts two temporary local python3 kernels. Keep the lab on the local machine with the synthetic inputs. No hosted notebook is needed. The plot exercise writes weekly.png in its lab directory. Its reviewed export is versioned as `course/examples/analysis-plot/result.png` for offline reading. Regenerate and compare it after changing the plotted data.

For Statistics and experiments add `python -m pip install scipy==1.18.1 numpy==2.5.4` in the analysis environment. Run `python tests/chapters.py --match "63??-analysis-*.md"`. The 4,000-account study in `trial.py` has fabricated, fixed margins, separate from the six learners in `study.py`. No study results describe real Cadence users.

Business intelligence uses the shared `bi.py` fixture and the existing Playwright 1.66.1 browser setup. Run `npm ci` in course for @microsoft/powerquery-parser 6.1.0 and then `python tests/chapters.py --match "64??-analysis-*.md"` at the root. The parser checks .pq syntax only. Power BI Desktop and Tableau Desktop build instructions are in the lessons. Native DAX, M execution, visuals, refresh and permissions need their respective tools. The final dashboard lab also builds a standalone offline HTML demo from the synthetic input.

Product and business metrics uses Python 3.12 and SQLite 3.45.3. Sessionization requires SQLite 3.38 or newer for unixepoch. Run `python tests/chapters.py --match "65??-analysis-*.md"` and `python tests/expansion.py` for the cohort retention note and Local caching regression. Money in business.py is integer USD cents. Attribution and forecast scenarios specify their own teaching assumptions.

For Analytics portfolio use the data analysis environment and `python tests/chapters.py --match "66??-analysis-*.md"`. The experiment review uses NumPy 2.5.4 and SciPy 1.18.1. Other labs use Python 3.12 with bundled SQLite 3.45.3. In a fresh copy of the usage study with its shared files, `python check.py` writes `study/weekly.csv`, `study/memo.txt` and a versioned snapshot. The final malformed version is an intentional hold test.

Product management begins with `python tests/chapters.py --match "67??-product-*.md"` using Python 3.12. The mock discovery records in resume.py and the policy in suggestion.py are local teaching fixtures. The lessons do not instrument the reader or modify real notes. Use the staged example files or copy the chapter examples into a fresh directory.

The final delivery module uses the same Python 3.12 environment and only the standard library. The shared `course/examples/_shared/release.py` evaluates a fictional study. Run `python tests/chapters.py --match "68??-product-*.md"` for these ten chapters or `python tests/chapters.py --match "*-product-*.md"` for all twenty. Run `python tests/expansion.py` to check that the final decision memo and a Local caching note survive a reload in the simulated reader.

To reconcile an entire library run, save standard output with `python tests/chapters.py > ../examples.log` and confirm a successful exit. Then run `python tests/study_audit.py ../examples.log`. The audit also accepts multiple non-overlapping logs, one per argument. It checks filenames, languages and multiplicity alongside rendered figure, formula and question counts. It cannot identify a stale run of an edited file. Keep logs tied to their tested revisions and rerun every changed example.

The complete-library test compares the reader with course/plan.txt and the generated checkpoint. It checks chapter IDs and order in every module at a 390 px viewport, including repeated titles across the two AI tracks. Use tests/locate.cjs for resolver checks during incremental editing.

### SDK examples

LangGraph examples use langgraph-checkpoint-sqlite 3.2.0 for a temporary file-backed checkpoint. Streaming exercises select the pinned SDK format explicitly. MCP uses a subprocess and a loopback listener with JSON and SSE response modes. The LangSmith exercise records traces locally without hosted export. The in-memory OpenTelemetry exercise needs its SDK enabled in the test process. The framework examples run locally on Python 3.12. The setup script installs the pinned packages listed in course/requirements-agents.txt, course/requirements-adk.txt, course/requirements-crew.txt and course/requirements-mcp.txt into separate virtual environments under .study-envs. This avoids incompatible provider dependencies. Existing installations can be selected by setting CADENCE_PYTHON_AGENTS, CADENCE_PYTHON_ADK, CADENCE_PYTHON_CREW or CADENCE_PYTHON_MCP to absolute Python executable paths. Keep these variables set for the example harness. For one lesson alone, install its listed dependencies in a fresh virtual environment. No provider keys are needed.

### Services and fixtures

The example test runs trusted repository code. The Communication, Caching, Messaging and Production dependencies were tested on Python 3.12. The Redis exercise uses fakeredis. The Memcached example uses an in-process model of conditional writes. Kafka uses librdkafka’s temporary mock broker on loopback. RabbitMQ routing uses Kombu’s in-memory transport. No hosted cache or broker is required.

Production examples use OAuthLib, PyJWT, cryptography, prometheus-client, OpenTelemetry SDK and PyYAML. Their checks use local fixtures, temporary keys and local HTTP. Docker and kubectl are optional for the additional deployment exercises. The harness does not build an image, apply a manifest or use real cloud services. Use SQLite with JSON functions for the HLD database examples. The test environment used sqlite3 with SQLite 3.45.3. HTTP, gRPC and WebSocket examples use temporary loopback ports. GraphQL runs a local query. These development dependencies are separate from the Android package.

### Runtimes and packaging

Use Python 3.12 for the pinned example environment with NumPy, PyTorch and jsonschema, g++ supporting C++17 and JDK 17 on PATH. Install Git 2.28+ and Bash with sort and uniq. On Windows put the Git for Windows bin folder before the WSL launcher on PATH. The ID-based Ragas exercise uses the pinned 0.4.4 API. Its compatibility imports emit deprecation warnings. The scores are computed locally without an API key.

The Generative AI Production exercises use Pydantic, FastAPI and HTTPX for local contract tests. The Projects exercises also use ReportLab and pypdf for a generated two-page handbook, Pillow for PNG regions, SQLite with FTS5 and RETURNING, and PyTorch for training. The optional Ollama adapter is separate from the offline tests. Vector search examples run locally with FAISS, Chroma, Qdrant and PGlite with pgvector. Use npm ci as shown above to install the database and its extension. Pinecone and Weaviate examples use local API fixtures with no external account. The 13 Agentic AI projects run on synthetic data, including a four-page document, read-only SQLite connections and an in-process MCP server.

### Browser and bundle checks

Browser checks require Python Playwright and CHROME_BIN pointing to Chrome. Set PYTHONUTF8=1 on Windows. The build regenerates chapters.js, CURRICULUM.md, CONTENT_PROGRESS.md, SOURCES.md and the checkpoint in MODEL_HANDOFF.md. Historical notes use the separate course/notes.py pipeline above. The portable handoff procedure in MODEL_HANDOFF.md uses course/handoff.py with a clean commit, the signed debug preview, ANDROID_HOME and build tools 34.0.0. Set CADENCE_BUILD_TOOLS if the installed build tools have a different version.
