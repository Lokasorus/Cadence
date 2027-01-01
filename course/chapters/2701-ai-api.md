{"id": "ai-api", "p": "ai", "g": "Generative AI", "title": "APIs", "level": "Intermediate", "tags": ["Put a stable application contract in front of a changing model", "Production"], "prerequisites": "HTTP, JSON and model inference", "related": ["opt-inference", "llm-instruction", "llm-structured"], "sources": {"IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "FastAPI · Request body": "https://fastapi.tiangolo.com/tutorial/body/", "AWS Builders’ Library · Timeouts, retries and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2027-01-01", "module": "Production"}

## Put a stable application contract in front of a changing model

A mobile study app needs a one-sentence explanation of a concept. The application may change providers, move a model on-device or add retrieval. If the mobile interface depends directly on one provider's message format, each change forces a client update. A narrow application API can describe the task, the accepted input and what the client can rely on.

## Define the boundary

For a short explanation endpoint accept one topic and a supported audience. The server owns the model, instruction template, time budget and allowed tools. A successful response contains the explanation and a stable revision identifier. A rejected input, unavailable model and unsupported topic are distinct outcomes. A caller should be able to decide whether to correct a field, try again later or ask for a different topic.

Input validation happens before an expensive model call. Bound request size before parsing and validate the object type and fields. For real traffic authenticate the caller, enforce access to any referenced sources and rate-limit expensive work. Keep provider credentials on the server. Do not return raw provider exceptions or confidential request contents in error messages.

## Separate transport from generation

An adapter translates the approved application request into a provider-specific call. Normalize success, timeout, refusal and partial completion. A transport success alone does not mean that the answer is complete. Check the response contract before returning it. A narrow deterministic adapter makes it possible to test the HTTP boundary independently from output quality.

```dot
"Study client" -> "POST /v1/explain"
"POST /v1/explain" -> "Validate topic"
"Validate topic" -> "Teaching adapter"
"Validate topic" -> "Typed input error"
"Teaching adapter" -> "Versioned response"
```

## Worked example

Build a real loopback HTTP server with one exact topic backed by a reviewed answer. Start it on a system-assigned port, send three requests and shut it down in a finally block. The adapter deliberately has a finite catalog so missing evidence can be tested without contacting a model.

## Implementation

Save as `ai-api.py` and run `python ai-api.py` with Python 3.11 or newer.

```python
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from urllib.request import Request, urlopen
from urllib.error import HTTPError

def explain(obj):
    if type(obj) is not dict or set(obj) != {"topic", "audience"}:
        return 422, {"error": "fields"}
    topic = obj["topic"]
    if obj["audience"] != "intro" or type(topic) is not str or not topic.strip():
        return 422, {"error": "input"}
    if topic.strip().casefold() != "queue":
        return 200, {"status": "unsupported"}
    return 200, {"status": "ok", "answer": "The first item in leaves first.",
                 "revision": "catalog-1"}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length", "-1"))
            if self.path != "/v1/explain":
                code, data = 404, {"error": "route"}
            elif not 0 <= size <= 4096:
                code, data = 413, {"error": "size"}
            else:
                code, data = explain(json.loads(self.rfile.read(size)))
        except (ValueError, UnicodeError):
            code, data = 400, {"error": "json"}
        payload = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

server = HTTPServer(("127.0.0.1", 0), Handler)
thread = Thread(target=server.serve_forever)
thread.start()
try:
    url = f"http://127.0.0.1:{server.server_port}/v1/explain"
    for topic in ["queue", "heap", ""]:
        raw = json.dumps({"topic": topic, "audience": "intro"}).encode()
        try:
            reply = urlopen(Request(url, raw, {"Content-Type": "application/json"}), timeout=3)
        except HTTPError as exc:
            reply = exc
        with reply:
            print(reply.status, json.load(reply))
finally:
    server.shutdown()
    server.server_close()
    thread.join()
```

```text
200 {'status': 'ok', 'answer': 'The first item in leaves first.', 'revision': 'catalog-1'}
200 {'status': 'unsupported'}
422 {'error': 'input'}
```

## Reading the result

The first request returns a reviewed answer. The second is a valid request with no supported catalog entry. The third is invalid and never reaches the lookup. The first two share HTTP success but differ in their application status. A client that displays the answer field unconditionally will fail on the second case.

The example tests a local HTTP boundary. Python's teaching server is unsuitable for public deployment. A deployed version needs a maintained application server, authenticated transport, request deadlines, concurrency control and operational monitoring. Replacing the catalog with a model also requires output validation and evaluation of unsupported answers.

## Interview questions

### Why version the route and the answer source separately?

The route describes the consumer-facing interface. The source revision identifies which logic supplied the content. An internal model update can preserve the same client contract.

### Should every failed generation be retried?

A temporary transport failure may allow a bounded retry. Invalid inputs, unsupported requests and explicit refusals need different handling. Account for any provider cost already incurred.

### What should a mobile client store?

Keep only the fields needed for the user-visible answer and approved history, including source identity when relevant. Exclude provider credentials and internal diagnostics.

## Revision

Validate inputs early, isolate provider behavior behind an adapter and distinguish HTTP completion from an answer the application can display.
