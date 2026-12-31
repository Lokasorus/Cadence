{"id": "hld-poll", "p": "system", "g": "Communication", "title": "Long polling", "level": "Intermediate", "tags": ["Hold one request open until a grade changes", "Communication"], "prerequisites": "HTTP timeouts, event loops and cursors", "related": ["hld-websockets", "mc-pubsub"], "sources": {"IETF · RFC6202": "https://www.rfc-editor.org/rfc/rfc6202.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Hold one request open until a grade changes

A results page checks for updates every two seconds. During a quiet hour almost every response says nothing changed. Increasing the interval lowers traffic at the cost of delayed updates. Long polling uses an ordinary HTTP request that waits for an eligible update or a bounded deadline. The client opens a replacement request after each response.

Specify `GET /grades/changes?after=41`. Authenticate the student and scope the cursor to that student's stream. If events exist, return a bounded page immediately. Otherwise wait up to 25 seconds, then return an empty page with the unchanged cursor. Send a no-store response for these private updates. Set intermediary and client timeouts above the hold duration, allowing time for transit and cleanup.

```dot
"Page" -> "Check at 0 seconds"
"Check at 0 seconds" -> "Empty"
"Empty" -> "Check at 2 seconds"
"Check at 2 seconds" -> "Empty again"
```

## Eliminate the check-then-sleep race

The grading service commits `change(student,sequence,grade_version)` alongside the new grade. Notifications wake interested handlers. A handler that first checks the log and only later registers its waiter may miss a notification in that gap. In one process, check the predicate and begin waiting under the same condition lock that publishers acquire. After every wakeup recheck the predicate. The log holds truth and a notification simply suggests looking again.

With several servers subscribe before a final durable check, then read the log again after a wakeup. Missing a wakeup may delay a response until the next poll, but retaining the log keeps the event recoverable. Remove disconnected waiters and avoid holding a database connection throughout the wait.

```dot
"Poll after 41" -> "Check durable changes"
"Check durable changes" -> "Wait with deadline" [label="empty"]
"Grade commit" -> "Wake waiter"
"Wait with deadline" -> "Recheck"
"Wake waiter" -> "Recheck"
"Recheck" -> "Page or timeout"
```

## Worked example

For 50,000 quiet clients a two-second polling interval creates about 25,000 requests/s. A 25-second long poll creates about 2,000 timeout responses/s under uniform timing. At 500 bytes per empty exchange, payload and headers together cost roughly 1 MB/s instead of 12.5 MB/s. The server still holds about 50,000 concurrent requests. At 8 KB of per-wait state that consumes 400 MB before socket buffers.

The program implements the waiting logic behind the HTTP endpoint for one stream. A test event makes the publication order deterministic. The timeout run uses zero seconds so it never depends on wall-clock scheduling.

## Implementation

Save as `hld-poll.py` and run `python hld-poll.py` with Python 3.11 or newer.

```python
import asyncio

class Changes:
    def __init__(self):
        self.log = []
        self.changed = asyncio.Condition()

    async def append(self, value):
        async with self.changed:
            self.log.append(value)
            self.changed.notify_all()

    async def poll(self, after, seconds, waiting=None):
        async with self.changed:
            if not 0 <= after <= len(self.log):
                raise ValueError("unknown cursor")
            if after == len(self.log):
                if waiting:
                    waiting.set()
                try:
                    async with asyncio.timeout(seconds):
                        await self.changed.wait_for(lambda: len(self.log) > after)
                except TimeoutError:
                    pass
            page = self.log[after:after+2]
            return after + len(page), page

async def main():
    feed = Changes()
    ready = asyncio.Event()
    pending = asyncio.create_task(feed.poll(0, 2, ready))
    await ready.wait()
    await feed.append("marked")
    print(await pending)
    print(await feed.poll(1, 0))
    for item in ("reviewed", "revised", "published"):
        await feed.append(item)
    print(await feed.poll(1, 0))
    print(await feed.poll(3, 0))
    assert await feed.poll(4, 0) == (4, [])

asyncio.run(main())
```

```text
(1, ['marked'])
(1, [])
(3, ['reviewed', 'revised'])
(4, ['published'])
```

## Reading the result

The first waiting caller wakes when the grade appears. The second receives an empty result without advancing. Three updates arriving between requests are returned in pages of two and one. Returning the end of the entire log as the first page's cursor would skip the final item.

An array page costs O(k) to copy k entries. Waking all w waiters costs O(w) and can create a burst. Partition notifications by stream and cap simultaneous polls per principal. Monitor active requests, early proxy timeouts, reconnect bursts and event age. Retry transport errors with bounded jitter. An ordinary empty success should simply begin another poll.

## Interview questions

### Can an event be lost between consecutive polls?

A durable stream can return events after the last applied cursor even when no request was waiting. A notification-only implementation has no such recovery path.

### Why avoid one blocked thread per client?

Thousands of sleeping threads consume memory and scheduling resources. Event-driven waiting still requires capacity for connections, timers and buffered responses, but it avoids one dedicated thread per request.

### When does long polling become inefficient?

When events are frequent, each delivery triggers another request and response header exchange. Batch updates, or switch to a persistent event stream for repeated server-to-client messages.

## Revision

Hold the HTTP request for a bounded time. Register safely, recheck durable state and advance only through events actually returned.
