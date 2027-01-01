{"id": "mern-paths", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Files and paths", "level": "Intermediate", "tags": ["Write a revision export exactly once", "Node.js backend"], "prerequisites": "File promises and exception handling", "related": ["mern-node-errors", "mern-node-modules"], "sources": {"Path | Node.js v26.15.1 Documentation": "https://nodejs.org/api/path.html", "File system | Node.js v26.15.1 Documentation": "https://nodejs.org/api/fs.html", "URL | Node.js v26.15.1 Documentation": "https://nodejs.org/api/url.html"}, "date": "2027-01-01"}

## Write a revision export exactly once

The planner starts from an IDE on Monday and a scheduled task on Tuesday. Both runs announce that tasks.json was created, yet the learner sees two different files. A relative filename is interpreted from the process working directory. Launchers can choose different working directories. Module-relative resources, generated reports and temporary scratch files have different owners and should use explicit locations.

For a bundled template, a URL relative to import.meta.url ties lookup to the module file. For generated reports, pass an explicit directory into the exporter. Use path.join for platform-specific separators and a known generated filename. This laboratory creates its own empty directory under the operating system's temporary location. It accepts a numeric revision and never treats a lesson title as a path.

## Let the open operation decide

Checking whether a report exists and then writing it creates a race. Two jobs can both observe absence and both overwrite the same file. Open for exclusive creation with flag wx on a local filesystem supporting that guarantee. One job creates the name and another receives EEXIST. This handles competing creators. It does not make a partially written file safe to read before its writer finishes.

```dot
"Revision 7" -> "report-7.json" [label="join under root"]
"Writer A" -> "Exclusive open" [label="wx"]
"Writer B" -> "Exclusive open" [label="wx"]
"report-7.json" -> "Exclusive open" [label="one path"]
"Exclusive open" -> "One file" [label="winner"]
"Exclusive open" -> "EEXIST" [label="other writer"]
```

## Worked example

Start two identical export requests for revision 7. Do not require a particular winner. Wait for both writes to settle and count one success and one EEXIST. Parse the stored file to verify its content after the winner has closed it. Revision zero is permitted for the first snapshot, including an empty list. A negative revision fails before a filename is generated.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {join, basename} from "node:path";
import {tmpdir} from "node:os";
import {mkdtemp, writeFile, readFile, rm} from "node:fs/promises";

async function save(dir, revision, rows) {
  if (!Number.isSafeInteger(revision) || revision < 0)
    throw RangeError("invalid revision");
  const name = join(dir, "report-" + revision + ".json");
  await writeFile(name, JSON.stringify(rows), {flag:"wx",encoding:"utf8"});
  return name;
}
const dir = await mkdtemp(join(tmpdir(),"reports-"));
try {
  const results = await Promise.allSettled([
    save(dir,7,["CSS"]), save(dir,7,["CSS"])
  ]);
  const ok = results.filter(r => r.status === "fulfilled");
  const failed = results.filter(r => r.status === "rejected");
  assert.equal(ok.length,1);
  assert.equal(failed.length,1);
  assert.equal(failed[0].reason.code,"EEXIST");
  const text = await readFile(ok[0].value,"utf8");
  assert.deepEqual(JSON.parse(text),["CSS"]);
  console.log(basename(ok[0].value), text, failed[0].reason.code);
  const zero = await save(dir,0,[]);
  assert.equal(await readFile(zero,"utf8"),"[]");
  await assert.rejects(save(dir,-1,[]), RangeError);
} finally {
  await rm(dir,{recursive:true});
}
```

```text
report-7.json ["CSS"] EEXIST
```

## Reading the result

The observable output omits the random absolute directory and the nondeterministic job identity. That makes the assertion portable. Removing the exclusive flag can allow both calls to succeed. Inspect the number of fulfilled outcomes as well as final bytes because identical content can hide a race.

For large exports serialization duplicates the data in memory. Stream to a staging file and publish only after success when readers need complete snapshots. Publication and no-overwrite rules depend on the filesystem. Verify both for the deployment environment, especially shared storage.

## Interview questions

### Why avoid a literal slash between path segments?

Platform path rules differ. Use path utilities for filesystem names and URL APIs for network locations. A URL pathname alone can have encoded characters that need proper conversion.

### Does EEXIST prove the previous export is valid?

It proves the path is occupied. A crashed writer might have left incomplete data. Check an authoritative manifest or validate the stored content before declaring a duplicate successful.

### What changes if different jobs supply different rows for revision 7?

One still wins, but the loser may represent a conflicting request. Compare a recorded revision identity or content digest and report a conflict instead of silently accepting different results.

## Revision

Choose an explicit root, generate predictable filenames and arbitrate creation in one filesystem operation. Verify both outcomes and stored data.
