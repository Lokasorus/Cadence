{"id": "hld-kafka", "p": "system", "g": "Messaging", "title": "Kafka", "level": "Advanced", "tags": ["Track committed offsets when work finishes out of order", "Messaging"], "prerequisites": "Queues, append-only files, durable writes and consumer groups", "related": ["hld-queues", "mc-pubsub"], "sources": {"Apache Kafka · Design": "https://kafka.apache.org/41/design/design/", "Confluent · Python Kafka API": "https://docs.confluent.io/platform/current/clients/confluent-kafka-python/html/index.html", "librdkafka · Configuration": "https://github.com/confluentinc/librdkafka/blob/master/CONFIGURATION.md"}, "date": "2027-01-01"}

## Track committed offsets when work finishes out of order

A learning platform needs both progress reports and search updates from the same lesson activity. A destructive queue gives each message to one worker. Adding an independent search worker to that queue would divert some reports. Kafka lets each application maintain its own reading position in retained history. A new index can be rebuilt by reading that history from an earlier position, provided retention still covers it.

A topic is a named set of partitions. Each partition is an ordered log with offsets assigned by the broker. An offset locates a record within one partition. The same number in another partition describes unrelated work. Partition leaders handle writes, replicas copy them, and the acknowledgement policy determines how much confirmation the producer waits for. Even a replicated log needs a retention and recovery plan.

```dot
"Lesson service" -> "One work queue"
"One work queue" -> "Reports get A"
"One work queue" -> "Search gets B"
```

## Separate a fetch position from durable progress

`POST /attempts` produces `attempts.v1(studentId,attemptId,score,occurredAt)` keyed by student so related changes usually follow one partition. Changing the partition count can remap keys. Inside a conventional consumer group, one member owns a given partition at a time. Different groups each get their own offsets. Within a group, adding consumers beyond the partition count leaves extra members idle.

Fetch advances the client's position. Committing tells the group where to resume after a restart. Commit the next position after the completed prefix of delivered records. A consumer that processes offset 2 before offset 1 must remember the gap. Committing 3 immediately could omit record 1 after a crash. For compacted logs and filtered transactional reads, track the sequence actually delivered because consecutive visible offsets can have gaps.

```dot
"Attempts" -> "Partition 0"
"Attempts" -> "Partition 1"
"Partition 0" -> "Reports group"
"Partition 1" -> "Reports group"
"Partition 0" -> "Search group"
"Partition 1" -> "Search group"
```

## Worked example

Assume 8,000 events/s at peak and 2,000/s on average with 500 bytes per record. Peak input is 4 MB/s. Seven days need about 605 GB logical storage or 1.81 TB across three copies before indexes, compression and headroom. Two caught-up groups read about 8 MB/s combined at peak. If a measured worker sustains 1,500/s, six evenly loaded partitions are a minimum for the peak. One extremely active student can still dominate a partition.

The program runs a real producer and consumer against librdkafka's temporary mock broker on loopback. It explicitly assigns a partition and models the durable checkpoint in memory to isolate the completion algorithm. It does not exercise coordinator failover or group rebalancing.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install confluent-kafka==2.12.2`.

Save as `hld-kafka.py` and run `python hld-kafka.py` with Python 3.11 or newer.

```python
# dependency confluent-kafka==2.12.2
from confluent_kafka import Producer, Consumer, TopicPartition
from collections import deque
from time import monotonic

p = Producer({"test.mock.num.brokers": 1, "log_level": 0})
for key in ("A", "B", "C"):
    p.produce("attempts", value=key, partition=0)
assert p.flush(8) == 0
broker = next(iter(p.list_topics(timeout=5).brokers.values()))
c = Consumer({"bootstrap.servers": f"{broker.host}:{broker.port}",
              "group.id": "reports", "enable.auto.commit": False})

def fetch(start, count):
    c.assign([TopicPartition("attempts", 0, start)])
    end = monotonic() + 8
    records = []
    while len(records) < count and monotonic() < end:
        m = c.poll(0.2)
        if m is not None:
            if m.error():
                raise RuntimeError(m.error())
            records.append((m.offset(), m.value().decode()))
    assert len(records) == count
    return records

try:
    rows = fetch(0, 3)
    pending = deque(i for i, _ in rows)
    done = set()
    resume = 0
    for i in (0, 2):
        done.add(i)
        while pending and pending[0] in done:
            offset = pending.popleft()
            done.remove(offset)
            resume = offset + 1
        print("finished", i, "resume", resume)
    replay = fetch(resume, 2)
    assert replay == [(1, "B"), (2, "C")]
    print("replay", replay)
finally:
    c.close()
```

```text
finished 0 resume 1
finished 2 resume 1
replay [(1, 'B'), (2, 'C')]
```

## Reading the result

Completing A permits checkpoint 1. C finishes early and stays in the set. After restart both B and C return. Store a unique attempt ID with each report update to tolerate C appearing again. A per-partition deque gives amortized constant work per completion and space proportional to in-flight records. Bound it and pause fetching when a gap grows.

In production, commit only after durable effects. On revocation, stop dispatch, drain or cancel tasks and fence stale writes. Disable automatic commits when managing progress explicitly. Monitor group lag, oldest unfinished age, replication health and retention margin. Restrict topic write and group access separately and avoid placing personal details in keys. A simple task queue costs less operational effort when no consumer needs history.

## Interview questions

### Why can lag fall while user-visible results stay stale?

The group may checkpoint fetched data before applying it. Measure age at the serving index and compare applied event IDs with broker progress.

### Would idempotent production eliminate a duplicate database update?

Producer retries and consumer replay happen at different boundaries. Enforce an application event key inside the database transaction or use a suitable transactional sink.

### How could a slow key block unrelated students?

Its partition cannot advance the safe checkpoint past unfinished work. Limit per-key concurrency, isolate known heavy tenants and plan a migration barrier before changing partition routing.

## Revision

Key for required ordering, budget retained copies and commit the next safe position per partition. A replayable log shifts responsibility for duplicate effects to the processing boundary.
