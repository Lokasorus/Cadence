{"id": "mcp-transports", "p": "ai", "g": "Agentic AI", "title": "Transports", "level": "Intermediate", "tags": ["Separate a protocol message from the bytes that carry it", "MCP"], "prerequisites": "JSON-RPC requests, byte streams and HTTP", "related": ["mcp-architecture", "mcp-clients"], "sources": {"MCP · Transport overview": "https://modelcontextprotocol.io/specification/2026-07-28/basic/transports", "JSON-RPC 2.0 · Specification": "https://www.jsonrpc.org/specification", "MCP · July 2026 changes": "https://modelcontextprotocol.io/specification/2026-07-28/changelog"}, "date": "2027-01-01", "module": "MCP"}

## Separate a protocol message from the bytes that carry it

A local study server reads requests from a process stream. A remotely hosted version receives HTTP requests. Both need to interpret the same operation name, arguments and request identity. The transport determines where the bytes arrive and how the receiver identifies a complete message.

MCP uses JSON-RPC messages encoded as UTF-8. The standard input and output transport uses newline-delimited messages. Streamable HTTP uses HTTP requests and can return a JSON response or a stream of server-sent events. A client should interpret the response according to the actual transport and media type instead of treating every incoming byte chunk as a complete JSON document.

## Follow a request across boundaries

A request contains a method and an ID. The matching response carries the same ID. A notification has no request ID and does not expect a response. A transport read can end in the middle of a character or contain several complete frames. Buffer incomplete data and decode complete frames according to the selected binding.

The July 2026 MCP revision also requires per-request protocol metadata. Its HTTP binding mirrors selected information in headers. In a real implementation the official SDK handles this envelope. The exercise below isolates JSON-RPC framing and correlation so it can demonstrate every possible split point without a running server.

```dot
"Logical request" -> "UTF-8 JSON bytes"
"UTF-8 JSON bytes" -> "STDIO newline frame"
"UTF-8 JSON bytes" -> "HTTP message body"
"STDIO newline frame" -> "Recover JSON object"
"HTTP message body" -> "Recover JSON object"
"Recover JSON object" -> "Match request ID"
```

## Worked example

Encode a request containing a non-ASCII topic and a line break inside a string. JSON escaping keeps that line break inside the record. Append a second frame and feed the decoder every possible two-part split of the combined byte sequence. Compare the decoded operation with the same JSON object carried as an already-delimited HTTP body.

## Implementation

Save as `mcp-transports.py` and run `python mcp-transports.py` with Python 3.11 or newer.

```python
import json

def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

def lines(chunks, maximum=4096):
    buffer = bytearray()
    for chunk in chunks:
        for byte in chunk:
            if byte == 10:
                yield json.loads(buffer.decode("utf-8"))
                buffer.clear()
            else:
                if len(buffer) >= maximum:
                    raise ValueError("frame too large")
                buffer.append(byte)
    if buffer:
        raise ValueError("unfinished frame")

request = {"jsonrpc": "2.0", "id": 7, "method": "tools/call",
           "params": {"name": "search", "arguments": {"topic": "caf\u00e9\nnotes"}}}
reply = {"jsonrpc": "2.0", "id": 7, "result": {"matches": 2}}
wire = encode(request) + b"\n" + encode(reply) + b"\n"
assert wire.count(b"\n") == 2
for cut in range(len(wire)+1):
    decoded = list(lines([wire[:cut], wire[cut:]]))
    assert decoded == [request, reply]
http_body = encode(request)
assert json.loads(http_body) == decoded[0]
print(decoded[0]["method"], decoded[1]["id"])
print("split positions", len(wire)+1)
try:
    list(lines([wire[:-1]]))
except ValueError as error:
    print(error)
```

```text
tools/call 7
split positions 160
unfinished frame
```

## Reading the result

Every split produces the same two objects, including a split between the two UTF-8 bytes of the accented letter. The final test removes the last delimiter. The decoder refuses to interpret the trailing bytes as a complete record. The artificial transcript concatenates a request and its reply for testing. A real subprocess uses separate streams for each direction.

The Python decoder demonstrates a simplified framing rule. The sample payload omits the complete MCP metadata and uses a generic JSON-RPC result. It is not a replacement transport client. HTTP libraries handle their own message boundaries, content types and streaming. The next chapters exercise both real bindings through the SDK.

## Account for buffers

Processing one stream costs linear work in its byte length. The bound on an unfinished frame limits retained bytes per connection. The exhaustive split test intentionally repeats the work for each possible split and therefore takes quadratic time in this small fixture. For larger payloads combine representative boundary cases with randomized chunk sizes.

## Interview questions

### Why decode only complete line frames?

A multibyte character can cross a read boundary. Decoding arbitrary chunks independently may produce an error even though the full message is valid.

### Does an HTTP response always contain a single JSON result?

A Streamable HTTP server may return an event stream for a request. The client needs to interpret the actual response media type and correlate the eventual result.

### How does a request ID differ from an operation ID?

A request ID correlates one protocol exchange. A business operation ID can identify the same intended effect across several exchanges and retries.

## Revision

Separate operation semantics from transport framing. Respect encoding and boundaries, limit buffered data and correlate responses with the correct request.
