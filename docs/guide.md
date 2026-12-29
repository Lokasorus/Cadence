# User guide

[Overview](../README.md) · [Architecture](architecture.md)

## Setup

Install a signed APK. For an in-place update, use a newer version signed by the same key. Keep the existing app installed to retain its data. You can first export the journal through **Accounts → Save backup**. PDF files and reading positions are separate from that backup.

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
6. **CS core** includes operating systems, DBMS, OOP and networking. **System design** combines a capacity experiment, worked examples and relevant GitHub stars. **AI studio** has GenAI and agentic AI tracks, editable course links and per-video notes. The CampusX track starts at 21 videos. The agentic AI track starts at 51 and opens a DS with Bappy search until you save the precise YouTube playlist. Progress is marked manually. No YouTube account access is needed.

## Sources and sync scope

Cadence requests a persisted network job at 24-hour intervals and checks for overdue syncs on launch. Android may defer jobs when offline, in battery saver or after force-stop. Open Accounts to force a refresh. The app does not run a permanent background service. Usernames identify public profiles and are not proof of ownership.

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

The journal stays on this device. Optional chat uses the external provider described above. There is no advertising or analytics SDK. Cadence contacts selected providers and downloads GitHub archives to local app storage. A public profile needs no password. Optional private GitHub access takes a fine-grained token scoped to selected repositories with read-only Contents and Metadata. It is encrypted via Android Keystore. Use **Change token** with a blank field to remove the token. Disconnect the account to remove its local cache. Revoke the token on GitHub to invalidate it. Cached source and journal data use ordinary app-private storage. Sensitive-line filtering is incomplete by design. Avoid indexing repositories containing secrets.

**Accounts → Save backup** exports personal notes, imported code, reviews, tasks, reflections, course progress and track assignments as unencrypted JSON. It excludes tokens, linked handles and downloaded caches. Protect the backup as you would your own code. Restore replaces the journal after confirmation. Reconnect profiles to fetch remote data. Export before uninstalling, clearing storage or installing a build signed with a different key.
