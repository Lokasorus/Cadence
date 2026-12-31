{"id": "hld-grpc", "p": "system", "g": "Communication", "title": "gRPC", "level": "Intermediate", "tags": ["Bound an internal course lookup with a caller deadline", "Communication"], "prerequisites": "HTTP/2 streams, contracts and deadlines", "related": ["hld-http-versions", "hld-graphql", "hld-faults"], "sources": {"Core concepts, architecture and lifecycle | gRPC": "https://grpc.io/docs/what-is-grpc/core-concepts/", "Quick start | Python | gRPC": "https://grpc.io/docs/languages/python/quickstart/"}, "date": "2026-12-31"}

## Bound an internal course lookup with a caller deadline

The catalog page needs a teacher name from another service. A local function would return a value or raise an exception in one process. A remote procedure call also crosses a network, can outlive the caller and can complete after the reply path disappears. A generated client makes the call easy to express but cannot erase these differences.

gRPC describes services in terms of named methods and request and response messages. A typical deployment defines them in a Protocol Buffers schema and generates client stubs and server interfaces. Unary calls carry one request and one response. Server streaming, client streaming and bidirectional streaming allow one or both sides to send a sequence. Use a unary lookup for one bounded teacher record. Use a stream for a long export only when the consumer can manage partial progress and cancellation.

```dot
"Page handler" -> "Teacher RPC"
"Teacher RPC" -> "Unbounded database wait"
"Unbounded database wait" -> "Caller already gone"
```

## Allocate the remaining deadline

Define `catalog.Teacher/Get` with a positive integer key and a reply containing a name and revision. The service owns `teacher(id,name,revision)`. A separate editor method updates the row conditionally and increments the revision. Read callers receive only authorized public fields. Treat a missing teacher differently from a temporarily unavailable dependency.

Suppose the page budget is 300 ms. Authentication has used 55 ms and final assembly needs 35 ms. At most 210 ms remains for the dependent call, including retries. Pass the remaining budget downstream and enforce it at the database too. In a replicated service reuse channels, bound in-flight work and propagate cancellation so abandoned requests release resources.

```dot
"300 ms budget" -> "Auth 55 ms"
"Auth 55 ms" -> "RPC up to 210 ms"
"RPC up to 210 ms" -> {"Teacher A" "Teacher B"}
"Teacher A" -> "Assembly 35 ms"
"Teacher B" -> "Assembly 35 ms"
```

## Worked example

At 1,200 lookups/s with 500-byte responses, application payload is 600 KB/s. At 50 ms average duration, around 60 lookups are active on average under stable traffic. A slowdown to 200 ms raises this to about 240. A directory of 100,000 entries at 500 bytes needs roughly 50 MB before indexes.

Run a real unary gRPC call on the loopback interface. The example uses generic handlers and UTF-8 JSON serialization to keep the program in one file. It deliberately omits schema generation. Production services normally share a versioned schema and use authenticated, encrypted channels. This fixture has no external endpoint.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install grpcio==1.76.0`.

Save as `hld-grpc.py` and run `python hld-grpc.py` with Python 3.11 or newer.

```python
# dependency grpcio==1.76.0
from concurrent.futures import ThreadPoolExecutor
import grpc
import json

def encode(value):
    return json.dumps(value).encode("utf-8")

def get_teacher(request, context):
    key = request.get("id") if isinstance(request, dict) else None
    if type(key) is not int or key <= 0:
        context.abort(grpc.StatusCode.INVALID_ARGUMENT, "positive ID required")
    if key != 7:
        context.abort(grpc.StatusCode.NOT_FOUND, "teacher absent")
    return {"name":"Ana", "revision":3}

with ThreadPoolExecutor(max_workers=2) as workers:
    server = grpc.server(workers)
    handler = grpc.unary_unary_rpc_method_handler(
        get_teacher, request_deserializer=json.loads, response_serializer=encode)
    service = grpc.method_handlers_generic_handler("catalog.Teacher", {"Get":handler})
    server.add_generic_rpc_handlers((service,))
    port = server.add_insecure_port("127.0.0.1:0")
    assert port > 0
    server.start()
    try:
        with grpc.insecure_channel(f"127.0.0.1:{port}") as channel:
            grpc.channel_ready_future(channel).result(timeout=3)
            get = channel.unary_unary("/catalog.Teacher/Get",
                                      request_serializer=encode,
                                      response_deserializer=json.loads)
            print(get({"id":7}, timeout=2))
            for key, expected in [(8,"NOT_FOUND"), (0,"INVALID_ARGUMENT")]:
                try:
                    get({"id":key}, timeout=2)
                    raise AssertionError("expected rejection")
                except grpc.RpcError as error:
                    assert error.code().name == expected
                    print(expected)
    finally:
        server.stop(0).wait()
```

```text
{'name': 'Ana', 'revision': 3}
NOT_FOUND
INVALID_ARGUMENT
```

## Reading the result

The first response carries the teacher and revision. A missing record and a malformed request produce distinct statuses. The two-second test timeout accommodates development hosts and is separate from the page's illustrative latency budget. The fixture tests status handling and a bounded call. It does not benchmark an actual cluster.

Serialization takes O(message bytes) and an indexed database lookup typically adds O(log n) work. Track method latency, active calls, deadline expiry and status counts. Retrying an invalid argument wastes budget. Retry a transient failure only when the operation is repeatable and time remains. A timed-out mutation may have committed and needs an operation identity.

## Interview questions

### Why reuse a channel?

A channel can manage underlying connections and multiplex calls. Recreating it per lookup adds connection setup and complicates load and lifecycle management.

### When does server streaming help?

A client can process early items without waiting for the entire result. Define ordering, resume tokens and an explicit end condition. Flow control cannot replace an application policy for slow consumers.

### How do you evolve a generated contract safely?

Add compatible fields, keep existing field numbers stable, reserve removed numbers and test old clients against new servers. Plan a separate version for changes that alter existing field meanings or required behavior.

## Revision

Budget a remote call as part of its caller's deadline. Make error categories explicit and distinguish a local stub invocation from a confirmed remote result.
