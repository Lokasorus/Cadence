{"id": "hld-websockets", "p": "system", "g": "Communication", "title": "WebSockets", "level": "Intermediate", "tags": ["Resume a live class feed after the connection drops", "Communication"], "prerequisites": "Duplex messaging, event IDs and reconnects", "related": ["websockets", "mc-pubsub", "hld-distributed"], "sources": {"IETF · RFC6455": "https://www.rfc-editor.org/rfc/rfc6455.html", "WebSocket - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/WebSocket"}, "date": "2026-12-31"}

## Resume a live class feed after the connection drops

A class chat receives announcements while students submit questions. Updates travel both ways, so a persistent bidirectional WebSocket is a reasonable delivery channel. A live connection still has a limited lifetime. A phone switches networks, a gateway restarts or a quiet connection times out. Restoring a socket alone says nothing about messages missed during that gap.

Separate the durable room history from connected subscribers. Assign each committed room event a monotonically increasing sequence. A client stores the last contiguous sequence it has applied. On reconnect it sends a room identifier and that position. The gateway authorizes the subscription and replays later events. Duplicates at or before the saved position are harmless if the client applies each event idempotently.

```dot
"Room publisher" -> "Gateway memory"
"Gateway memory" -> "Connected phone"
"Gateway memory" -> "Restart loses history"
```

## Close the gap between catch-up and live delivery

Store `event(room,sequence,author,client_id,body)` with unique room sequence and a uniqueness rule for each author's client operation in a room. Commit a submitted question before publishing. A retry with the same client ID returns the committed sequence. For history, support `GET /rooms/{id}/events?after=…` as a fallback.

On a live gateway subscribe to new events and buffer them before scanning durable history to a fixed high-water mark. Then drain buffered events above that mark in order and switch to live delivery. Detect sequence gaps and request a replay. Bound the buffer. If history has expired, return an explicit snapshot requirement. Authenticated production connections use secure WebSockets, validate the expected browser origin and recheck membership on protected actions.

```dot
"Room writes" -> "Durable event log"
"Durable event log" -> {"Gateway A" "Gateway B"}
"Gateway A" -> "Phone connected"
"Gateway B" -> "Reconnect after 2"
"Reconnect after 2" -> "Replay 3 and 4"
```

## Worked example

Four events exist. The phone has applied one and two. It reconnects after two and receives three and four. Reconnecting after four yields an empty batch. The program uses real loopback WebSockets and a fixed log with one public room. It demonstrates the resume exchange with an explicit batch boundary. Production live publication and authentication are separate responsibilities.

With 10,000 connected students and 32 KB of reserved queue memory per connection, budget 320 MB for queues alone. A room with 2,000 viewers receiving five 300-byte messages/s needs 3 MB/s outbound payload. The underlying log adds just 1,500 bytes/s for that room before indexes and replicas.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install websockets==15.0.1`.

Save as `hld-websockets.py` and run `python hld-websockets.py` with Python 3.11 or newer.

```python
# dependency websockets==15.0.1
import asyncio
import json
from websockets.asyncio.server import serve
from websockets.asyncio.client import connect

events = ["welcome", "start", "question", "answer"]

async def room(ws):
    after = json.loads(await ws.recv())["after"]
    if type(after) is not int or not 0 <= after <= len(events):
        await ws.close(code=1008, reason="invalid cursor")
        return
    for seq, body in enumerate(events, 1):
        if seq > after:
            await ws.send(json.dumps({"seq":seq, "body":body}))
    await ws.send(json.dumps({"end":len(events)}))

async def resume(url, cursor):
    received = []
    async with connect(url, proxy=None) as ws:
        await ws.send(json.dumps({"after":cursor}))
        async for raw in ws:
            event = json.loads(raw)
            if "end" in event:
                assert cursor == event["end"]
                return cursor, received
            if event["seq"] <= cursor:
                continue
            if event["seq"] != cursor + 1:
                raise ValueError("gap")
            received.append(event["body"])
            cursor += 1
    raise RuntimeError("disconnected before end")

async def main():
    async with serve(room, "127.0.0.1", 0) as server:
        port = server.sockets[0].getsockname()[1]
        url = f"ws://127.0.0.1:{port}"
        cursor, batch = await resume(url, 2)
        print(cursor, batch)
        print(await resume(url, cursor))
        assert batch == ["question", "answer"]

asyncio.run(asyncio.wait_for(main(), timeout=5))
```

```text
4 ['question', 'answer']
(4, [])
```

## Reading the result

The first connection returns the missing messages in order. The next asks after four and receives no additional content. This exercise scans O(n) events for each request. An index on room and sequence yields a seek plus O(k) work for k replayed events. Persist state changes and cursor progress together so a process crash cannot advance the cursor before applying the event.

Measure reconnect frequency, queue depth per connection and time behind the newest event. A slow subscriber can otherwise consume unbounded memory. Close the slow connection with a recoverable policy, retain the last confirmed cursor and retry with backoff. Coalesce disposable typing indicators separately from durable questions.

## Interview questions

### Why does TCP ordering fail to solve reconnects?

Ordering holds within an established connection. A replacement connection starts a new stream and has no inherent record of the application's last applied event.

### What if event five arrives during replay?

Buffer live events before reading the high-water mark. Deliver durable history through that mark, discard overlapping buffered duplicates and then continue from the next contiguous sequence.

### How do you scale a very popular room?

Partition subscribers across gateways while preserving a single ordering rule for the room. Fan out one committed event per interested gateway and distribute locally. Measure egress and slow-client pressure independently of log write rate.

## Revision

A socket carries the current exchange. A durable log, contiguous cursor and bounded catch-up procedure preserve continuity across connections.
