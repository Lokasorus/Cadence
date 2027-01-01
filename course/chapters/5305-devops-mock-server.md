{"id": "devops-mock-server", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "HTTP integration and mock servers", "level": "Intermediate", "tags": ["Test the HTTP contract that a function stub skips", "Integration testing"], "prerequisites": "HTTP JSON and asynchronous JavaScript", "related": ["devops-boundaries", "mern-retry"], "sources": {"HTTP | Node.js v26.15.1 Documentation": "https://nodejs.org/api/http.html#serverclosecallback", "Assert | Node.js v26.15.1 Documentation": "https://nodejs.org/api/assert.html"}, "date": "2027-01-01"}

## Test the HTTP contract that a function stub skips

The planner asks a catalogue service for the title of a lesson. A stub returns Grid whenever the code requests lesson seven. The deployed client fails for a key containing a slash and a space. The stub never checked the actual request path. It replaced the very transformation that was broken.

A stub can supply a controlled value at a function boundary. A mock server accepts actual network requests and behaves according to a script. It can observe the method, raw path and selected headers. It can send error statuses and invalid bodies to exercise the client. It still has no knowledge of how the real provider is implemented unless you verify its contract against that provider.

## Keep the client real

Use the ordinary fetch implementation, a bounded wait and a loopback server assigned an ephemeral port. Represent the whole key as one encoded path segment. Parse the response as JSON only after checking its status. A 404 means no catalogue entry. A temporary server error leaves the answer unknown. Treating both cases as missing could delete a valid bookmark.

The arrows show why a narrow stub and a mock server answer different questions. The stub helps test fallback copy. The mock also observes the network representation and checks that the production client behaves consistently with the contract.

```dot
"Lesson key" -> "Stub" [label="direct value"]
"Lesson key" -> "HTTP client" [label="encode segment"]
"HTTP client" -> "Mock server" [label="GET and Accept"]
"Mock server" -> "Validate response"
"Validate response" -> "Title or error"
```

## Worked example

Take the literal key `css/grid 1`. The slash becomes %2F and the space becomes %20. The server should observe `/lessons/css%2Fgrid%201`. A successful response supplies a string title. Repeat with missing, busy and broken. The client returns null only for missing. The other two must fail with distinct diagnostics.

The local server records every path including the negative tests. The assertions inspect that record so the test cannot accidentally pass by returning hard-coded fixture data without sending a request.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import http from "node:http";
import {once} from "node:events";

async function lookup(base,key) {
  const res = await fetch(base+"/lessons/"+encodeURIComponent(key),{
    headers:{Accept:"application/json"},signal:AbortSignal.timeout(3000)
  });
  const text = await res.text();
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("catalogue "+res.status);
  const row = JSON.parse(text);
  if (typeof row?.title !== "string") throw new Error("invalid title");
  return row.title;
}
const calls = [];
const mock = http.createServer((req,res) => {
  calls.push([req.method,req.url,req.headers.accept]);
  const routes = new Map([
    ["/lessons/css%2Fgrid%201",[200,{title:"Grid"}]],
    ["/lessons/missing",[404,{}]],
    ["/lessons/busy",[503,{}]],
    ["/lessons/broken",[200,{title:7}]]
  ]);
  const [status,body] = routes.get(req.url) ?? [400,{}];
  res.writeHead(status,{"Content-Type":"application/json"});
  res.end(JSON.stringify(body));
});
mock.listen(0,"127.0.0.1");
await once(mock,"listening");
try {
  const base = "http://127.0.0.1:"+mock.address().port;
  assert.equal(await lookup(base,"css/grid 1"),"Grid");
  assert.equal(await lookup(base,"missing"),null);
  await assert.rejects(lookup(base,"busy"),/catalogue 503/);
  await assert.rejects(lookup(base,"broken"),/invalid title/);
  assert.equal(calls.length,4);
  assert.deepEqual(calls[0],["GET","/lessons/css%2Fgrid%201","application/json"]);
  console.log(...calls[0]);
  console.log("missing, unavailable and invalid separated");
} finally {
  mock.close();
  mock.closeAllConnections();
}
```

```text
GET /lessons/css%2Fgrid%201 application/json
missing, unavailable and invalid separated
```

## Reading the result

The server's route table uses literal expected strings. Building its keys with the same encoding helper as the client would let a shared bug pass. This small independent oracle also makes a missing header visible. The mock closes its listener and connections after the assertions.

The test does not cover a remote certificate, proxy normalization of encoded slashes or the provider's current schema. If the deployed gateway disallows encoded slashes, agree on a query parameter or a URL-safe identifier and update the provider contract as well.

## Interview questions

### Why check status before JSON shape?

An error response can have a different schema or plain text. Classify the HTTP failure first. A successful response still needs semantic validation.

### When is a simple stub better?

It isolates presentation or business rules with almost no setup. Move the boundary outward when the failing behavior involves serialization, headers or routing.

### How do you prevent the mock drifting from the provider?

Agree on a versioned contract and run its examples against a disposable provider build. Include error semantics and required request fields. A successful mock suite alone cannot confirm compatibility after the provider changes.

## Revision

Use the real client. Observe wire-level inputs. Distinguish absence from unavailability. Reconcile scripted responses with the actual provider.
