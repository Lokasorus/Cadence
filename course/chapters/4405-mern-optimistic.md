{"id": "mern-optimistic", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Optimistic updates and rollback", "level": "Advanced", "tags": ["Show completion immediately and recover a rejected save", "Advanced React"], "prerequisites": "Query caching, immutable updates and promises", "related": ["mern-query", "mern-immutable"], "sources": {"Optimistic Updates | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates", "Caching Examples | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/caching"}, "date": "2027-01-01", "project": true}

## Show completion immediately and recover a rejected save

A learner marks a task complete over a slow connection. Waiting for confirmation before changing the UI makes the control feel unresponsive. Showing Done immediately creates a different risk. If the service rejects the update, local state can contradict the next reload. An optimistic update displays a prediction while retaining enough evidence to undo it.

A mutation describes a write operation. The example uses a query cache for the visible task and a manually controlled promise as the service. Before starting a write, cancel a conflicting read, capture the previous value and publish a new object. Keep the prediction visibly pending. If the promise rejects, restore the previous snapshot. If it succeeds, use the response as the accepted value.

## Bound the concurrency policy

This screen permits only one in-flight edit for one task. That makes a single rollback snapshot meaningful. A later edit cannot have superseded it. The two controls below the pending state are a laboratory substitute for a server response. They let you choose the order without depending on a network delay. A production application would replace the promise with an authenticated write.

```dot
"Open" -> "Saving done" [label="snapshot and predict"]
"Saving done" -> "Open, retry" [label="reject and restore"]
"Open, retry" -> "Saving done" [label="new attempt"]
"Saving done" -> "Done" [label="accept server value"]
```

## Worked example

The local authoritative value starts with done false. Press Complete. The cache changes to true while the authoritative value is unchanged. Press Reject. The saved snapshot restores false and the screen offers a retry. Complete again and choose Confirm. This time the service updates its copy and resolves the operation. The final label becomes Done. The diagram separates unconfirmed state from a successful response.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-optimistic`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Open
```

## Reading the result

Mutating previous in place would also modify the supposed rollback value. Rejecting a write is the simplest way to reveal that aliasing bug. Immutable records make the snapshot cheap because it can share every unchanged field. Cancelling an old read reduces the risk that it overwrites the prediction.

A lost response is different from a definite rejection. The service may already have saved the change. Reconcile with an authoritative read before retrying ambiguous outcomes. If the same task also appears in several list queries, invalidate those views on settlement or update each consistently.

## Interview questions

### Why show a pending label if the task already looks complete?

The user needs to know whether the service accepted the write. A pending indicator also explains why the button temporarily stops accepting changes.

### Why can rollback lose a later edit?

Restoring the whole previous object replaces every subsequent field change. Serialize mutations per task or maintain an operation log and recompute from the last confirmed state.

### Would you optimistically confirm the last available booking slot?

A competing request can win. Show a pending reservation while the server decides atomically. Display confirmed only after the authoritative outcome and handle a lost response with a status check.

## Revision

Record a prior snapshot, distinguish prediction from confirmation and rehearse rejection. Define ordering and reconciliation before allowing overlapping writes.
