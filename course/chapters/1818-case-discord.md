{"id": "case-discord", "p": "system", "g": "Case studies", "title": "Discord", "level": "Advanced", "tags": ["Page through a channel without creating an unbounded partition", "Case studies"], "prerequisites": "Partition keys, range reads and ordered IDs", "related": ["case-whatsapp", "hld-shard", "hld-wide"], "sources": {"Discord · How Discord stores trillions of messages": "https://discord.com/blog/how-discord-stores-trillions-of-messages", "Introduction | Apache Cassandra Documentation": "https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/"}, "date": "2027-01-01"}

## Page through a channel without creating an unbounded partition

A university community has thousands of quiet channels and one announcements channel that attracts nearly every student before registration. A single partition per channel gives convenient recent-history reads, yet its size grows for years. A partition per message spreads writes but turns a simple history request into many unrelated lookups. The storage boundary should follow the actual query.

Discord's engineering article discusses storing messages by channel and time bucket and managing hot partitions. This hypothetical design examines pagination across bucket boundaries. The bucket width, identifiers and cache behavior below are illustrative. Voice chat, moderation classifiers and global search are outside scope. Require durable sends, ordered history and membership checks after permission changes.

```dot
"Years of posts" -> "One channel partition"
"Latest page" -> "One channel partition"
"All readers" -> "One channel partition"
"One channel partition" -> "Hot oversized partition"
```

## Store the timeline in bounded ranges

`POST /channels/C/messages` checks membership and records a client operation ID. Assign a stable message ID with an ordering component at acceptance. Store `message(channel,bucket,id,author,bodyRef,revision)` using channel and time bucket as the partition key and descending ID as the ordering key. Store large attachments separately. After durable acceptance send a gateway event. A reconnect can fetch history if that event never arrives.

`GET /channels/C/messages?before=...` starts at the cursor's bucket and requests IDs strictly below the last delivered ID. Continue through older nonempty buckets until the page fills or a read-work budget runs out. Keep an ordered directory of nonempty buckets to skip long quiet intervals. Avoid an inconsistent directory that can permanently hide a delayed newly created bucket. Derive the bucket from the same ordering time used by the cursor.

During an announcement spike, coalesce identical recent-page misses and cache immutable references briefly. Recheck membership, edit versions and removals at delivery. Bucketing bounds partition size but every current write can still target one busy partition. Stripes inside a bucket distribute writes at the cost of merging multiple sorted runs.

```dot
"Accepted message" -> "Channel and day"
"Channel and day" -> "Current bucket"
"History cursor" -> "Current bucket"
"Current bucket" -> "Older nonempty bucket"
"Older nonempty bucket" -> "Fill page"
"Current bucket" -> "Fill page"
```

## Worked example

A channel averaging 50 messages/s of 800 bytes produces 3.456 GB/day before replicas. Hourly partitions bring the average to 144 MB, though event spikes may exceed that. At 3,000 peak writes/s the current bucket receives 2.4 MB/s. Ten thousand readers requesting 50 messages each second imply 400 MB/s of raw message bodies. Cache and fan-out budgets must account for reads independently of writes.

The example uses a single channel, small ten-unit buckets and monotonically ordered integer IDs. It seeks directly into sorted arrays and skips empty time ranges. A new message arrives between requests.

## Implementation

Save as `case-discord.py` and run `python case-discord.py` with Python 3.11 or newer.

```python
from bisect import bisect_left, insort
from collections import defaultdict

buckets = defaultdict(list)
directory = []

def add(key):
    group = key // 10
    if group not in buckets:
        insort(directory, group)
    row = buckets[group]
    pos = bisect_left(row, key)
    if pos == len(row) or row[pos] != key:
        row.insert(pos, key)

def page(before, limit):
    output = []
    pos = bisect_left(directory, (before - 1) // 10 + 1)
    while pos and len(output) < limit:
        pos -= 1
        row = buckets[directory[pos]]
        stop = bisect_left(row, before)
        start = max(0, stop - (limit - len(output)))
        output.extend(reversed(row[start:stop]))
    return output

for key in [3, 4, 21, 22, 22, 28, 30, 31]:
    add(key)
first = page(100, 3)
add(32)
second = page(first[-1], 3)
third = page(second[-1], 3)
print(first, second, third)
assert first + second + third == [31, 30, 28, 22, 21, 4, 3]
assert page(4, 1) == [3]
```

```text
[31, 30, 28] [22, 21, 4] [3]
```

## Reading the result

The first read crosses from bucket three to two. The second skips bucket one and continues in zero. The duplicate ID is stored once and the new ID 32 belongs on a refresh. With b buckets and at most m items in each, the initial seek costs O(log b) and each visited bucket needs O(log m) plus returned rows. Python list insertions can cost linear time. Real ordered storage handles the write path differently.

Watch tail latency per partition, reads per page, directory drift and concurrent fills. For low-volume channels a wider bucket reduces metadata overhead. Expire inaccessible cached results promptly and avoid logging private message text.

## Interview questions

### Why does time bucketing fail to remove every hotspot?

All readers of the newest page still converge on the active range. Read coalescing, cache replication or stripes address different dimensions of that load.

### What if a message arrives with a misleading device clock?

Derive ordering and bucket placement from a trusted service decision. Keep client time as separate display metadata where appropriate.

### Why use an exclusive message cursor instead of an offset?

Inserts at the head shift offsets. A strict boundary tied to the last delivered item continues below that item despite new messages.

## Revision

Partition for bounded ordered reads, paginate by an exclusive stable key and handle hot recent ranges separately from long-term growth.
