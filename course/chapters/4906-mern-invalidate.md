{"id": "mern-invalidate", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Cache invalidation after writes", "level": "Advanced", "tags": ["Refresh the cached list after a confirmed write", "Full stack integration"], "prerequisites": "TanStack Query and server mutations", "related": ["mern-query", "mern-optimistic", "mern-connect"], "sources": {"Query Invalidation | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation", "Query Keys | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/query-keys", "Caching Examples | TanStack Query React Docs": "https://tanstack.com/query/latest/docs/framework/react/guides/caching"}, "date": "2027-01-01", "project": true}

## Refresh the cached list after a confirmed write

The API returns 201 when a learner adds JS. The list still shows only Grid until the page reloads. A successful server mutation does not tell a client cache which derived views are now stale. The list may be keyed by course, completion status or page. Define which keys the mutation can affect.

Query invalidation marks matching cached results stale. An active matching query normally refetches in the background. The old value can remain visible until the replacement arrives. The lab uses an infinite freshness window so the new result must come from deliberate invalidation. The cache key includes a fixed synthetic workspace. Its prefix groups task views for that workspace.

## Wait for the chosen consistency boundary

The mutation first awaits a successful HTTP response. Its success callback then returns the invalidation promise. Keeping the action pending through that refresh prevents the button from immediately offering another creation while the old list is still visible. A failed write and a failed follow-up read are different outcomes. The UI should avoid promising that a failed refresh undid the write.

```dot
"Add JS" -> "POST" [label="create"]
"POST" -> "201" [label="stored"]
"201" -> "Invalidate" [label="tasks and A"]
"Invalidate" -> "GET" [label="active list"]
"GET" -> "Grid, JS" [label="fresh result"]
```

## Worked example

The first read returns Grid. Choose Add JS. The service appends JS to its list and acknowledges creation. The client invalidates keys starting with tasks and A. The active all-tasks query matches and reads Grid and JS. Refresh the browser. Its new query client also sees both entries because the server retained them. Restarting the process resets this lab.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-invalidate`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Grid
```

## Reading the result

Inspect the network sequence. There is an initial GET, a POST and another GET before the manual reload. Temporarily change the prefix in onSuccess to an unrelated key. The service still creates JS but the visible list remains stale. Restore the shared prefix. A second creation request returns a conflict independently of the button state.

Refetching costs a round trip and can refresh several active views. Updating a specific cached detail from a full mutation response can be cheaper. Filtered lists and page boundaries are harder to patch consistently. The one-workspace fixture has no login and must not be treated as a shared production endpoint.

## Interview questions

### Why use no-store if the query client caches the response?

HTTP caching and the application cache have separate policies. A query refetch should reach the service for this controlled exercise. A production design can coordinate both with validators.

### Does invalidation delete all old data?

Matching data becomes stale and active observers may continue seeing it during refresh. When identity changes, explicitly remove private data instead of relying only on staleness.

### How should a failed refetch after a successful creation be handled?

Preserve the confirmed write outcome, show that the list needs refreshing and retry the read. Repeating creation could duplicate work if the endpoint lacks idempotency.

## Revision

Group related views under scoped keys. Invalidate after confirmation, observe the follow-up read and distinguish a stale view from a failed write.
