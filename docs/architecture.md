# Cadence architecture

[Overview](../README.md) · [User guide](guide.md) · [Building and testing](development.md)

A Java activity serves packaged WebView files at a local HTTPS origin. The `Device` bridge connects that interface to native storage, Android dialogs, background jobs and the document picker. Account sync, article retrieval and AI requests operate independently.

## From a solved problem to a scheduled review

```mermaid
flowchart TD
    A[Daily refresh] --> B[Profiles reads provider feed]
    B --> C[Account snapshot]
    D[GitHub archive] --> E[Indexed source files]
    C --> F[Merge problem records]
    E --> F
    G[Imported solution] --> F
    F --> H[Infer approach from available code]
    H --> I[Review and rate recall]
    I --> J[Save due date in journal]
```

A refresh replaces the relevant cached provider data. The journal stores personal edits and recall history separately. A public solve can exist without source. The review then indicates that code is needed. The local rules infer patterns from available code. They cannot establish what its author was thinking.

## Where to make changes

| Concern | Starting point | Responsibility |
| --- | --- | --- |
| Android host | [Main.java](../app/src/main/java/app/cadence/Main.java) | WebView, native bridge and document picker |
| Scheduled refresh | [Daily.java](../app/src/main/java/app/cadence/Daily.java) | Job scheduling, refresh queue and encrypted credentials |
| Provider adapters | [Profiles.java](../app/src/main/java/app/cadence/Profiles.java) | Profile feeds, GitHub archives and source filters |
| Revision | [code.js](../app/src/main/assets/code.js) and [intuition.js](../app/src/main/assets/intuition.js) | Combine records, infer strategies and schedule reviews |
| Code guides | [repo.js](../app/src/main/assets/repo.js) | Import matching, reading order and file explanations |
| Study interface | [app.js](../app/src/main/assets/app.js), [pulse.js](../app/src/main/assets/pulse.js) and [learn.js](../app/src/main/assets/learn.js) | Navigation, planner, graphs, map, timer and courses |
| Books | [Reader.java](../app/src/main/java/app/cadence/Reader.java), [Pages.java](../app/src/main/java/app/cadence/Pages.java) and [Shelf.java](../app/src/main/java/app/cadence/Shelf.java) | Local copies, isolated PDF rendering and reading positions |
| Notes and AI | [WebNotes.java](../app/src/main/java/app/cadence/WebNotes.java), [chat.js](../app/src/main/assets/chat.js) and [Tutor.java](../app/src/main/java/app/cadence/Tutor.java) | Extract passages, preview attachments and request model replies |

## What leaves the device

- **On refresh** — Each selected provider receives its account query. GitHub can receive a read-only token when configured. The scheduler never submits source to a model.
- **On article import** — A topic goes to English Wikipedia. A public article URL is fetched directly. Imported passages remain local unless sent to AI.
- **On AI send** — OpenRouter receives the prompt, up to four previous exchanges and the selected attachment. The native client reads the encrypted key and sends it in the HTTPS authorization header.
- **On backup** — An exported JSON file can contain code, tasks and notes. It excludes credentials, PDFs and reading positions.

Treat imported text and model output as untrusted. Preserve HTML escaping and the local asset allowlist when changing the WebView. The indexer reads repository text without executing it.
