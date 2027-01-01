{"id": "mern-csv", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Build a streaming CSV importer", "level": "Advanced", "tags": ["Import quoted task records without splitting a title", "Node.js backend"], "prerequisites": "Async iteration, byte streams and validation", "related": ["mern-streams", "mern-node-errors", "mern-paths"], "sources": {"CSV Parse - Stream API": "https://csv.js.org/parse/api/stream/", "CSV Parse - Options": "https://csv.js.org/parse/options/", "Stream | Node.js v26.15.1 Documentation": "https://nodejs.org/api/stream.html"}, "date": "2027-01-01", "project": true}

## Import quoted task records without splitting a title

An export contains a task called Read, revise. Another title spans two physical lines. Splitting the file on newlines and then commas turns two valid records into fragments and shifts the minutes column. A correct importer must recognize CSV quoting, preserve record boundaries across input chunks and decide when results are safe to publish.

A CSV parser is stateful. Inside a quoted field a comma is content. A newline can also belong to that field. Only delimiters in the correct parser state finish a field or record. The csv-parse stream below handles that grammar. Our code owns the schema, duplicate rule and publication policy. Separating these roles makes it possible to test a broken quote independently of an invalid number.

## Choose an atomic import contract

Require exactly three columns in the order id, title and minutes. IDs are nonempty strings and unique after trimming. Titles cannot be blank. Durations must be decimal whole minutes from one through 180. Stage valid tasks in a new map and replace the live reference only after the complete parser pipeline succeeds. This trades memory for all-or-nothing visibility.

```dot
"UTF-8 chunks" -> "CSV parser" [label="track quotes"]
"CSV parser" -> "Schema check" [label="logical records"]
"Schema check" -> "Staging map" [label="valid unique row"]
"Staging map" -> "Publish" [label="clean end only"]
"Schema check" -> "Discard stage" [label="duplicate or range"]
"CSV parser" -> "Discard stage" [label="broken quote"]
```

## Worked example

Feed the fixture in five-byte chunks. The first title contains a comma and contributes 20 minutes. The second includes an embedded newline and contributes 15. Two records total 35 minutes despite occupying three data lines. A later import repeats ID A. Reject it and confirm the previously published map is still the same object. Also test malformed quoting, wrong column order, an excessive duration and a header-only file.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-csv`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
2 35
retained A,B
header only 0
```

## Reading the result

The fixture buffers the tiny example so it can force awkward chunk boundaries. In a real import pass a filesystem read stream directly to stage. Pipeline propagates parsing and validation failures and coordinates flow control. The assignment to live occurs only after the awaited function returns, so a failed stage cannot expose a partial map. A header-only file is accepted as zero records here. Confirm that policy before allowing it to replace a populated workspace.

Streaming limits queued input, but the staging map still grows with every accepted task. A production import can stage into a database with a unique constraint on import ID and task ID. Publish by switching a version pointer after validation. This also supports restart recovery and avoids holding two full datasets in process memory.

## Interview questions

### Why not count newline characters for error reports?

A record can span lines. Track the logical record number and preserve parser line information separately. Present enough context to find the field without printing private titles in logs.

### What happens if a valid first row is followed by a broken quote?

The parser rejects the stream before successful completion. The staged row remains unpublished. Writing directly to the live store would require a transaction or explicit compensation.

### Does streaming guarantee bounded memory?

Only if every stage respects flow control and retains bounded state. Here the map grows linearly and a single oversized record also needs a limit. Measure both queued bytes and retained task count.

## Revision

Parse records across chunks, enforce the schema after decoding and test rollback following partial progress. Separate stream buffering from retained staging storage.
