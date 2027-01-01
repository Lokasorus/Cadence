{"id": "mern-access-patterns", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Modeling access patterns", "level": "Intermediate", "tags": ["Design around the screen the learner opens every day", "MongoDB and Mongoose"], "prerequisites": "Documents, query filters and stable ordering", "related": ["mern-bson", "mern-cursor"], "sources": {"Data Modeling in MongoDB - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/", "Compound Indexes - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/", "cursor.sort() (mongosh method) - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/method/cursor.sort/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Design around the screen the learner opens every day

A team begins the database design by listing every noun in the planner. The result looks organized, yet the first screen needs four round trips and retrieves entire note bodies to show three titles. Begin instead with an access pattern. Specify who asks, which records qualify, what fields are shown, how they are ordered and how many are needed.

The dominant read here asks for one learner's next two unfinished tasks. It needs a task ID, title and due day. The due day is an integer in a fixed class calendar. Completed tasks are excluded. A long private body belongs in the detailed view. A secondary write marks one known task complete and should immediately change the next list.

## Translate the contract into a query

Put equality fields first in an index supporting the common filter, then the ordered due day and unique tie-breaker. A projection restricts returned fields. A limit bounds the answer. These choices solve different costs. A projection can reduce bytes crossing the network even when the database still fetches a document to retrieve its title. The diagram distinguishes the qualifying set from the projected result.

```dot
"Five tasks" -> "Owner A" [label="exclude B"]
"Owner A" -> "Open only" [label="exclude done"]
"Open only" -> "Order by day and id" [label="3 eligible"]
"Order by day and id" -> "First two" [label="limit"]
"First two" -> "List fields" [label="omit body"]
```

## Worked example

A has two tasks due on day 2, one due on day 5 and one completed task on day 1. B has an earlier open task that must never appear in A's list. The initial answer is IDs 1 and 3, ordered by ID within day 2. Complete ID 1 for A. The next answer contains 3 followed by 2. An unknown owner gets an empty result. Attempting to update B's task under A's scope must match zero records.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-access-patterns`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
before CSS,JS
after JS,SQL
```

## Reading the result

If the wrong user appears, inspect the filter before looking at the index. The index helps access records but never supplies omitted authorization predicates. The program passes synthetic owner values. In the application the server derives them from the authenticated workspace.

Every index consumes storage and adds work when indexed fields change. This fixture establishes the result set, not a latency guarantee. Gather production-like distributions and compare examined keys, documents and sort behavior before deciding whether a second index or a denormalized read model is worth its write cost.

## Interview questions

### Why include an ID after the day?

Sorting by day alone leaves ties unspecified. A stable secondary order lets a later page continue after a precise tuple. If the product uses priority first, update both sort and index design.

### Why does projection not guarantee a covered query?

A covered query can answer from index keys alone. The title is absent from this index, so fetching the document can still be necessary. Measure the trade-off before adding large display fields.

### How would you support a separate team calendar?

Its first equality field may be workspace rather than individual owner. Write down its access rules, date range and ordering separately. One index optimized for personal tasks may be a poor fit for team-wide reads.

## Revision

Start with a user operation. Specify scope, filters, sort, limit, projection and the writes that change the result. Verify both returned data and exclusions.
