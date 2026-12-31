{"id": "hld-transport", "p": "system", "g": "Communication", "title": "TCP and UDP", "level": "Intermediate", "tags": ["Choose different delivery rules for position updates and final results", "Communication"], "prerequisites": "Ordered byte streams, datagrams and backpressure", "related": ["tcp", "udp", "hld-http-versions"], "sources": {"IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html", "IETF · RFC 768": "https://www.rfc-editor.org/rfc/rfc768.html", "IETF · RFC8085": "https://www.rfc-editor.org/rfc/rfc8085.html"}, "date": "2026-12-31"}

## Choose different delivery rules for position updates and final results

A coaching application displays a runner's latest position and later records a verified finish. A delayed position from five seconds ago can be less valuable than a newer one. Losing a finish record has a different cost. Start with what information can be discarded before choosing a transport.

TCP supplies reliable, ordered bytes while the connection remains viable. It does not preserve the application's write boundaries. Two sends can arrive in one read or one send can span several reads. Define a length or delimiter and enforce a maximum message size. A TCP acknowledgement says that bytes arrived at the receiving transport. Only a durable application receipt confirms a recorded finish.

```dot
"Position 1" -> "One ordered stream"
"Position 2" -> "One ordered stream"
"Finish" -> "One ordered stream"
"One ordered stream" -> "Wait for earlier bytes"
```

## Separate disposable updates from durable commands

UDP preserves datagram boundaries. Delivery, ordering and duplicate suppression are outside its basic contract. For independent position snapshots attach a session epoch and sequence. Keep only a newer sequence within the active epoch. A full snapshot can replace a missing predecessor. Deltas require a baseline and a recovery strategy. Use an established secure transport and congestion control appropriate to the deployment. Raw UDP alone provides neither.

A reliable finish endpoint `PUT /sessions/{id}/finish` checks the authenticated owner and records `finish(session,operation,time)` with a unique operation identity. `GET /sessions/{id}` can return the last accepted snapshot and a separately confirmed result. Retries of the finish request need stable identity even over reliable transport. The two paths can fail independently.

```dot
"Runner" -> "Position snapshots"
"Position snapshots" -> "Latest sequence only"
"Runner" -> "Reliable finish request"
"Reliable finish request" -> "Durable receipt"
{"Latest sequence only" "Durable receipt"} -> "Race view"
```

## Worked example

For 2,000 runners at five snapshots/s, peak input is 10,000 datagrams/s. A 120-byte payload contributes 1.2 MB/s before headers. Storing the latest payload per runner takes about 240 KB before map overhead. Retaining every snapshot for an hour takes 4.32 GB.

The program handles arbitrary TCP read boundaries with a two-byte network-order length. It then consumes snapshots in observed arrival order. A duplicate, a delayed packet and an old session must leave the current position alone.

## Implementation

Save as `hld-transport.py` and run `python hld-transport.py` with Python 3.11 or newer.

```python
import struct

def messages(parts):
    buffer = bytearray()
    for part in parts:
        buffer.extend(part)
        pos = 0
        while len(buffer) - pos >= 2:
            size = struct.unpack_from("!H", buffer, pos)[0]
            if size > 1024:
                raise ValueError("frame too large")
            if len(buffer) - pos < size + 2:
                break
            pos += 2
            yield bytes(buffer[pos:pos+size])
            pos += size
        del buffer[:pos]
    if buffer:
        raise ValueError("truncated frame")

def frame(body):
    return struct.pack("!H", len(body)) + body

data = frame(b"start") + frame(b"finish")
for split in range(len(data)+1):
    assert list(messages([data[:split], data[split:]])) == [b"start", b"finish"]
print(list(messages([data[:1], data[1:8], data[8:]])))
try:
    list(messages([data[:-1]]))
except ValueError as exc:
    print(exc)

latest = (-1, None)
for epoch, seq, pos in [(3,1,10),(3,4,40),(3,2,20),(3,4,40),(2,9,90)]:
    if epoch == 3 and seq > latest[0]:
        latest = (seq, pos)
print(latest)
assert latest == (4, 40)
```

```text
[b'start', b'finish']
truncated frame
(4, 40)
```

## Reading the result

Every split yields the same two messages. An incomplete tail becomes an explicit error at end of stream. Snapshot four wins even though a numerically larger sequence arrives from an earlier session. The sequence comparison assumes no wrap within a session. Set a fresh epoch when resetting counters.

The parser examines the input and copies completed payloads, with bounded leftover state under the frame limit and bounded read sizes. Snapshot replacement costs O(1) per runner after lookup. Measure age of displayed data, sequence gaps and confirmed finish latency separately. Slow the sender under congestion and expire stale positions instead of implying continued movement.

## Interview questions

### When is dropping an old update incorrect?

A packet containing a delta, a payment instruction or a sequence of necessary actions may contribute irreplaceable state. Require reliable recovery or periodic full snapshots with an explicit gap policy.

### Why put a bound on frame length?

A bad length can force excessive buffering or delay detection of a broken peer. Check the declared size before waiting for the whole payload and apply a read deadline.

### Can one modern connection support both requirements?

A protocol with reliable streams and an optional datagram facility can carry separate classes of traffic. The application still needs explicit freshness, authentication, congestion behavior and durable finish receipts.

## Revision

Design around what may arrive late, be repeated or disappear. Frame streams explicitly and make disposable snapshots independently meaningful.
