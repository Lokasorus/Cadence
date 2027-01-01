{"id": "mern-http-server", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "HTTP server lifecycle", "level": "Intermediate", "tags": ["Start, query and close a local task server", "Node.js backend"], "prerequisites": "HTTP methods, promises and streams", "related": ["mern-fetch", "mern-streams"], "sources": {"HTTP | Node.js v26.15.1 Documentation": "https://nodejs.org/api/http.html#serverclosecallback", "Anatomy of an HTTP Transaction | Node.js Learn": "https://nodejs.org/en/learn/http/anatomy-of-an-http-transaction", "Net | Node.js v26.15.1 Documentation": "https://nodejs.org/api/net.html"}, "date": "2027-01-01"}

## Start, query and close a local task server

A test starts a planner API and immediately sends a request. Sometimes the port is busy. Sometimes the call reaches the server before startup has completed. After the test prints success the Node process keeps running. A correct server example has to own the entire lifetime of its listening socket.

Creating an HTTP server registers a request handler. Listening asks the operating system to bind an address and port. Passing zero asks it to choose a free port, which avoids hard-coded collisions between tests. The listening event tells us when the chosen address is available. Bind to loopback for a standalone exercise so the service is local to this machine.

## One terminal response per path

The handler receives a request stream and a writable response. Parse the target against a known base and select by pathname. A missing resource yields 404. An unsupported method on a known resource yields 405 and an Allow header. A successful read returns a JSON document with its media type and encoded byte count. Each branch ends the response and returns so no later branch tries to write again.

```dot
"Listen on loopback" -> "Bound port" [label="listening"]
"Bound port" -> "Request handler" [label="HTTP request"]
"Request handler" -> "200 JSON" [label="GET tasks"]
"Request handler" -> "405 Allow GET" [label="POST tasks"]
"Request handler" -> "404" [label="unknown path"]
"200 JSON" -> "Close listener" [label="after tests"]
```

## Worked example

GET /tasks?view=short selects the tasks path and returns one Grid task. POST /tasks reaches a known path but cannot create anything in this read-only service. GET /absent tests the missing path. The client consumes every body. The final block closes the server even if an assertion fails. The chosen port stays out of the output because it varies across runs.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";

function send(res, status, value, extra={}) {
  const data = JSON.stringify(value);
  res.writeHead(status, {
    "Content-Type":"application/json",
    "Content-Length":Buffer.byteLength(data), ...extra
  });
  res.end(data);
}
const server = createServer((req,res) => {
  const path = new URL(req.url,"http://localhost").pathname;
  if (path !== "/tasks") return send(res,404,{error:"missing"});
  if (req.method !== "GET")
    return send(res,405,{error:"read only"},{Allow:"GET"});
  return send(res,200,[{id:7,title:"Grid"}]);
});

server.listen(0,"127.0.0.1");
await once(server,"listening");
try {
  const base = "http://127.0.0.1:" + server.address().port;
  for (const [method,path,status,body] of [
    ["GET","/tasks?view=short",200,[{id:7,title:"Grid"}]],
    ["POST","/tasks",405,{error:"read only"}],
    ["GET","/absent",404,{error:"missing"}]
  ]) {
    const res = await fetch(base + path,{method});
    assert.equal(res.status,status);
    if (status === 405) assert.equal(res.headers.get("allow"),"GET");
    const value = await res.json();
    assert.deepEqual(value,body);
    console.log(method,path,status,JSON.stringify(value));
  }
} finally {
  await new Promise((resolve,reject) =>
    server.close(e => e ? reject(e) : resolve()));
}
assert.equal(server.listening,false);
```

```text
GET /tasks?view=short 200 [{"id":7,"title":"Grid"}]
POST /tasks 405 {"error":"read only"}
GET /absent 404 {"error":"missing"}
```

## Reading the result

The test uses a real local socket. Starting the client only after listening removes the startup race. Matching the entire raw URL instead of pathname would reject the first request because of its query string. Checking both body and status catches accidental success responses containing an error object.

Closing the listener stops accepting new connections. Active operations can delay shutdown, so production code also needs request deadlines and a drain policy. This tiny trusted fixture assumes valid request targets and uses a fixed in-memory payload. A public server needs validation, request limits and explicit handling of malformed inputs.

## Interview questions

### Why avoid probing a port and then opening it?

Another process could bind between the two operations. Let the operating system allocate the port during listen and read the actual address afterward.

### Why do headers already sent errors occur?

A handler may emit a response and continue into another branch. Give each request one response owner and return after terminal writes. Streaming failures after headers need a different recovery policy.

### How would you test startup failure?

Hold a loopback port with one test server, attempt a second bind and assert the expected address-in-use error. Close both resources in cleanup and avoid relying on a particular global port number.

## Revision

Bind deliberately, wait for readiness, consume and validate response bodies and close the server on success and failure.
