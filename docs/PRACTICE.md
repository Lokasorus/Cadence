# Practice in Cadence 1.8

## Live AI interview

Open **Practice → Interview**, choose the role and round, then select **Start live AI interview**. Mira listens continuously during the call and speaks using Gemini Live audio. The room supports automatic speech detection, interrupting the interviewer, typed clarifications and a final candidate-question phase. You can share a checkpoint containing editor files, run output, diagram or worksheet. No editor content is automatically sent to the live interviewer on every keystroke. Leave context empty for a blind round or paste notes and select specific résumé lines. Check the selected context before joining. No PDF parsing is provided here.

Supply a Gemini key only in the join dialog. Cadence requests a single-use token, then connects directly to Google. Audio is not written to disk by the call client. Text is retained with the local attempt. Provider processing and any charges depend on the account. A disconnected session can be rejoined with recent transcript excerpts or continued as text. The room is unavailable for imported company prompts. Review uses a separate explicit action and OpenRouter settings. Do not enter restricted content. The local profile controls report export and deletion.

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
| System design | Notification service, feeds, booking model and text-to-flow preview | Draggable nodes and labeled paths. Separate state and sequence editors pending. |
| LLD and machine coding | Booking state and order retry exercise | No multi-language class runner |
| Full stack and DevOps | Two editable debugging projects, UI state and migration discussion | Bounded project commands, no live application server or CI |
| Data Analyst | SQL result fixtures, cleaning, conversion comparison and decision memo | Limited cell formulas and charts. No general workbook or pandas. |
| Product Manager | Activation lift, guardrails, prioritization, launch and stakeholder response | Written reasoning needs self-review or optional interview feedback |
| AI Engineer | JavaScript split leakage exercise, ML evaluation, RAG, agent and deployment questions | Python leakage project available. Production model lab pending. |
| HR and behavioral | Ownership, disagreement and learning with follow-ups | No hiring prediction or automated personality score |
| Mixed interview | Engineering, analytics, product, AI and behavioral topics | No weighted cross-round calibration |

The authoring bank has 70 items, including 20 multiple choice and 16 executable tasks. Variants and reused items do not increase coverage. Library drill and Chapter mix parse 2,937 Q&A pairs from 979 chapters. Some prompts require their linked chapter for context. The 354 archived readings remain separate. Text-only evaluations without enough observed evidence stay pending. The preview uses item weights and reviewed points. The full dimension model in the master prompt remains future work.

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

Chapter mix adds a configurable twelfth option. Timed presets can lock sections automatically. The default uses a shared deadline. Presets total 100 points. Optional negative marks deduct a quarter of an incorrect MCQ's weight. Open responses have explicit review status. The worker runs JavaScript in QuickJS and SQL in a fresh SQLite database with an outer timeout. The [desktop companion](../runner/README.md) adds independent checks and isolated compiler runs. Client-side tests remain inspectable. Treat results as personal practice. Only the limited project console commands are supported. No host shell is exposed.

## Data and recovery

Android stores active, history, company and loop files separately by profile. Browser storage is also profile-specific. The existing cloud journal does not include these files. The new optional server timer stores the deadline and an immutable summary with label, question counts and score. It can flag late delivery. Local review edits do not rewrite a receipt. Remove summaries separately in History. Raw transcripts, projects and private packs stay out of the sync endpoint. Open History after disconnecting to check for pending summaries. A timed attempt falls back to a device clock if the initial connection fails.

## Owner-only processing

Use Windows, English OCR, Python 3.12, Pillow, pillow-heif, PyMuPDF and the Python WinRT packages for OCR, imaging, streams, foundation and globalization. Use the local appendix on the original computer. Keep the index, OCR database, source paths and output outside both source trees. For an existing checkpoint, prefer its saved database and regenerate into a fresh output folder. The importer recalculates source hashes and skips processed hashes. The source index must refer to a trusted folder. No imported file is executed.

```sh
python course/extract_company.py ../private/Cadence-company-sources.private.json ../private/checkpoint
python course/company_packs.py ../private/checkpoint ../private/review
python course/review_company.py ../private/review
```

Open `Review.private.html` locally. Inspect the original before approving any text. Check names, private details, attribution, overlapping screenshots, symbols, bounds and answer leakage. Exclude active or restricted assessments. Export reviewed prompts frequently. Browser decisions are tied to local storage. Use **Practice → Companies → Import pack** with the exported JSON. Raw company packs are also supported as drafts. Review is required for practice. Retained corrections take precedence on reimport. Filter by company, topic and progress, bookmark, take notes, mark solved, start an interview or assemble a timed set of up to five reviewed items. Attempted and due filters depend on local history.

Folder names and OCR do not verify employers. The importer deduplicates exact files and matching normalized segments. Similar images, split questions, employer ambiguity, and corrections to labels or formulas require review. Full metadata filters, rights verification and approved-item sync remain outstanding. Keep private materials and exported reports out of version control and third-party services.
