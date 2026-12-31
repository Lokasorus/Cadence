{"id": "hld-sse", "p": "system", "g": "Communication", "title": "Server-sent events", "level": "Intermediate", "tags": ["Stream job progress across an interrupted HTTP response", "Communication"], "prerequisites": "HTTP responses, text framing and event cursors", "related": ["hld-poll", "hld-websockets"], "sources": {"HTML Standard": "https://html.spec.whatwg.org/multipage/server-sent-events.html", "NGINX Reverse Proxy | F5 Documentation": "https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/"}, "date": "2026-12-31"}

## Stream job progress across an interrupted HTTP response

An export page needs progress updates, but the client only sends commands when creating or cancelling a job. Server-sent events, or SSE, let a browser receive a sequence of text events over one HTTP response. Keep the occasional command on an ordinary request. The server can publish individual updates without waiting for the browser to start another poll.

A browser EventSource connects to an event endpoint. The response uses the text/event-stream media type and UTF-8. A blank line terminates one event. Multiple data lines form one payload joined by newlines. The event field selects a named event type. An id field updates the last event identifier used for reconnection. A line beginning with a colon is a comment and can keep an otherwise quiet stream active.

```dot
"Export page" -> "GET status"
"GET status" -> "Progress 20%"
"Progress 20%" -> "Another GET"
"Another GET" -> "Progress 25%"
```

## Replay progress after reconnection

`POST /exports` creates a job. The worker writes `progress(job,sequence,percent,state)` and then notifies stream servers. `GET /exports/{job}/events` checks ownership, reads retained events newer than the supplied Last-Event-ID and continues with new commits. An automatic browser reconnect can include the last event ID. A freshly opened page may need a separately persisted cursor or the current job snapshot.

Disable unwanted response buffering on this route and flush each completed event. Verify proxy idle timeouts and compression behavior with a real stream. Use secure transport and a private access policy. Never put sensitive credentials in a query string. Stop the client subscription after a terminal event to avoid unwanted reconnects.

```dot
"Worker" -> "Progress log"
"Progress log" -> "SSE endpoint"
"SSE endpoint" -> "Streaming proxy" -> "Browser"
"Browser" -> "Reconnect with ID 2"
"Reconnect with ID 2" -> "SSE endpoint"
```

## Worked example

An export emits events 1, 2 and 3. The connection breaks after two complete frames and part of the third. A receiver should dispatch only the completed frames. It reconnects after ID 2 and receives event 3 in full. The code below implements a small single-line server encoder and a decoder for this restricted LF-delimited fixture. A browser application normally uses EventSource for the full standard.

With 15,000 streams, two updates/s and 120 bytes per framed update, allow 3.6 MB/s of outbound payload. Retaining ten minutes for 1,000 independent jobs at the same rate consumes about 144 MB before index overhead. Many viewers of one job can share a durable history.

## Implementation

Save as `hld-sse.py` and run `python hld-sse.py` with Python 3.11 or newer.

```python
from io import BytesIO

events = [(1, 20), (2, 55), (3, 100)]

def stream(after):
    if after < 0 or after > events[-1][0]:
        raise ValueError("unknown cursor")
    for seq, progress in events:
        if seq > after:
            kind = "done" if progress == 100 else "progress"
            yield f"id: {seq}\nevent: {kind}\ndata: {progress}\n\n".encode()

def frames(raw):
    fields = {}
    for line in BytesIO(raw):
        if line == b"\n":
            if "data" in fields:
                yield int(fields["id"]), fields["event"], int(fields["data"])
            fields = {}
        elif not line.startswith(b":"):
            key, _, value = line.decode().rstrip("\n").partition(": ")
            fields[key] = value

data = b": heartbeat\n\n" + b"".join(stream(0))
first = list(frames(data[:-2]))
print(first)
cursor = first[-1][0]
rest = list(frames(b"".join(stream(cursor))))
print(rest)
assert [seq for seq, _, _ in first + rest] == [1,2,3]
assert list(stream(3)) == []
```

```text
[(1, 'progress', 20), (2, 'progress', 55)]
[(3, 'done', 100)]
```

## Reading the result

The incomplete third frame is discarded. Seeing the text of its ID on the wire did not cause the decoder to dispatch it. The resumed stream returns the terminal event once. Parsing costs O(bytes). The fixture materializes its input to simulate interruption. A live implementation should buffer only a bounded partial frame and a bounded outgoing queue per connection.

SSE reconnection is transport assistance. A dispatched event does not prove a business transaction has completed on the client. Make progress rendering idempotent and recover from a fresh snapshot when the cursor falls outside retention. Measure delay from commit to browser receipt, concurrent streams, reconnects and buffered bytes per connection.

## Interview questions

### Why might every update arrive at once when the job finishes?

An application server, compression layer or reverse proxy may buffer output. Flush complete frames and measure arrival timestamps through the entire deployed path.

### How would you handle a slow reader?

Bound the outgoing queue. Coalesce replaceable percentages while preserving terminal state, or disconnect and resume from a durable position. Never silently drop events whose individual effects matter.

### How does SSE compare with WebSockets here?

SSE fits one-way text updates while existing HTTP commands cover create and cancel. Continuous client messages or binary frames can favor a duplex WebSocket. Both require explicit replay rules and bounded buffering.

## Revision

Terminate each SSE frame correctly, check the real streaming path and make the last complete event recoverable after a disconnect.
