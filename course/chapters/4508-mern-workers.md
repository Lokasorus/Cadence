{"id": "mern-workers", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Worker threads for CPU work", "level": "Advanced", "tags": ["Move a CPU-heavy report off the request thread", "Node.js backend"], "prerequisites": "Event loop responsiveness and array processing", "related": ["mern-node-loop", "mern-node-errors"], "sources": {"Worker threads | Node.js v26.15.1 Documentation": "https://nodejs.org/api/worker_threads.html", "Don't Block the Event Loop (or the Worker Pool) | Node.js Learn": "https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop", "Errors | Node.js v26.15.1 Documentation": "https://nodejs.org/api/errors.html"}, "date": "2027-01-01"}

## Move a CPU-heavy report off the request thread

A planner computes a histogram of recorded study minutes. A large import keeps the main JavaScript thread occupied, delaying unrelated requests. Returning a promise from the calculation does not move the loop to another CPU. A worker thread can execute JavaScript in its own environment while the main thread continues handling other events.

A Worker starts another execution context. The parent sends initial data through workerData and listens for a result message, an error and termination. Values are normally copied by structured cloning. Transferring a dedicated ArrayBuffer instead gives the worker ownership of its bytes and detaches the original buffer. That avoids copying a large contiguous payload but prevents the sender from continuing to use it.

## Choose a completion contract

This worker produces one histogram and then exits. The parent remembers the message and only resolves after a clean exit with a result. An uncaught exception in the worker reaches the error listener and rejects the parent promise. An exit without a result is also a failure. The diagram separates the ownership transfer from the small return message.

```dot
"Parent array" -> "Worker" [label="transfer bytes"]
"Parent array" -> "Detached" [label="length zero"]
"Worker" -> "Three buckets" [label="scan minutes"]
"Three buckets" -> "Parent" [label="post counts"]
"Worker" -> "Reject job" [label="invalid sample"]
```

## Worked example

Group study lengths into under 15 minutes, 15 through 29 and 30 or more. Values 0 and 14 land in the first bucket. Values 15 and 29 land in the second. Values 30 and 60 land in the third. Empty input produces three zeros. A sample above the lab limit of 180 throws in the worker and must reach the caller as a rejected job.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {Worker, isMainThread, parentPort, workerData} from "node:worker_threads";

function histogram(samples) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData:samples, transferList:[samples.buffer]
  });
  return new Promise((resolve,reject) => {
    let result;
    worker.once("message", value => { result = value; });
    worker.once("error", reject);
    worker.once("exit", code => {
      if (code !== 0 || !result) reject(Error("worker incomplete"));
      else resolve(result);
    });
  });
}

if (isMainThread) {
  const input = new Uint16Array([0,14,15,29,30,60]);
  const pending = histogram(input);
  assert.equal(input.byteLength,0);
  const result = await pending;
  assert.deepEqual(result,[2,2,2]);
  console.log("buckets", result.join(","));
  assert.deepEqual(await histogram(new Uint16Array()),[0,0,0]);
  await assert.rejects(histogram(new Uint16Array([181])), /too long/);
  console.log("invalid job rejected");
} else {
  const buckets = [0,0,0];
  for (const minutes of workerData) {
    if (minutes > 180) throw RangeError("too long");
    buckets[minutes < 15 ? 0 : minutes < 30 ? 1 : 2]++;
  }
  parentPort.postMessage(buckets);
}
```

```text
buckets 2,2,2
invalid job rejected
```

## Reading the result

The branch on isMainThread prevents each worker from spawning another copy recursively. Only transfer a buffer the caller can surrender. Other views on the same buffer also become unusable. Validate external signed numbers before converting to an unsigned typed array because conversion can wrap values.

The histogram scan takes linear time and fixed bucket storage. For six numbers a new worker costs more than the calculation. The tiny fixture checks message flow and failure handling. For sustained workloads benchmark a bounded reusable pool, cap its queue and measure both job completion and main-thread responsiveness.

## Interview questions

### Does this use the same pool as file reads?

Worker threads run separate JavaScript environments. The libuv pool handles selected runtime operations. Increasing one pool does not automatically parallelize ordinary JavaScript on the main thread.

### What if the caller still needs the samples?

Clone them or transfer a dedicated copy and account for that memory. Sharing writable storage requires a synchronization protocol and changes the design significantly.

### How can a reusable worker report a bad job without exiting?

Catch expected input errors inside the job handler and send an error message with a job ID. Keep parent-side error and exit handlers for unexpected crashes and reject any affected in-flight work.

## Revision

Use dedicated workers for measured CPU bottlenecks. Choose copy or transfer deliberately. Observe messages, errors and exit and bound concurrent jobs.
