{"id": "mern-history", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Search parameters and browser history", "level": "Intermediate", "tags": ["Make a submitted search survive Back and reload", "Advanced React"], "prerequisites": "Controlled inputs and route matching", "related": ["mern-routes", "mern-controlled"], "sources": {"useSearchParams | React Router": "https://reactrouter.com/api/hooks/useSearchParams", "URLSearchParams - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams", "Working with the History API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API"}, "date": "2027-01-01", "project": true}

## Make a submitted search survive Back and reload

A learner searches for C++ and then Grid. Back changes the address bar but the input still says Grid. The query exists in two places with no agreed owner. To fix this, distinguish what the learner is currently typing from the search they actually submitted.

The committed query belongs in the URL when it should be shareable, bookmarkable and recoverable by history navigation. A draft can remain local until submission. URLSearchParams reads decoded text and serializes special characters with the appropriate escaping. Building a string by hand is risky because a plus sign can represent a space and an ampersand starts another parameter.

## Define the history policy

Each explicit search here adds a navigation entry. Typing does not. When navigation changes the committed query, give the draft editor a new key so its initial state comes from the new URL. This deliberately discards unsubmitted edits on Back. Copy the parameter collection before editing, preserve unrelated filters and remove a page parameter because an old page number may be invalid for a new result set.

```dot
"Draft" -> "Submit" [label="trim"]
"Submit" -> "URL entry" [label="set q, drop page"]
"URL entry" -> "Results" [label="read q"]
"URL entry" -> "Editor" [label="initialize by key"]
"Browser Back" -> "URL entry" [label="restore earlier search"]
```

## Worked example

Enter C++ followed by a space and an ampersand. The encoded value is `C%2B%2B+%26`. Submit Grid to create the next entry. Back restores the original decoded text in the field and report. Reloading that location keeps the query. Submitting only spaces removes q and shows All lessons. The server only needs to serve the root document for these query-only changes.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-history`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
All lessons
```

## Reading the result

The report reads the URL, never the draft. Rebuilding the editor on a changed query also recreates the input and can cost focus. For a live search that needs continuous typing, avoid remounting on every character and use a deliberate focus and history strategy. A repeated identical submission here skips navigation and preserves the draft as typed.

Query strings may appear in browser history, shared links and server logs. Use this approach for shareable filters. Avoid placing private notes in the URL. Bound long queries and validate repeated parameters if the backend accepts more than one value.

## Interview questions

### When is replacing a history entry better than pushing?

Continuous edits can produce dozens of unwanted Back stops. Replace transient entries and push intentional checkpoints. Test whether Back reaches the user's previous search.

### Why copy the current parameters?

Building a fresh collection from just q could drop the selected course. Copy the existing values, change the intended keys and submit one coherent navigation.

### How would multiple selected tags work?

Use repeated tag parameters and read them with getAll. Decide whether order has meaning. For an unordered filter normalize and deduplicate before forming cache keys so equivalent URLs can share results.

## Revision

Choose a committed URL value, keep a separate draft only when needed and exercise special characters, Back, reload and clearing.
