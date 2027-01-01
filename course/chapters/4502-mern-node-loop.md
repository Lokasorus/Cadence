{"id": "mern-node-loop", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Event loop and worker pool", "level": "Intermediate", "tags": ["Keep a file import from monopolizing the service", "Node.js backend"], "prerequisites": "Browser tasks, promises and synchronous loops", "related": ["mern-loop", "mern-node-modules"], "sources": {"Don't Block the Event Loop (or the Worker Pool) | Node.js Learn": "https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop", "The Node.js Event Loop | Node.js Learn": "https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick", "File system | Node.js v26.15.1 Documentation": "https://nodejs.org/api/fs.html", "Timers | Node.js v26.15.1 Documentation": "https://nodejs.org/api/timers.html"}, "date": "2027-01-01"}

## Keep a file import from monopolizing the service

A request handler starts an asynchronous file read and then scores a huge list in a tight JavaScript loop. Another request waits even though the disk operation was asynchronous. The read can progress outside the JavaScript thread. The JavaScript callback that consumes its result still needs a turn on that thread.

Node coordinates timers, network readiness and other callbacks through an event loop. Many asynchronous filesystem operations use a bounded worker pool supplied through libuv. Operating system networking facilities can report readiness without dedicating a worker to each socket. A JavaScript loop in a request handler does not automatically run in that worker pool. Adding async to the function signature also leaves its synchronous work on the calling thread.

## Test responsiveness without fragile timing assertions

Use an immediate callback as a marker for another turn of the loop. A synchronous calculation cannot let that callback run midway. A cooperative calculation breaks the same work into chunks and awaits a promise-based immediate between chunks. This gives other eligible callbacks an opportunity to run. The two paths in the diagram compute the same sum. The difference is when a waiting observer can participate.

```dot
"Score 1 to 10000" -> "Tight loop" [label="one turn"]
"Tight loop" -> "Observer later" [label="return"]
"Score 1 to 10000" -> "Ten chunks" [label="1000 each"]
"Ten chunks" -> "Observer between" [label="yield"]
"Observer between" -> "Same sum" [label="resume"]
```

## Worked example

The first chunk sums one through 1000 to 500500. At that boundary the chunked version yields. The observer registered first can run before scoring finishes. The full result in both cases is 50005000. A concurrent filesystem read of this module confirms that the input contains source text. Its position relative to the observer is deliberately unconstrained because completion timing varies.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {setImmediate as yieldTurn} from "node:timers/promises";

async function sum(n, chunk) {
  if (!Number.isSafeInteger(chunk) || chunk < 1)
    throw RangeError("invalid chunk");
  let total = 0;
  for (let i = 1; i <= n; i++) {
    total += i;
    if (i < n && i % chunk === 0) await yieldTurn();
  }
  return total;
}
const file = readFile(new URL(import.meta.url), "utf8");
for (const chunk of [10000, 1000]) {
  let observed = false;
  const marker = yieldTurn().then(() => { observed = true; });
  const value = await sum(10000, chunk);
  assert.equal(value, 50005000);
  assert.equal(observed, chunk === 1000);
  console.log(chunk, value, observed);
  await marker;
}
assert.ok((await file).includes("function sum"));
assert.equal(await sum(0, 1), 0);
await assert.rejects(sum(10, 0), RangeError);
```

```text
10000 50005000 false
1000 50005000 true
```

## Reading the result

In the single-chunk run the async function returns through a promise, but its continuation can run before the immediate marker. Replacing yieldTurn with Promise.resolve repeatedly would also keep continuations in the microtask queue. A resolved promise is a poor tool for intentionally yielding to the event loop.

Chunking adds scheduling overhead and leaves total CPU work essentially unchanged. Choose a chunk size by measuring request latency under load. A costly calculation that remains slow even in small chunks is a candidate for dedicated JavaScript workers. Pool saturation from many filesystem operations is a separate diagnosis.

## Interview questions

### Does every asynchronous call consume a worker?

No. Network readiness can be managed by operating system facilities. Identify the actual implementation before changing pool capacity.

### Why omit a fixed ordering between disk completion and the immediate?

File size, caches and scheduling vary. Assert the required result and the guaranteed ordering inside the controlled example. A timing benchmark needs repeated samples on a specified host.

### How would you distinguish worker saturation from a blocked loop?

Compare event-loop delay with latencies for operations known to use the pool. A responsive loop alongside slow file reads suggests investigating storage and pool contention. High delay across unrelated callbacks points toward long JavaScript turns too.

## Revision

Separate work execution from callback delivery. Yield between bounded chunks, test invariants without timing guesses and measure the actual bottleneck.
