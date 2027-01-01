{"id": "mern-profile", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Profiling memoization and large lists", "level": "Advanced", "tags": ["Separate repeated search work from a large DOM", "Advanced React"], "prerequisites": "Derived data, array filtering and performance marks", "related": ["mern-profiling", "mern-derived"], "sources": {"useMemo – React": "https://react.dev/reference/react/useMemo", "memo – React": "https://react.dev/reference/react/memo", "<Profiler> – React": "https://react.dev/reference/react/Profiler", "React Developer Tools – React": "https://react.dev/learn/react-developer-tools"}, "date": "2027-01-01", "project": true}

## Separate repeated search work from a large DOM

A revision catalogue contains ten thousand titles. Toggling contrast feels slow even though the filter text did not change. Two costs may be hiding together. Calculating matches scans the collection. Returning thousands of list elements also makes React and the browser process a large tree. Optimizing the first step alone cannot guarantee a responsive page.

Memoization retains the result of a calculation for reuse when its dependencies have not changed. React.useMemo compares dependencies using Object.is. A module-level fixture keeps the data identity stable. A normalized string is a useful dependency because a case change that normalizes to the same term requires the same search. The calculation must stay correct even if React discards the cached value.

## Specify a measurement

Record a browser Performance trace during initial load, contrast toggle, search and reset. For React-specific measurements use the React DevTools Profiler with an appropriate development or profiling build. Compare identical interactions before and after replacing the memoized expression with a direct filter. Keep the visible limit fixed. Then vary only the limit. The diagram distinguishes the two paths so the timing of one is not attributed to the other.

```dot
"Contrast" -> "App render" [label="new style"]
"Search text" -> "App render" [label="new term"]
"App render" -> "Cached rows" [label="same term"]
"App render" -> "Scan 10000" [label="changed term"]
"Scan 10000" -> "Window" [label="matches"]
"Cached rows" -> "Window" [label="reuse"]
"Window" -> "DOM" [label="up to 25"]
```

## Worked example

The fixture runs from Item 0 through Item 9999. The empty query matches 10000 records, but only 25 are initially mounted. Change contrast. The term stays empty and the same results can be reused. Search for item 999. The exact row 999 and the ten rows from 9990 through 9999 match. All eleven fit in the window. Searching for missing produces zero matches and removes the list entries.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-profile`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
10000 matches, showing 25
```

## Reading the result

The checks verify result sizes, not a speedup. Actual timings depend on the build, machine and measurement overhead. Capture repeated samples after warm-up, include the slow cases and compare scripting and layout separately. A newly allocated dependency array is normal. Recreating the rows themselves inside App and listing them as a dependency would instead invalidate the cache on every render.

The filter still scans the entire collection on a changed term and retains references to every match. Show more eventually mounts all rows. For sustained large lists consider virtualization with keyboard and focus tests or server pagination. Both change how users reach off-screen results.

## Interview questions

### What if the source becomes a prop?

Include the row collection in the dependencies and replace it immutably when contents change. Mutating the same array can leave cached results stale.

### Why can a memoized child still render?

A fresh object or function prop may compare unequal. A state or context update can also trigger rendering. Profile the actual cause before adding more caches.

### How would you report a performance improvement?

Specify hardware, build, dataset, interaction, sample size and latency distribution. Compare the same outputs and include memory and first-use effects. Counts alone establish correctness only.

## Revision

Measure filtering and rendering separately. Preserve dependency identity where meaningful, keep correctness independent of caching and provide a way to reach every match.
