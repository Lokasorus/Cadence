{"id": "mern-offline", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Build a searchable offline catalogue", "level": "Advanced", "tags": ["Reopen a catalogue after losing connectivity", "Browser programming"], "prerequisites": "Fetch, array filters, events and origin storage", "related": ["mern-task-filter", "mern-fetch", "mern-idb"], "sources": {"Using Service Workers - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers", "Storage quotas and eviction criteria - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"}, "date": "2027-01-01", "project": true}

## Reopen a catalogue after losing connectivity

Filtering an array without a network call works on a train until the learner reloads. Reloading discards the array and asks for the document again. Keeping records in IndexedDB alone still requires a way to start the application. For a small public syllabus we can deliver both the UI and its three records as one versioned document.

A service worker is a script the browser runs separately from the page. On a supported secure origin, including the loopback development origin used here, it can handle requests for pages in its scope. During installation we open a named cache and add the exact document URL. Passing the promise to waitUntil makes a failed download fail installation. Activation lets us retire obsolete versions of our own cache and take control of pages within scope.

## Make the cache contract small

Only a GET for this exact index page qualifies. No notes, identities or personal API responses belong in this public cache. When a controlled navigation matches, respondWith supplies a cached Response or a network fallback. The diagram separates the first online visit from a later offline visit. Both lead to the same filtering code. A worker may be stopped between events, so the code relies on the cache rather than a global array in the worker.

```dot
"Online visit" -> "Install worker" [label="register"]
"Install worker" -> "Public cache v1" [label="save index"]
"Offline reload" -> "Fetch handler" [label="exact URL"]
"Fetch handler" -> "Public cache v1" [label="match"]
"Public cache v1" -> "Three titles" [label="return page"]
"Three titles" -> "Two CSS titles" [label="local filter"]
```

## Worked example

Visit index.html while the server runs. Wait for three matches, go offline in DevTools and perform an ordinary reload of the same URL. The worker returns the stored page. Enter padded lowercase css. After trimming and case folding, Grid and Flexbox remain. SQL clears the list and announces zero. Clearing the field returns all three. A first visit made entirely offline has no installed worker and cannot bootstrap this way.

## Implementation

Copy the two files below into a fresh directory, also supplied in `course/examples/mern-offline`. Run `python -m http.server 8000 --bind 127.0.0.1` with Python 3.12. Open `http://127.0.0.1:8000/index.html` in a fresh Chrome profile. Use the exact path on reload. Restore online mode, unregister the worker and clear site storage in the Application panel after testing. Stop the server with Ctrl+C.

@@project

```text
3 matches
```

## Reading the result

The initial count appears after activation. The test switches Chrome offline and checks that the reload response actually came from a service worker. Searching still works because the input handler only needs local values. Deliberately rename sw.js before a fresh installation to exercise registration failure. Restore its name, clear site data and reload online to recover.

Cache-first delivery avoids a round trip but can serve old content. Publish a changed worker with a new cache version when changing the document. A waiting worker can be held back by open tabs, so close old clients during an update test. For a large syllabus separate the searchable records from the shell and migrate their schema independently. The linear scan and full list rebuild here are appropriate for three rows.

## Interview questions

### Why can the root URL fail offline while index.html works?

This handler compares the complete URL. A server might map both paths to one file but the worker only recognizes one. Add a deliberate navigation mapping for supported aliases.

### What if installation loses connectivity halfway through?

A rejected installation promise prevents the new worker from activating. Keep the working cache until activation succeeds. On first install show a retry message because no previous version exists.

### Should private notes share the same cache rule?

A URL alone may identify different responses for different signed-in readers. Keep personal data separate, scope it to an authenticated user and define sign-out cleanup. Test switching accounts while offline before promising isolation.

## Revision

Cache the startup document, restrict interception, test a true offline reload and plan version retirement. Local search and offline navigation solve separate failures.
