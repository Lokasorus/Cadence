{"id": "mern-shutdown", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Graceful shutdown and cancellation", "level": "Advanced", "tags": ["Drain accepted requests before a deployment stops the process", "Node.js backend"], "prerequisites": "HTTP server lifecycle and cancellation signals", "related": ["mern-http-server", "mern-cancel"], "sources": {"HTTP | Node.js v26.15.1 Documentation": "https://nodejs.org/api/http.html#serverclosecallback", "Timers | Node.js v26.15.1 Documentation": "https://nodejs.org/api/timers.html", "Process | Node.js v26.15.1 Documentation": "https://nodejs.org/api/process.html", "Global objects | Node.js v26.15.1 Documentation": "https://nodejs.org/api/globals.html"}, "date": "2027-01-01"}

## Drain accepted requests before a deployment stops the process

A release replaces a planner process while it is finishing a report. Calling process.exit as soon as a stop signal arrives can truncate the response. Waiting forever for a stalled operation can prevent the release from completing. Define a shutdown sequence with a clear admission rule, a time budget and a final outcome for work that cannot finish.

Closing the HTTP listener stops new connections. Existing handlers may still own sockets and unfinished operations. A graceful shutdown lets accepted work complete within a budget. After the deadline, signal cancellable operations to stop and return an explicit temporary failure if a response can still be written. Closing the listener and cancelling application work solve different problems.

## Make the two outcomes reproducible

This example starts two disposable servers in sequence. Each handler signals that it has accepted a request before the test initiates shutdown. In the first run the test releases a gate so work completes normally. In the second it leaves the gate closed and lets the deadline abort the wait. The handshake avoids guessing how long a server needs to start. The diagram starts after acceptance.

```dot
"Accepted request" -> "Stop admission" [label="server.close"]
"Stop admission" -> "Drain" [label="deadline active"]
"Drain" -> "200 ready" [label="gate opens"]
"Drain" -> "503 retry" [label="abort wait"]
"200 ready" -> "Closed" [label="response ended"]
"503 retry" -> "Closed" [label="response ended"]
```

## Worked example

For each run, issue a real loopback GET. Once the handler announces acceptance, close the listener. A one-second budget in the first case leaves room for the immediately released promise. In the second case a short 30 millisecond deadline is the only way the gate can settle. The handler returns retry and ends the response. Check the status, body and listener state rather than asserting exact elapsed milliseconds.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";

async function run(stall) {
  const accepted = Promise.withResolvers();
  const work = Promise.withResolvers();
  const controller = new AbortController();
  controller.signal.addEventListener("abort",
    () => work.reject(controller.signal.reason), {once:true});
  const server = createServer(async (req,res) => {
    accepted.resolve();
    res.setHeader("Connection","close");
    try {
      await work.promise;
      res.end("ready");
    } catch {
      res.writeHead(503, {"Retry-After":"1"});
      res.end("retry");
    }
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  let timer;
  try {
    const request = fetch("http://127.0.0.1:" + server.address().port);
    await Promise.race([accepted.promise, request]);
    const closed = new Promise(resolve => server.close(resolve));
    timer = setTimeout(() => controller.abort(), stall ? 30 : 1000);
    if (!stall) work.resolve();
    const response = await request;
    const body = await response.text();
    await closed;
    assert.equal(server.listening,false);
    assert.equal(response.status, stall ? 503 : 200);
    assert.equal(body, stall ? "retry" : "ready");
    console.log(response.status, body);
  } finally {
    clearTimeout(timer);
    if (server.listening) server.close();
    server.closeAllConnections();
  }
}
await run(false);
await run(true);
```

```text
200 ready
503 retry
```

## Reading the result

The cancellation listener rejects the controlled operation, which the handler observes inside try. The finally block clears the timer and disposes any remaining connections on these isolated test servers. The test directly initiates shutdown and uses a controlled promise. It does not send an operating system signal or model a database write.

A real process should mark itself unready, handle its platform stop signal once, stop consuming jobs, drain outstanding handlers and close shared clients after their final use. A hard deadline may also be required for uncooperative operations. Forced socket termination cannot undo a committed write. Use idempotency and reconciliation for retries with unknown outcomes.

## Interview questions

### Why wait for the acceptance signal?

Otherwise closing the server can win the race and reject the connection before the handler runs. That tests refusal of new work instead of draining existing work.

### Why clear the deadline timer?

A referenced timer can keep an otherwise idle Node process alive. Clearing it also prevents a late abort after success. Repeated shutdown signals should share one shutdown operation.

### How would a multi-request service extend the gate?

Track operations or request-specific controllers and remove them on completion. At the deadline signal only unfinished work. Keep a final policy for persistent connections and work that ignores cancellation.

## Revision

Stop admission, drain accepted work and bound the wait. Test both completion and cancellation using a proven in-flight request. Close shared dependencies last.
