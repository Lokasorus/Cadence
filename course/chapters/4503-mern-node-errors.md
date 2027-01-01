{"id": "mern-node-errors", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Async error propagation", "level": "Intermediate", "tags": ["Preserve the cause of a failed task import", "Node.js backend"], "prerequisites": "Async functions, promises and error handling", "related": ["mern-promises", "mern-node-loop"], "sources": {"Errors | Node.js v26.15.1 Documentation": "https://nodejs.org/api/errors.html", "File system | Node.js v26.15.1 Documentation": "https://nodejs.org/api/fs.html", "Using promises - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises"}, "date": "2027-01-01"}

## Preserve the cause of a failed task import

A scheduled import reports success even though its file is missing. A surrounding try block called an asynchronous function and returned before its promise rejected. A second fix caught every error and returned an empty array, making a malformed export indistinguishable from a valid empty one. Define which layer is allowed to translate a failure and which outcomes the caller must distinguish.

An error thrown by synchronous code inside a try block transfers control to catch. A rejection becomes a throw at the point where the promise is awaited. If a function returns a promise directly, a catch around the return expression can miss a later rejection. Await inside the scope that needs to translate the failure. A higher layer can then attach context while keeping the original error in cause.

## Preserve failure categories

This loader distinguishes missing files, invalid JSON and a well-formed document with the wrong shape. It validates that every task is a string. Empty arrays are legitimate. Other I/O failures receive a separate category. A production logger can inspect the cause while an API returns a safe category without exposing raw paths. The diagram follows the first failing stage for each input.

```dot
"Read export" -> "Missing" [label="ENOENT"]
"Read export" -> "Parse" [label="text"]
"Parse" -> "Bad JSON" [label="syntax"]
"Parse" -> "Check array" [label="value"]
"Check array" -> "Bad tasks" [label="wrong type"]
"Check array" -> "Accepted" [label="including empty"]
```

## Worked example

The first file contains one task. The next contains an empty array and returns zero. A single left bracket cannot be parsed, so SyntaxError becomes the cause of bad JSON. An array holding false parses but violates the element rule. Finally a nonexistent filename causes the filesystem promise to reject with ENOENT. Each category has its own assertion and the temporary folder is cleaned up in finally.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {mkdtemp, writeFile, readFile, rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";

async function load(path) {
  let text;
  try { text = await readFile(path, "utf8"); }
  catch (cause) {
    throw Error(cause.code === "ENOENT" ? "missing" : "read failed", {cause});
  }
  let data;
  try { data = JSON.parse(text); }
  catch (cause) { throw Error("bad JSON", {cause}); }
  if (!Array.isArray(data) || !data.every(t => typeof t === "string"))
    throw TypeError("bad tasks");
  return data;
}

const dir = await mkdtemp(join(tmpdir(),"study-load-"));
try {
  const path = join(dir,"tasks.json");
  for (const input of ['["Grid"]',"[]"]) {
    await writeFile(path, input);
    console.log("tasks", (await load(path)).length);
  }
  for (const [input, reason] of [["[","bad JSON"],["[false]","bad tasks"]]) {
    await writeFile(path, input);
    await assert.rejects(load(path), e => e.message === reason &&
      (reason === "bad JSON" ? e.cause instanceof SyntaxError : e instanceof TypeError));
    console.log(reason);
  }
  await assert.rejects(load(join(dir,"absent")), e =>
    e.message === "missing" && e.cause.code === "ENOENT");
  console.log("missing");
} finally {
  await rm(dir,{recursive:true});
}
```

```text
tasks 1
tasks 0
bad JSON
bad tasks
missing
```

## Reading the result

The error message expresses application meaning. The cause preserves diagnostic evidence. Replacing the awaited read with a bare promise assignment sends the wrong value into JSON.parse and can also leave a rejection unhandled. Read the first failing boundary before adding retries.

Reading the full file is simple for bounded inputs. Large imports need size limits or streaming and a policy for partially read records. Cleanup can itself fail. When preserving the primary exception matters, record cleanup failures separately rather than letting a second throw erase the first.

## Interview questions

### When is returning a promise directly correct?

It is fine when the caller owns rejection handling and the current scope has no cleanup that must wait. Await locally when translating errors or controlling resource lifetime.

### Can a try around setTimeout catch a later throw in its callback?

The original call stack has ended. Handle the error inside the callback or wrap the asynchronous operation in a promise that explicitly rejects.

### How should a batch handle one malformed file?

If files are independent, collect per-file results and quarantine invalid inputs. If they form one snapshot, stage all data and publish only after every validation succeeds.

## Revision

Await at the recovery boundary. Distinguish valid emptiness from failure, preserve causes and clean up resources on every exit.
