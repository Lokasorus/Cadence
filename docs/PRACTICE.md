# Practice in Cadence 1.12

The assessment menu contains 18 fixed presets, Chapter mix, Custom test, Adaptive practice and Revision set. New short problems include select-all, numeric tolerance, output prediction and missing code. The three test builders use a 44-item short-question pool. A seed reproduces the selection with the same history and filters. A shortage blocks launch instead of duplicating questions. See the test record in each report.

The design lab accepts a text flow and draggable layout. Add one message or state transition per line, for example `Client -> Service | Create`. The capacity calculator derives rates and storage from six inputs. Only entered notes are evidence. Export design saves a JSON copy. The worksheet supports references to B2 through D3, basic arithmetic, ranges, SUM, AVERAGE, ROUND, COUNT, MIN and MAX.

## Control interview context

Open a completed interview, expand **Interview context history** and inspect the saved lines. **Remove saved context** deletes those notes and their source labels from that attempt. Later topic reviews stop attaching those notes. Responses, prior feedback and transcripts can contain the same details. Delete those separately as needed. Provider requests and exported reports cannot be recalled.

New DSA reviews look for correctness, proof, bounds and boundary cases. Low-level design checks interfaces, invariants, transitions and tests. Full-stack interviews include client behavior, release safety, observability and integration tests. The setup displays weights before the round. Saved reviews retain their original rows.

## Live AI interview

Open **Practice → Interview**, choose the role and round, then select **Start live AI interview**. Mira uses Gemini Live for a two-way audio conversation. Use the local tone and input meter before joining. Choose hands-free speech or hold the talk control with a pointer, Space or Enter. Release to send in push-to-talk mode. The room supports automatic speech detection, interrupting the interviewer, typed clarifications and a final candidate-question phase. You can share a checkpoint containing editor files, run output, diagram or worksheet. No editor content is automatically sent to the live interviewer on every keystroke. Blind mock excludes the target company and selected background. To personalize the interview, paste text or select an unlocked text PDF, Markdown or UTF-8 file of up to 4 MB. The device extracts up to eight pages and shows up to 30,000 characters. Select and edit up to 1,600 characters before joining. Scanned images require separate transcription.

Choose Correct transcript to replace your last response in the current phase. Hands-free input stays muted until you unmute. Google receives the correction, and the earlier transmission cannot be undone. Use Ask my questions for closing Q&A. A dropped connection can retry twice with a provider resumption handle in memory. Switching away disconnects audio. Practice allows pausing. Simulation time continues.

Supply a Gemini key only in the join dialog. Cadence requests a single-use token, then connects directly to Google. Audio is not written to disk by the call client. Text is retained with the local attempt. Provider processing and any charges depend on the account. A disconnected session can be rejoined with recent transcript excerpts or continued as text. The room is unavailable for imported company prompts. Review uses a separate explicit action and OpenRouter settings. Do not enter restricted content. The local profile controls report export and deletion.

### Optional interview feedback

The setup shows weights before starting. After submission choose Review whole interview to inspect the evidence before sending it to the configured OpenRouter model. The report samples up to five recent records per topic within a 15,500-character request. Questions, submitted answers, changed lines, worksheet or diagram text and available test fractions may be sent. Long material can be truncated. Closing Q&A, unsent live drafts and imported company tasks are excluded. Check for personal information in any excerpt.

The evaluator uses 0 for demonstrably wrong, 1 for a major gap, 2 for partial, 3 for correct and 4 for independent transferable reasoning. An unobserved skill has no effect. A citation must match a candidate record. The preview shows a weighted score only with at least 60% of the original weights, three observed dimensions and two distinct records with different text. Divide weighted points by four times the observed weight, then convert to a percentage. This is a practice estimate. The model can misinterpret genuine quotes. Objective test scores remain separate.

Remove review keeps answers. Delete live transcript clears local captions, corrections and related AI feedback. It leaves written answers, tests, exports and any data already shared with providers intact. Review dates default to 1, 3, 7 and 14 days after submission. Edit retry dates accepts four increasing whole days up to 365.

