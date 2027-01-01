{"id": "mern-cursor", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Cursor pagination and sorting", "level": "Advanced", "tags": ["Page past tied due dates without losing a task", "Express and API design"], "prerequisites": "Lexicographic sorting and query strings", "related": ["mern-task-filter", "mern-resources"], "sources": {"JSON API — “Cursor Pagination” Profile": "https://jsonapi.org/profiles/ethanresnick/cursor-pagination/", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "Buffer | Node.js v26.15.1 Documentation": "https://nodejs.org/api/buffer.html"}, "date": "2027-01-01", "project": true}

## Page past tied due dates without losing a task

A planner orders tasks by due day and returns two at a time. Three tasks share day two. A cursor containing only the last day drops any remaining tasks due that day when the next request asks for strictly later days. Switching to greater than or equal repeats rows instead. The order needs a unique position for every record.

A cursor represents a boundary in an ordered result set. Sort by due day ascending and then by a unique numeric ID ascending. A row comes after the boundary if its day is greater, or if its day is equal and its ID is greater. Use the same order in the comparison, query and presentation. This technique is often called keyset pagination.

## Ask for one extra result

Request one more than the page limit. The extra row tells us whether another page exists. Send only the requested number and encode the last delivered tuple as the continuation. Encoding the extra row would skip it on the next request. This example uses an inspectable pair of decimal integers separated by a dot. A production opaque cursor can additionally bind the sort and filters.

```dot
"Sorted rows" -> "2.1 and 2.3" [label="first two"]
"Sorted rows" -> "2.5" [label="look ahead"]
"2.1 and 2.3" -> "Cursor 2.3" [label="last delivered"]
"Cursor 2.3" -> "2.5 and 4.2" [label="strictly after"]
"2.5 and 4.2" -> "End" [label="no extra row"]
```

## Worked example

Sort the fixture to produce tuples (2,1), (2,3), (2,5) and (4,2). The first page includes IDs 1 and 3. The lookahead sees 5 and returns cursor 2.3. The next query admits 5 by the equal-day branch and 2 by the later-day branch. The next cursor is null. An explicit boundary after the final tuple yields a successful empty page.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-cursor`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
{"ids":[1,3],"next":"2.3"}
{"ids":[5,2],"next":null}
```

## Reading the result

The malformed token checks prevent a partially parsed boundary from silently restarting the list. This demonstration filters the full in-memory array, so it still performs linear work per request. A database can use a compatible compound index to seek and scan a bounded range. Check the actual query plan before claiming that benefit.

An insertion before the cursor will not shift an already delivered row into the next page as offset pagination can. Mutating an existing due day can still move a task across the boundary. Use a stable ordering or a defined snapshot for exports requiring a consistent population.

## Interview questions

### Why use an ID even when dates are usually different?

One tie at a page boundary is sufficient to lose data. A unique tie-breaker produces a deterministic total order. If IDs are strings, match database collation as well.

### How do you reverse the sort?

Reverse the comparisons for the fields whose direction changes and update the sort. A mixed ascending and descending order needs a separate direction for each comparison.

### Is a cursor authorization?

It conveys a position only. Apply workspace permissions to every query and reject incompatible cursors when filters or workspace change. Encoding a value alone does not grant any access.

## Revision

Use a unique ordered tuple, seek strictly after the last delivered row and test ties across pages. Separate ordering correctness from snapshot consistency and query cost.
