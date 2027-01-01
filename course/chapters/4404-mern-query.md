{"id": "mern-query", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Server state and query caching", "level": "Advanced", "tags": ["Revisit a course without loading its tasks twice", "Advanced React"], "prerequisites": "Promises, component state and client caching", "related": ["hld-local-cache", "mern-effects"], "sources": {"Caching Examples | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/caching", "Query Keys | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/query-keys"}, "date": "2027-01-01", "project": true}

## Revisit a course without loading its tasks twice

A learner opens CSS tasks, checks JS and returns to CSS. Fetching in a mount effect on every visit starts three reads. Keeping one shared array avoids a read but can display JS under a CSS heading. Results from an external owner are server state. The client holds a potentially outdated copy and needs a policy for identifying and refreshing it.

TanStack Query stores results under query keys. A key must describe all inputs that select a resource. In this fixture course is the only changing input. The first element groups task queries and the second separates CSS from JS. A query client owns the cache. Keep that client stable across component renders or the entire cache will be replaced.

## Separate freshness and retention

Freshness asks whether a cached result is considered recent enough for automatic reuse. Retention asks how long an inactive result is kept before garbage collection. A stale result can still be present and visible during a refresh. Here the data is a fixed fixture, so the stale time is infinite and a manual refresh explicitly requests another read. The diagram shows two keys and three visits before any manual refresh.

```dot
"Visit CSS" -> "CSS cache" [label="miss, load 1"]
"Visit JS" -> "JS cache" [label="miss, load 2"]
"Return CSS" -> "CSS cache" [label="fresh hit"]
"Refresh" -> "CSS cache" [label="explicit load 3"]
```

## Worked example

CSS has one task and JS has two. Initially the fixture is called once for CSS. Choose JS. The active key changes and a second read returns two tasks. Return to CSS immediately. The retained CSS result supplies one task while the read counter stays at two. Select Refresh. The third read returns the same CSS content. The counter is a local diagnostic, independent of how many times React renders.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-query`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
CSS 1, loads 1
```

## Reading the result

Remove course from the key and the loader loses its selector. Even closing over the chosen course inside the loader would leave one cache entry for two resources. Put every relevant selector in the key and derive the read from those same inputs. A personal planner must isolate different workspaces and clear sensitive state on sign-out.

Infinite freshness is useful for this deterministic fixture. Real assignments can change elsewhere. Pick a finite freshness window or invalidate task keys when writes succeed. More distinct filters improve correctness but can increase retained memory. Avoid using a changing timestamp as a key just to force refreshes.

## Interview questions

### Does reading cached data prove no request ran?

Stale data can be shown during background work. Inspect fetch status and a transport counter. This example counts local calls and makes no external request.

### Why can a fresh result still disappear?

An inactive entry may have been garbage collected or the query client recreated. Check both lifetime and freshness before tuning stale time.

### What if a background refresh fails?

The last data can still be useful. A production view can distinguish first-load failure from a failed refresh and show older results with a warning and retry action.

## Revision

Describe the resource in the key. Keep the client alive, distinguish freshness from retention and measure source reads independently of render count.
