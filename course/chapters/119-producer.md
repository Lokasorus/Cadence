{"id": "producer", "p": "book", "g": "Operating systems", "title": "Producer-consumer", "level": "Intermediate", "tags": ["Bounded buffers and shutdown", "Operating systems"], "prerequisites": "Conditions and queue operations", "related": ["monitor", "ipc", "semaphores"], "sources": {"Producer Consumer Problem in C - GeeksforGeeks": "https://www.geeksforgeeks.org/c/producer-consumer-problem-in-c/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Bounded buffers and shutdown

A downloader produces pages in bursts. A slower text extractor consumes them one at a time. An unbounded queue hides the mismatch until memory runs out. A bounded queue makes the producer wait or reject work when the agreed capacity is exhausted. That feedback is called backpressure.

For capacity C, occupancy stays between zero and C. Producers wait for space and consumers wait for data. The queue must change its contents and notify waiters under a consistent lock. A separate “is full” check followed by insertion races with other producers. Use the queue operation itself to reserve the slot.

Dequeue and completion are different milestones. Removing a page frees buffer space even though processing can still fail. A completion counter lets the producer wait for work to finish after the queue has drained.

```dot
"Download" -> "Two-slot queue" -> "Extract text" -> "Acknowledge"
"Two-slot queue" -> "Full · producer waits" -> "Download"
"End marker" -> "Two-slot queue"
```

## Worked example

Send 2, 3 and 4 through two slots. The consumer records squares. A unique stop object goes after the last item. If both slots are full the next put waits until a get removes an item. The exact overlap varies, but a single FIFO consumer produces 4, 9 and 16 in order.

## Implementation

Save as `producer.py` and run `python producer.py` with Python 3.11 or newer.

```python
from queue import Queue
from threading import Thread

buffer = Queue(maxsize=2)
stop = object()
results = []
def consume():
    while True:
        item = buffer.get()
        try:
            if item is stop:
                return
            results.append(item*item)
        finally:
            buffer.task_done()

worker = Thread(target=consume)
worker.start()
for item in (2,3,4,stop):
    buffer.put(item)
buffer.join()
worker.join()
print(results)
assert results == [4,9,16]
```

```text
[4, 9, 16]
```

## Reading the result

The finally block acknowledges the stop item as well. Omitting that acknowledgement would leave join waiting. With n fixed-size inputs, processing costs O(n), buffered work O(C) and the saved result list O(n). A production consumer needs a failure policy. If the only worker dies, future puts can block forever. Supervise the worker and propagate failures to the producer.

## A second case · Condition variables and producer–consumer

The condition is a fact about shared state, such as a queue having space. A condition variable lets a thread sleep while that fact is false. Producers update the queue under its mutex and notify consumers. The waiting thread must own the mutex again before consulting the queue.

Two items occupy a six-slot queue. Offering seven items fills four slots and defers three. If a consumer removes two and wakes the producer, it can enqueue two more, leaving one deferred.

Notifications do not accumulate like permits. Checking the predicate in a loop covers both unexpected wakeups and races with other awakened consumers.

## Interview questions

### Why not use None as a stop marker?

It works only if None cannot be valid data. A unique object makes the contract explicit for an in-process queue. Across processes use a serializable tagged message.

### How do several consumers stop?

After all producers finish, send one terminal message per consumer or use a supported queue shutdown protocol. A single sentinel can leave other consumers blocked.

### Does a larger queue improve steady throughput?

It absorbs longer bursts but cannot increase the service rate of a saturated extractor. It can also increase the time a page waits before processing.

## Revision

Bound the backlog, acknowledge every dequeued entry and plan both normal completion and worker failure.
