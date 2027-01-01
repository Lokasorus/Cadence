{"id": "mern-reducer", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Reducers and context", "level": "Intermediate", "tags": ["Make repeated completion commands harmless", "Advanced React"], "prerequisites": "Functional updates and shared state", "related": ["mern-derived", "mern-hooks"], "sources": {"Extracting State Logic into a Reducer – React": "https://react.dev/learn/extracting-state-logic-into-a-reducer", "Passing Data Deeply with Context – React": "https://react.dev/learn/passing-data-deeply-with-context", "Scaling Up with Reducer and Context – React": "https://react.dev/learn/scaling-up-with-reducer-and-context"}, "date": "2027-01-01", "project": true}

## Make repeated completion commands harmless

A toolbar reports the number of finished lessons. A nested card can mark its lesson complete or undo that action. A naive implementation increments a shared counter every time someone clicks Complete. Double-clicking a button counts one lesson twice. A second implementation gives every card a flag and asks the toolbar to maintain a separate count. Those copies can disagree after a reset.

A reducer is a pure function of current state and an action. The action describes what happened. The function returns the next state. Represent completion as a collection of lesson IDs and derive the count from membership. A repeated completion command can then return the original collection unchanged. This property is called idempotence. Applying the same command again leaves the logical result unchanged.

## Put the rule in one place

React context lets a descendant read the nearest provided value without each intermediate component forwarding it. The provider below shares the current state and dispatch function. That solves distribution. The reducer separately decides which commands are legal. Returning the old object for a duplicate avoids an unnecessary allocation. Returning a fresh Set for a real transition preserves previous snapshots.

```dot
"CSS card" -> "Dispatch" [label="complete CSS"]
"Dispatch" -> "Reducer" [label="action"]
"Reducer" -> "Same set" [label="already done"]
"Reducer" -> "New set" [label="membership changes"]
"New set" -> "Toolbar" [label="read size"]
```

## Worked example

Start with an empty set. Complete CSS and the set contains one ID. Repeat that command and the count stays one. Complete JS to reach two. Undo CSS and only JS remains. Undoing CSS again is harmless. An unknown action is different from a repeat and raises a diagnostic so a misspelled command cannot silently change state.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-reducer`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
0 complete
```

## Reading the result

The membership comparison handles both redundant completion and redundant undo. Mutating done in place and returning it could leave the toolbar stale because the identity did not change. The copy costs time proportional to current membership. For a small study session this is straightforward to audit.

Both cards consume the same context object as the summary. Changes to that value can cause every consumer to render even if it reads only dispatch. Split state and dispatch contexts when measurements justify it. Local state remains a good choice for drafts that no other component needs.

## Interview questions

### Why avoid a toggle command for network retries?

Two toggles cancel each other. An explicit desired state survives replay. An older command arriving after a newer undo still needs ordering or a version check.

### Where should persistence happen?

Keep the reducer deterministic. A separate event or synchronization layer can save changes and handle retries. If storage uses JSON, convert the Set to an array and reconstruct it on load.

### Can context replace a server cache?

It distributes values in a component tree. It does not by itself manage freshness, request deduplication or invalidation. Those concerns require a separate ownership policy even if the result travels through context.

## Revision

Represent the invariant directly. Describe commands explicitly, return fresh state only for changes and use context to share the owner with descendants.
