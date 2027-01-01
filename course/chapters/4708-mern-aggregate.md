{"id": "mern-aggregate", "p": "mern", "g": "MERN full stack", "module": "MongoDB and Mongoose", "title": "Aggregation pipelines", "level": "Advanced", "tags": ["Avoid counting a study session once per tag", "MongoDB and Mongoose"], "prerequisites": "MongoDB filtering, arrays and grouped totals", "related": ["mern-explain", "mern-embedding"], "sources": {"Aggregation Pipeline - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/aggregation-pipeline/", "$group (aggregation stage) - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/", "$match (aggregation stage) - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/reference/operator/aggregation/match/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/"}, "date": "2027-01-01", "project": true}

## Avoid counting a study session once per tag

A weekly report claims a learner studied 85 minutes. The session list contains just 55. Each session can carry several tags. A pipeline expanded the tags to produce a breakdown and then summed the minutes of every expanded row. The arithmetic is correct for the wrong unit of observation.

An aggregation pipeline transforms a stream of documents through ordered stages. A match stage restricts the population. A group stage collapses documents with equal grouping keys and computes accumulators such as sum. Unwind expands an array into multiple documents. Before each stage ask what one input and one output represent. This is the grain of the data.

## Keep totals at the right grain

Select one owner and completed sessions first. Compute the overall minutes directly from those session documents. If the product also needs per-tag attribution, calculate it in a separate branch. Crediting a full session to every tag can be a valid answer to how many minutes involved CSS. Adding these overlapping categories cannot recover the unique time spent.

```dot
"Owner A completed" -> "One row per session" [label="30 and 25"]
"One row per session" -> "Total 55" [label="sum once"]
"One row per session" -> "Unwind tags" [label="30, 30, 25"]
"Unwind tags" -> "CSS 55" [label="both sessions"]
"Unwind tags" -> "Exam 30" [label="first session"]
```

## Worked example

The first session lasted 30 minutes and has CSS and exam tags. The second lasted 25 and has CSS only. A 40-minute incomplete session and another learner's 90-minute session are excluded. Unwind yields three rows. Summing them gives 85. Grouping the original eligible sessions gives 55. A separate tag breakdown returns CSS 55 and exam 30.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-aggregate`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
expanded 85 session total 55
[{"_id":"CSS","minutes":55},{"_id":"exam","minutes":30}]
empty 0
```

## Reading the result

An empty input to this group yields no output row. The final line defines a presentation rule of zero for a known empty population. Do not use that fallback to conceal a rejected query or missing dataset. This exercise assumes validated numeric durations and distinct tags per session. Unwind also drops empty tag arrays by default, another reason to calculate the overall total first.

The separate queries here simplify comparison on an unchanged fixture. Live reports may need one pipeline with branches or a consistent read boundary. Filter early to reduce input and consider the memory required by high-cardinality groups and sorts.

## Interview questions

### Can sum of distinct minutes fix duplication?

Two different sessions may both last 30 minutes. Deduplicating the duration loses one. Preserve session identity or aggregate before expanding.

### How would you produce additive tag totals?

Choose a documented allocation rule. Splitting 30 equally assigns 15 to each tag and keeps the second 25 with CSS. Decide how to handle untagged sessions and rounding remainders.

### Why index the first match if grouping still costs time?

A selective match can reduce records entering the expensive stages. Check examined counts and intermediate row growth. An index cannot repair an incorrect aggregation grain.

## Revision

Write down the unit before and after every stage. Reconcile the base total before expanding arrays. Label overlapping category totals and define empty results explicitly.
