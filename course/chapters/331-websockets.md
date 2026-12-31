{"id": "websockets", "p": "book", "g": "Networks", "title": "WebSockets", "level": "Intermediate", "tags": ["Recovering a live scoreboard", "Networks"], "prerequisites": "HTTP, long-lived connections and message boundaries", "related": ["http", "tcp"], "sources": {"What are Long-Polling, Websockets, Server-Sent Events (SSE) and Comet? - Geeks": "https://www.geeksforgeeks.org/computer-networks/what-are-long-polling-websockets-server-sent-events-sse-and-comet/", "IETF · RFC 6455": "https://www.rfc-editor.org/rfc/rfc6455.html"}, "date": "2026-12-31"}

## Recovering a live scoreboard

A scoreboard that refreshes once per minute can miss the moment a match changes. Polling asks for updates periodically. Long polling lets the server hold a request until something changes or a timeout expires. Server-sent events provide a stream toward the client. WebSocket provides a persistent channel where either side can initiate messages, useful when viewers also send live reactions.

In the classic HTTP/1.1 handshake a client requests an upgrade and the server accepts with status 101. Subsequent frames carry data or control information. A message may span frames, and a TCP read need not align with either. Libraries handle framing and ping, pong and close control frames.

Reliable ordered bytes on one connection cannot tell a reconnected client what it missed. Give events monotonically increasing sequence numbers within a stream. Store the last applied number with the updated state. On reconnect request missing events or fetch a fresh snapshot if history has expired.

```dot
"Snapshot at 40" -> "Apply 41"
"Apply 41" -> "Disconnect"
"Disconnect" -> "Receive 43 · gap"
"Receive 43 · gap" -> "Replay 42 then 43" -> "Current score"
```

## Worked example

The snapshot at sequence 40 shows a score of 2. Event 41 adds one. After a disconnect the client sees event 43, a correction of minus one. Applying it immediately would skip a two-point event. Recover 42 and 43 together, then ignore the duplicate 43. The final score is 4.

## Implementation

Save as `websockets.py` and run `python websockets.py` with Python 3.11 or newer.

```python
def apply(state, event):
    last, score = state
    number, delta = event
    if number <= last:
        return state
    if number != last + 1:
        raise ValueError("gap")
    return number, score + delta

state = apply((40, 2), (41, 1))
try:
    state = apply(state, (43, -1))
except ValueError:
    print("resume after", state[0])
    for event in [(42, 2), (43, -1), (43, -1)]:
        state = apply(state, event)
        print(state)
assert state == (43, 4)
```

```text
resume after 41
(42, 5)
(43, 4)
(43, 4)
```

## Reading the result

The receiver stores two integers and uses constant work per event. Replaying k updates costs O(k) and depends on retained history. The local fixture demonstrates application recovery independently of the WebSocket library. A real server must scope sequence numbers to authorized subscriptions, cap queued messages and define what happens when a slow consumer falls behind.

## A second case · WebSockets, polling and SSE

Polling asks periodically whether state has changed. Server-sent events keep an HTTP response open and send a sequence of text events toward the browser. WebSockets support messages in both directions after setup. Choose based on how frequently data changes and whether the client also streams updates.

A score display polls every five seconds starting at second zero. It issues 12 requests before the minute ends, even if only three scores change. A push connection can send three change events after setup, with less waiting for the next poll.

Reconnects can miss events or deliver duplicates. Keep a durable event identifier and define how the client catches up.

## Interview questions

### When is SSE sufficient?

A news feed needs server-to-browser delivery. Ordinary HTTP requests can handle occasional user commands.

### Does a pong confirm the last score was saved?

It shows that the peer answered a protocol control frame. Durable processing needs an application acknowledgement.

### What if the history starts at 50 after a reconnect at 41?

Request a consistent snapshot with a watermark and then subscribe from that watermark. Buffer concurrent updates or support replay to close the race.

## Revision

Separate transport ordering, message framing, application acknowledgement and reconnect recovery.