Protocol references include [Gemini Live WebSockets](https://ai.google.dev/gemini-api/docs/live-api/get-started-websocket), [audio controls](https://ai.google.dev/gemini-api/docs/live-guide), [tool calls](https://ai.google.dev/gemini-api/docs/live-tools) and [single-use tokens](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens).

## Text interviews

1. Open **Practice → Interview**. Pick a role or describe a round, for example “45 minutes, DSA and project, intern”. Check the proposed plan. The parser recognizes a limited vocabulary. Add only project details you want to discuss. Leave context empty for a blind drill.
2. Choose **Practice** for pauses and hints or **Simulation** for a continuous timer. Type or use optional dictation. Recognition may use the device speech provider.
3. Optional **Set up AI** opens Cadence's OpenRouter settings. Enable AI explicitly. Provider usage can incur charges. Context, question, reply and selected work go to the configured provider. The default guided drill uses local rules and a follow-up per objective. AI probes and evaluator output are validated separately. Invalid output falls back to the guided drill or self-review.
4. Run an example, explain it, send your answer, then address the follow-up. Finish to see tests, explanations, cited evaluations when available, self-rating, retry, applicable variants and chapter links. Export the report before clearing local storage. Reports can contain personal text and code. Review dates follow days 1, 3, 7 and 14.
5. For a longer session choose **Plan rounds**. Arrange the loop, then start its indicated round. Assessments and interviews use their respective settings. Return to the loop from the report. Reports survive closing the plan. Each profile has one current loop and one active attempt per device.

## Coverage

| Track | Practical evidence in this preview | Important gap |
|---|---|---|
| SDE | JavaScript, project discussion, design, database behavior, ownership | Pasted excerpts only, no file parser |
| DSA and CP | Repeated events, sliding windows, graph traversal, alternate tasks and custom arguments | Desktop companion supports stdin, Python, C++ and Java on selected tasks. Contest coverage is partial. |
| CS core | Transaction races, network latency, bounded queues, 10 objective items | More incident variants and graded traces needed |
| System design | Notification service, feeds, booking model and text-to-flow preview | Draggable nodes and labeled paths. Sequence and state previews, interface notes, capacity estimates and JSON design export. |
| LLD and machine coding | Booking state and order retry exercise | No multi-language class runner |
| Full stack and DevOps | Two editable debugging projects, UI state and migration discussion | Bounded project commands, no live application server or CI |
| Data Analyst | SQL result fixtures, cleaning, conversion comparison and decision memo | Limited cell formulas and charts. No general workbook or pandas. |
| Product Manager | Activation lift, guardrails, prioritization, launch and stakeholder response | Written reasoning needs self-review or optional interview feedback |
| AI Engineer | JavaScript split leakage exercise, ML evaluation, RAG, agent and deployment questions | Python leakage project available. Production model lab pending. |
| HR and behavioral | Ownership, disagreement and learning with follow-ups | No hiring prediction or automated personality score |
| Mixed interview | Engineering, analytics, product, AI and behavioral topics | No weighted cross-round calibration |

The authoring bank has 101 items, including 20 single choice and 17 executable tasks. Variants and reused items do not increase coverage. Library drill and Chapter mix parse 2,937 Q&A pairs from 979 chapters. Some prompts require their linked chapter for context. The 354 archived readings remain separate. Text-only evaluations without enough observed evidence stay pending. The preview uses item weights and reviewed points. Whole-interview weights and evidence rules are described above. Calibration against real interviews is still pending.

| Assessment | Standard minutes | Items |
|---|---:|---:|
| SDE | 90 | 23 |
| DSA and CP | 105 | 3 |
| Development | 75 | 4 |
| Data Analyst | 75 | 5 |
| Product Manager | 75 | 6 |
| AI Engineer | 90 | 4 |
| Mixed campus | 100 | 22 |
| Developer sprint | 60 | 2 |
| Aptitude | 15 | 10 |
| CP lab | 75 | 3 |
| AI pipeline | 75 | 3 |
| Checkout incident | 45 | 1 |
| Analyst practical | 40 | 2 |
| Product practical | 40 | 2 |
| AI practical | 40 | 2 |

Chapter mix adds a configurable additional option. Each option has a separate, unscored practice question. Select Try a sample question to check a response without creating an attempt, starting a timer or sending data. These 22 examples are excluded from the authored bank counts. Scoring and timing rules reflect the selected negative marking and section settings. During a test use Next unanswered and Next flagged within the open sections. The report shows reviewed points and pending responses by section. A negative section contribution reduces the overall score, which is floored at zero. Timed presets can lock sections automatically. The default uses a shared deadline. Presets total 100 points. Optional negative marks deduct a quarter of an incorrect MCQ's weight. Open responses have explicit review status. The worker runs JavaScript in QuickJS and SQL in a fresh SQLite database with an outer timeout. The [desktop companion](../runner/README.md) adds independent checks and isolated compiler runs. Client-side tests remain inspectable. Treat results as personal practice. Only the limited project console commands are supported. No host shell is exposed.

The practical assessments use two independent data sets per track. Four numeric measures per case contribute equal partial credit. Reports retain submitted values and show the expected figures after submission. The narrative recommendation is reviewed separately. The AI cases distinguish marginal rates from overlap bounds. The product cases use different support guardrail outcomes. Ledger cases include repeated amounts, item counts and refunds.

Checkout incident has six behavior groups at 15% each and a separate regression check worth 10%. Run the sample to see the lost response, use `find submit` to search, edit orders.py and check.py, then run checks. Removing a test cannot disable the independent cases. The companion requires a recent local release.

## Data and recovery

Android stores active, history, company and loop files separately by profile. Browser storage is also profile-specific. The existing cloud journal does not include these files. The new optional server timer stores the deadline and an immutable summary with label, question counts and score. It can flag late delivery. Local review edits do not rewrite a receipt. Remove summaries separately in History. Raw transcripts, projects and private packs stay out of the sync endpoint. Open History after disconnecting to check for pending summaries. A timed attempt falls back to a device clock if the initial connection fails.

## Owner-only processing

Use Windows, English OCR, Python 3.12, Pillow, pillow-heif, PyMuPDF and the Python WinRT packages for OCR, imaging, streams, foundation and globalization. Use the local appendix on the original computer. Keep the index, OCR database, source paths and output outside both source trees. For an existing checkpoint, prefer its saved database and regenerate into a fresh output folder. The importer recalculates source hashes and skips processed hashes. The source index must refer to a trusted folder. No imported file is executed.

```sh
python course/extract_company.py ../private/Cadence-company-sources.private.json ../private/checkpoint
python course/company_packs.py ../private/checkpoint ../private/review
python course/audit_company.py ../private/review
python course/review_company.py ../private/review
```

Open `Review-audited.private.html` locally. The similarity review compares overlapping three-word phrases without automatic merging. Earlier browser decisions may be tied to the previous file, so keep the original page and export those decisions separately. Inspect the original before approving any text. Check names, private details, attribution, overlapping screenshots, symbols, bounds and answer leakage. Exclude active or restricted assessments. Export reviewed prompts frequently. Browser decisions are tied to local storage. Use **Practice → Companies → Import pack** with the exported JSON. Raw company packs are also supported as drafts. Review is required for practice. Retained corrections take precedence on reimport. Filter by company, topic and progress, bookmark, take notes, mark solved, start an interview or assemble a timed set of up to five reviewed items. Attempted and due filters depend on local history.

Folder names and OCR do not verify employers. The importer deduplicates exact files and matching normalized segments. Similar images, split questions, employer ambiguity, and corrections to labels or formulas require review. Full metadata filters, rights verification and approved-item sync remain outstanding. Keep private materials and exported reports out of version control and third-party services.
