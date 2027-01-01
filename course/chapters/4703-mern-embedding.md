{"id": "mern-embedding", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Embedding versus references", "level": "Intermediate", "tags": ["Decide which values should change when a course is renamed", "MongoDB and Mongoose"], "prerequisites": "Document identity and access patterns", "related": ["mern-access-patterns", "mern-immutable"], "sources": {"Embedded Data in Your MongoDB Schema - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/embedding/", "Reference Data in Your MongoDB Schema - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/referencing/", "Data Modeling in MongoDB - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Decide which values should change when a course is renamed

A revision task belongs to a course. The course changes its display name from Web to Frontend. The dashboard should show the current name, while a completed review receipt should still say Web. A single answer about whether to embed the course would miss that these two fields represent different facts.

Embedding places related data inside the parent document. It works well for bounded information read and updated as a unit, such as a few checklist steps belonging to one task. A reference stores another document's identifier. Resolving it retrieves the shared entity's current state. An embedded snapshot intentionally preserves information as it was at a particular event.

## Assign ownership before choosing the shape

The task owns two checklist steps. They can change with the task and have no independent identity outside it. The courses collection owns the current name and may serve thousands of tasks. The receipt owns its historical label. In the diagram a rename follows the reference path only. The checklist and captured label remain in the task document.

```dot
"Task 7" -> "Checklist" [label="embedded"]
"Task 7" -> "Receipt Web" [label="captured once"]
"Task 7" -> "Course C" [label="courseId"]
"Course C" -> "Frontend" [label="renamed"]
"Deleted course" -> "Unavailable" [label="fallback"]
```

## Worked example

Create course C named Web. Insert task 7 with a reference to C, the captured label Web and two unfinished steps. Rename the course, then mark just the read step complete using a positional update. The next view must show Frontend, retain the receipt Web and count one completed step. Delete C to exercise a dangling reference. The receipt survives while the live label changes to Unavailable.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-embedding`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
Frontend | Web | 1
Unavailable | Web | 1
```

## Reading the result

The matched array element is identified by the query. Unique step keys matter because this positional update targets the first match. A plain update of the entire array assembled from an old read could overwrite concurrent edits to other steps. The embedded checklist is bounded by design. An indefinite event history needs a separate growth strategy.

Each call to view uses two reads and can observe changes between them. For a long list avoid issuing a separate course lookup per task. Batch distinct IDs or use an aggregation join where appropriate. Historical capture also needs a defined instant if a concurrent rename is possible.

## Interview questions

### When is duplicated data correct?

A snapshot records a fact at a specific time. A cached current name instead requires a refresh policy. Name the fields differently so a later developer does not synchronize the receipt accidentally.

### Does a reference guarantee that a course exists?

Storing its ID alone creates no automatic foreign-key enforcement here. Choose whether deletion should be prevented, represented by a tombstone or tolerated with a fallback.

### What if each task gains thousands of comments?

An expanding embedded array can increase document size and write contention. Move independently paged comments to their own collection indexed by task and order, retaining a bounded preview only if the read pattern justifies it.

## Revision

Embed bounded owned values, reference shared mutable entities and snapshot historical facts. Test rename, targeted edits and deletion to verify the distinction.
