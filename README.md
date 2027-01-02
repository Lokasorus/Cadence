# Cadence Interviews 1.12

[Install the Android release](https://github.com/Lokasorus/Cadence/releases/tag/v1.12) · [Open Practice](https://cadence-interviews.onwardflea256.chatgpt.site/#practice) · [Model handoff](MODEL_HANDOFF.md) · [Validation](VALIDATION_REPORT.md)

The Android project lives at the repository root. The matching deployed website is in [web](web/) and the optional local coding service is in [runner](runner/). Source downloads include all three. The signing key, virtual machine images, local practice data and private company collection are excluded.


## Cadence 1.12 · [Interview practice](https://cadence-interviews.onwardflea256.chatgpt.site/#practice)

Choose **Practice → Interview → Start live AI interview**. Try the local microphone check and choose hands-free or push-to-talk. Allow audio and supply a Gemini key inside the join dialog. Try the [desktop companion](runner/README.md) for Python 3, Java 17 and C++17. [Coverage](docs/PRACTICE.md) and [validation](VALIDATION_REPORT.md) distinguish local, simulated and outstanding tests. The Interviews app connects to the separate public interview site. Original web version 5 remains unchanged.

A tablet-first planner, coding revision library and study notebook for Android 10 or newer. Cadence runs locally, with a Java Android host and a bundled HTML, CSS and JavaScript interface. The APK contains no account identifiers, programming history, repository snapshots or API tokens. Use a current Android System WebView.

## Cadence 1.7 study preview

Open **Practice** for an interview, a multi-round hiring loop, a timed assessment, private question packs or recent reports. Start in text mode without a provider. Voice and OpenRouter are optional. See [Practice](docs/PRACTICE.md) for supported languages, privacy and limitations. The existing hosted website remains at version 5 pending owner access.

## Cadence Plus 1.6

[Open Cadence in your browser](https://cadence-study-labs.ceruleanray128.chatgpt.site). Both editions include 979 chapters and optional cross-device progress.

### Historical migration from Cadence Labs to 1.5

The original 1.4 signing key was unavailable. The 1.5 installer uses a different application ID and signing certificate so the two apps can stay installed together. Keep 1.4 installed.

1. In Cadence Labs 1.4 choose **Accounts → Save backup**. Keep this unencrypted journal private.
2. Install Cadence-1.5.apk and launch **Cadence Plus**. Before creating new entries or signing in, use **Accounts → Restore backup** and select that file. A restore replaces the receiving journal.
3. Check your tasks, notes and progress. Reconnect accounts and reimport local PDFs as needed. Books, reader state, tokens and cached files are outside the manual transfer. Keep the old installation for anything you still need.

### Study library preview

Open CS core, Low-level design, System design, AI studio, MERN full stack, DevOps and testing, Data analysis or Product management from the sidebar or Study map. Use the module selector to narrow a subject or change the scope to search all subjects. The chapter list, outline and reading controls collapse on small screens. Revision and Interview questions show selected sections without a quiz. Code runs in the development environment described in each chapter. The reader works offline.

The [study library](CURRICULUM.md) now has **979 of 979 chapters**. All 679 original chapters across 38 modules remain available. The [SDE expansion](SDE_EXPANSION_PROMPT.md) adds 300 chapters in 30 modules across four tracks. The combined library contains 1,139 diagrams, 143 displayed formulas and 2,937 answered interview questions. The 354 archived readings remain available separately.

| Track | Chapters | Coverage |
|---|---:|---|
| CS core | 131 | Operating systems, DBMS, networks, OOP and architecture |
| Low-level design | 94 | Object modeling, SOLID, UML, patterns and machine coding |
| High-level design | 161 | Fundamentals, communications, databases, caching, messaging, distributed systems, production and case studies |
| Generative AI | 152 | Math, ML, NLP, language models, prompting, vector search, RAG, optimization, production and ten projects |
| Agentic AI | 141 | Tools, memory, patterns, frameworks, LangGraph, MCP, multi-agent systems, production and thirteen projects |
| MERN full stack | 120 | Web and frontend foundations, JavaScript fundamentals, Browser programming, TypeScript and tooling, React fundamentals, Advanced React, Node.js backend, Express and API design, MongoDB and Mongoose, Identity and production backend, Full stack integration, MERN testing and projects |
| DevOps and testing | 80 | Systems for developers, Docker, Integration testing, Continuous integration, Kubernetes essentials, Kubernetes operations, Continuous delivery and infrastructure, Operations and reliability |
| Data analysis | 80 | Analytical thinking, Excel and Google Sheets, SQL for analysts, Python for analysts, Statistics and experiments, Business intelligence, Product and business metrics, Analytics portfolio |
| Product management | 20 | Product discovery and prioritization, Delivery and product decisions |

Find a topic in the [chapter index](CONTENT_PROGRESS.md), check its [references](SOURCES.md), or inspect the [validation report](VALIDATION_REPORT.md). The [model handoff](MODEL_HANDOFF.md) explains how to maintain the content and produce the preview bundle. The code samples use offline fixtures or local services, including CPU training, SQLite, PostgreSQL via PGlite and local MCP transports.

[Setup](SETUP.md) covers the optional side-by-side Android preview and how to rebuild the content. The web source is packaged separately in the 1.6 handoff.

### Device sync

1. Back up your journal before linking devices. Open [Accounts](https://cadence-study-labs.ceruleanray128.chatgpt.site/#account) or Today in a personal browser and choose **Sign in with ChatGPT**. **Link coding profile** is a separate import action. You can use the planner locally as a guest. After signing in, choose **Merge guest progress** to bring in that browser's previous local journal.
2. In web Accounts choose **Link Android**. On the phone open Accounts, paste the single-use code within five minutes and tap **Link and sync**. This merges your local progress. A linked Android journal stays bound to its first account, including after sign-out. Use **Devices and connected tools** on the web to revoke access.
3. Change a problem mark on one device and check it on the other with **Sync now**. Sync also runs after changes, on return and periodically while open. Keep both devices online for the first merge. On a simultaneous edit to one field the server value wins. **Export recovery** saves the pre-conflict local copy. Keep private backups before switching versions. Old Nextcloud files are untouched and are not imported automatically.

The journal covers study progress, notes, tasks, DSA marks, reminders, brief preferences and saved sessions. Local books, code caches, profile connections and credentials stay on each device. Signed-in journals are stored on the service with per-user access and gzip compression. They have no end-to-end encryption. Keep the journal under 10 MiB raw and 1.8 MB compressed. Signing out leaves data on the device.

### Practice and daily planning

- Open **DSA sheet** for [Fraz's three lists](docs/FRAZ.md). The 1,634 problem placements represent 1,153 distinct problems. Of these, 1,025 link to LeetCode. The rest use the available sources. Search by topic, complete a problem or flag it for review. Marks carry across repeats. USACO Guide, CP31, CSES and Devhints open externally.
- **Contests** refreshes while open and retains the last schedule for offline viewing. Follow an organizer link to register. Use **Remind me** and allow Android notifications or import the downloaded calendar event. Check the organizer for changes. Android alerts can be delayed by power management.
- In **Morning brief → Personalize** set a city and reminder time. Review today's tasks, unfinished work, due problems, deadlines, interviews, important email, GitHub activity, learning goals, local weather and renewals. Add entries manually, connect a GitHub profile or opt into [Google and VS Code connections](https://cadence-study-labs.ceruleanray128.chatgpt.site/connections.html). Weather uses Open-Meteo. The daily reminder opens the brief.
- Save a session with project, branch, files, tabs, tasks, notes and next steps. In a trusted local VS Code workspace use **Cadence: Finish session** for a deliberate checkpoint. Idle and shutdown capture is best effort. The extension reads editor tabs in the first workspace folder. Add browser links manually.

### Curriculum and sources

For all 979 chapters see [CURRICULUM.md](CURRICULUM.md) and [SOURCES.md](SOURCES.md). [Coverage.csv](Coverage.csv) documents the earlier activity and video archive. This is an original set of study companions aligned to publicly listed topics. Each chapter lists its references and review date. It does not include video transcripts or a mirror of the instructors’ notes. Topic coverage follows the available playlist entries and does not guarantee every spoken aside. Use the video and reference links for deeper discussion and future API changes.

- [Coder Army playlist](https://www.youtube.com/playlist?list=PLQEaRBV9gAFvzp6XhcNFpk1WdOcyVo9qT) and [LLD course repository](https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb)
- [CampusX LangChain](https://www.youtube.com/playlist?list=PLKnIA16_RmvaTbihpo4MtzVm4XOQa0ER0), [DSwithBappy playlist](https://www.youtube.com/playlist?list=PLkz_y24mlSJZ9SFlc9O4Q4Grli5SQDbrB) and [course repository](https://github.com/entbappy/Complete-Agentic-AI-Course)
- [LangChain agents](https://docs.langchain.com/oss/python/langchain/agents), [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [Hugging Face LLM course](https://huggingface.co/learn/llm-course/chapter1/1), [PEFT](https://huggingface.co/docs/peft/main/en/conceptual_guides/lora) and [DPO](https://huggingface.co/docs/trl/main/en/dpo_trainer)
- [Operating Systems Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/), [SQLBolt](https://sqlbolt.com/), [Kurose and Ross interactive problems](https://gaia.cs.umass.edu/kurose_ross/interactive/), [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines) and [GeeksforGeeks computer architecture](https://www.geeksforgeeks.org/computer-organization-architecture/computer-organization-and-architecture-tutorials/)

### Reproduce archive and merge checks

For the new chapter library follow [SETUP.md](SETUP.md). These commands apply to the legacy archive and journal tests. The C++ generator requires g++ and clang-format. The Python packer checks Python example syntax. Prettier formatting makes the displayed JavaScript easier to read. Browser tests require Playwright with a Chromium binary. The merge test uses a JDK and org.json. It exercises simulated local and remote snapshots. A real ChatGPT sign-in and a physical Android device are still required to verify end-to-end sync.

```sh
python3 course/compile.py
python3 course/pack.py
npx prettier --write app/src/main/assets/units.js
CHROME_BIN=/path/to/chrome python3 tests/workshop.py
mkdir -p build/tests
javac -cp json.jar -d build/tests app/src/main/java/app/cadence/JournalMerge.java tests/MergeTest.java
java -cp build/tests:json.jar app.cadence.MergeTest
```


### System design archive

The Archive collection includes the 100 historical design topics, five worked systems and eleven interview transcripts. The first 35 topics include the original longer chapters, code files, diagrams and question explanations. The numerical examples illustrate assumptions rather than measured performance. Original sources and licensing are available below and through Credits.

### Credits and reproducibility

The study chapters, source examples, illustrations, questions and cards are adapted from [Mannie's System Design Mastery](https://github.com/mannietech15/system-design-mastery/tree/1c4ff32cf813f9cdf88d225e26ee926a736932f5). See MASTERY-LICENSE.txt and the in-app license. A bundled offline snapshot is included. To regenerate it from an extracted checkout use Python with markdown-it-py installed and run `python3 pack.py /path/to/system-design-mastery`. The generator parses the question data without running the downloaded Python. Static upstream links are rendered as text. 

The original simulations and scenario exercises drew on topics covered by [Sam Rose](https://samwho.dev/), [Bugpit](https://www.bugpit.dev/learn) and [Server Survival](https://github.com/pshenok/server-survival). They are original exercises. The third-party sites, games and video playlists are not mirrored.

Run `CHROME_BIN=/path/to/chrome python3 tests/labs.py` from this directory with Python Playwright installed. These checks use a simulated device bridge and cover the numerical models, sample simulator solutions, diagram decoding, navigation, screen widths and journal writes. Device testing is still needed for Android-specific behavior.


### Today and Study map

Spin the companion on the Today card by dragging it. Change the palette or enable reduced motion with the palette button. Choose Goals, Reviews or Focus to explore a week of activity. Select a day to open the planner. Schedule tasks, complete habits and use the focus timer to earn XP. Tap the streak to review milestones. Open Planner for the 12-week activity map. The Study map connects related items using local text matches. Move nodes and open the associated material to study it. Use matches as suggestions.

### Optional AI chat

1. In **Web notes → AI setup** tap **Get free key**. Sign in to [OpenRouter](https://openrouter.ai/settings/keys), choose **Create Key**, name it Cadence and copy the new key.
2. Return to **AI setup → Add key**. Paste it into the masked Android dialog, tap **Save key**, then **Test connection**. Enter your key only in that dialog. The test sends a short request without study material.
3. Start with GLM 5.3 Free. You can select Gemma 4 31B or Auto (free) when a model is unavailable. Free capacity varies. There is no paid route or model download. To disconnect, remove the key in AI setup. To invalidate it, revoke it in OpenRouter.
4. **AI chat** sends a question and up to four previous exchanges in this session. **Save as note** keeps a reply in your journal. Open a note and choose **Ask AI** to study it again. Unsaved chats are temporary. **New chat** clears the current conversation.
5. **Web + AI** first fetches a topic or HTTPS article. Expand the preview to review the exact passages. **Send to AI** asks for notes based on those passages and saves a successful response with the original source link. **Excerpts** works without a key.
6. **Ask about solution**, **Ask about architecture** and **Ask about this file** open a draft in Web notes. Tap the attachment title to check the text before you send. Architecture uses excerpts from up to five files in the suggested reading order. The text limit for attachments is 16,000 characters. Press **Remove attachment** before the first send to leave it out. Start a new chat to clear previous exchanges.

Using AI sends the request and attached material to OpenRouter and a model provider. Check their data policies before using confidential material. The API key is encrypted using Android Keystore and excluded from the journal, WebView and exports. Never put keys in the prompt. Model answers can contain mistakes. Verify them using the original source. Syncing, local code analysis, the reader and planner use no AI requests.

### Automatically inferred approaches

**Problems** shows an approach based on available source from any of the five practice platforms. The app runs local rules during indexing and again after a source change. Open a problem to see how and why the detected strategy works. **Evidence in your solution** shows the relevant lines. A partial analysis means only individual operations were recognised. Inferred approaches can be wrong. Your own notes remain separate.

A public profile often has only the title and result. **Needs code** lists entries with no usable solution. Connect a GitHub repository containing your solutions, import accepted JSON with a code field or select a text file in the problem editor (up to 256 KiB). The editor previews the new approach before saving. Clearing the local override falls back to imported code. Automatic analysis runs on device. Only a separate chat request shares code with AI. The first 80,000 characters and up to 500 characters per line are considered.

LeetHub folders work directly. Cadence also looks for unambiguous matches against indexed solves in programming repositories. For example, use Codeforces/1234A.cpp, AtCoder/abc098/b.py, CodeChef/TEST.java, GFG/array-rotate/main.cpp or LeetCode/0001-two-sum/solution.cpp. Names must correspond to the synced problem. Multiple matches may need a file override. A filename alone cannot establish who wrote a solution or whether it was accepted.

### Web notes

Type “Make 5 points on virtual memory” or paste a public HTTPS article. Press the arrow. Topic searches send the topic to English Wikipedia and take the first result. For an article link Cadence contacts the site directly. It groups up to ten short passages by heading and saves them with the request, source URL and date. Check the attribution, pin, edit, copy with source, search or delete. **Explore in Web notes** fills in the topic from a problem and lets you edit before sending. This describes the Excerpts tab. Choose Web + AI to generate a summary from the passages.

Use public sources only. Avoid private links, credentials and secrets. Large pages over 4 MiB, paywalls, script-rendered pages, blocks, unsupported encodings or network limits can prevent a useful result. Imported passages are plain text. Verify the source before relying on them.

### Bookshelf

Tap **Add PDF** and choose an unlocked PDF of up to 512 MiB. Cadence makes a local copy, so the original can move. Identical files reuse the existing record. Open a cover, use the page slider, swipe at fit zoom or tap either edge. A tap in the middle hides controls. Pinch, pan, double-tap, tap the page number to jump or star a page. **Bookmarks** lists saved pages. Returning to a book restores its page, zoom and relative viewport. The dashboard opens the most recently used unfinished book.

Use the pencil beside a book to rename it, mark it finished, move it back to Reading or remove its local copy. Removing it also clears its position and bookmarks. Keep the originals. Uninstalling or clearing app storage deletes local copies, reading progress and bookmarks. Journal JSON backups include web notes and exclude PDFs and reading data.

## Getting started

1. Install the APK. If Android asks, allow installs from the file manager you used. You can remove that permission after installation.
2. In **Accounts → Add account**, choose a site and enter your username, without the URL. Each account refreshes separately. A connected account displays its last refresh, progress or error.
3. Add GitHub to index personal repositories and link matching LeetHub code. Your first refresh may transfer large archives. Use Wi-Fi for large projects.
4. In **Problems**, use **Import** or **Accounts → Import history** to add older accepted submissions. Review a problem, reveal the explanation and save your own approach. The **Again**, **Good** and **Easy** ratings schedule the next review. New reviews start at 1, 3 or 7 days. Later intervals extend up to 120 days.
5. In **Planner**, select a date, then Day, Month or Year. A target of 1 creates a checkbox. A larger target enables plus and minus controls. The check button completes or resets the whole target. Habit counts reset daily. **Stop repeating** preserves earlier dates. Deleting a goal removes its previous counts. The two editable starter habits have no prescribed quantities.
6. **CS core** includes operating systems, DBMS, OOP and networking. **System design** offers architecture chapters and worked cases. **Low-level design** covers object relationships, patterns and coding exercises. **AI studio** has GenAI and agentic AI tracks, editable course links and per-video notes. The CampusX track starts at 21 videos. The agentic AI track starts at 51 and opens a DS with Bappy search until you save the precise YouTube playlist. Progress is marked manually. No YouTube account access is needed.

## Sources and sync scope

For coding profiles, Cadence requests a persisted network job at 24-hour intervals and checks for overdue syncs on launch. Android may defer jobs when offline, in battery saver or after force-stop. Open Accounts to force a refresh. The app does not run a permanent background service. Usernames identify public profiles and are not proof of ownership.

| Source | Available data and limitations |
| --- | --- |
| LeetCode | A public GraphQL feed supplies up to 20 recent accepted submissions per refresh plus the reported total. More than 20 between refreshes can leave gaps. Older problems require import or a corresponding GitHub folder. |
| Codeforces | Accepted problems, tags, ratings and statement links from user.status. No source scraping. |
| AtCoder | Accepted task IDs and links from the third-party AtCoder Problems feed. Updates may lag. |
| CodeChef | Reads visible problem names in the public profile’s solved section. Missing links lead to the profile. Repeated titles can merge and the reported total can differ. |
| GeeksforGeeks | Public practice profile endpoint, including difficulty where supplied. Formats can change. |
| GitHub | Repositories owned by the connected user on the default branch, plus a list of starred repositories. Stars are links for reading and annotation. They are not downloaded as owned projects. Forks count if owned by the user. |

Public endpoints can block, throttle, return empty results or change format. Check the reported totals against indexed rows. Personal notes stay independent of refreshes. Titles with no published source do not acquire invented solutions. Code analysis uses heuristics. Topic hints for records without source are labelled separately.

### Import older solutions

For LeetCode, open https://leetcode.com/api/problems/all/ in a browser signed into your own account. If available, save the JSON response as a file. The importer reads stat_status_pairs and keeps entries with status ac. No browser cookies need to be shared. A file containing an array of accepted solutions is also supported. Choose only files you trust, keep them under 10 MB and avoid including secrets.

```json
[
  {
    "site": "LeetCode",
    "slug": "two-sum",
    "title": "Two Sum",
    "url": "https://leetcode.com/problems/two-sum/",
    "difficulty": "Easy",
    "tags": "hash map, array",
    "code": "",
    "intuition": "Check whether the required complement occurs before this index."
  }
]
```

Use the same platform and slug to merge entries. Codeforces uses contest ID, hyphen and problem index. AtCoder uses the task ID. A GitHub LeetHub folder is evidence of a saved problem, not a verified accepted submission. The app lists these together for study. A formatted solution file provides code when recognized.

## Code guides

GitHub sync indexes readable source and documentation, extracts notebook cell inputs and records detected patterns with line references. Open **Repositories → Read notes** to generate a reading order, candidate imports, responsibilities, declarations, syntax explanations and searchable matching lines. Follow an import and inspect the source before relying on an inference. These are local rules and text retrieval. The local guide works without an AI key. You can separately ask a model about selected excerpts. Dynamic imports, aliases, duplicate filenames and framework conventions can defeat static analysis. Notebook references count extracted cell lines. Generated notes do not establish that the code works.

Use **Organize** to tag repositories or stars with a study track. Names matching common topics such as LangChain and system design appear automatically. You can assign a different track manually.

The repository indexer skips some vendor, hidden, binary, generated and sensitive files. It does not execute repository code. It does not ingest PDF documents or notebook outputs. Size guards include a reported repository size over 100,000 KB, 180 MiB expanded archive, 2,000 files, roughly 5 million stored characters per repository, 600 KB per input file and 80,000 retained characters per file. A guide indicates truncated or skipped source files. Large archives may fail to index. The solution extractor recognizes common numbered LeetHub paths. Other folder conventions may require a manual import.

## Privacy and recovery

The journal stays local unless you enable account sync or export it. Optional chat uses the external provider described above. There is no advertising or analytics SDK. Cadence contacts selected providers and downloads GitHub archives to local app storage. A public profile needs no password. Optional private GitHub access takes a fine-grained token scoped to selected repositories with read-only Contents and Metadata. It is encrypted via Android Keystore. Use **Change token** with a blank field to remove the token. Disconnect the account to remove its local cache. Revoke the token on GitHub to invalidate it. Cached source and journal data use ordinary app-private storage. Sensitive-line filtering is incomplete by design. Avoid indexing repositories containing secrets.

**Accounts → Save backup** exports personal notes, imported code, reviews, tasks, reflections, course progress and track assignments as unencrypted JSON. It excludes tokens, linked handles and downloaded caches. Protect the backup as you would your own code. Restore replaces the journal after confirmation. Reconnect profiles to fetch remote data. Export before uninstalling, clearing storage or installing a build signed with a different key.

## Development

Open this project in Android Studio with JDK 17 and SDK 35. Run `./gradlew assembleDebug` on macOS or Linux or `gradlew.bat assembleDebug` on Windows. The wrapper uses Gradle 8.9. Output is in `app/build/outputs/apk/debug/`. A self-built APK cannot upgrade the personal build without its signing key. That key is intentionally excluded.

The supplied APK reuses the unchanged native DEX and resources from the saved 1.4 release with updated package, label, version, and web assets. It targets API 35 and requires API 29. Package app.cadence.plus has version code 6. The release uses APK Signature Scheme v2. The signature, content digest, resource alignment, package identifiers and lesson assets were checked offline. Physical Android installation remains untested. The app uses Android, WebView and jsoup 1.21.2 (MIT license in app/src/main/assets/jsoup-license.txt).

- Reader.java, Shelf.java and the isolated Pages service manage PDF viewing and progress. WebNotes.java retrieves and parses web sources. desk.js renders the dashboard, shelf and note interface. intuition.js performs code analysis.
- Tutor.java and chat.js implement the optional OpenRouter client. The offline tests use simulated replies. pulse.js and motion.css contain the tablet interactions. art/orbit.py builds the companion frames in Blender.
- Main.java exposes a small bridge between packaged local content and native storage, Android’s document picker, external browser and account controls.
- Daily.java schedules refreshes, manages the encrypted token and serializes downloads.
- Profiles.java implements the public clients and archive reader.
- app.js handles date logic and the journal. code.js covers accounts, import and spaced review. repo.js builds source guides. learn.js holds archived short readings and the course tracker. workshop.js renders new and archived chapters.
- tests/ArchiveTest.java runs an offline repository fixture. tests/SyncTest.java accepts platform and username arguments such as LeetCode~YOUR_HANDLE. Use a desktop JDK with org.json 20240303 on its classpath. Network tests save snapshots locally.

```sh
mkdir -p build/tests
javac -cp json.jar:jsoup-1.21.2.jar -d build/tests app/src/main/java/app/cadence/{Profiles,WebNotes,Tutor,JournalMerge}.java tests/*.java
java -cp build/tests:json.jar app.cadence.ArchiveTest
java -cp build/tests:json.jar:jsoup-1.21.2.jar app.cadence.WebNotesTest
java -cp build/tests:json.jar app.cadence.TutorTest
node tests/intuition.test.cjs
# Requires Python with Playwright and CHROME_BIN set to a Chromium executable
python3 tests/chat.py
python3 tests/interaction.py
```

DM Sans is bundled under the SIL Open Font License in app/src/main/assets/Font-License.txt. The Gradle wrapper is distributed under the Apache 2.0 license.

## Developer documentation

[Setup](SETUP.md) · [Model handoff](MODEL_HANDOFF.md) · [Developer handoff](HANDOFF.md) · [Changelog](CHANGELOG.md)
