{"id": "hld-invalidation", "p": "system", "g": "Caching", "title": "Invalidation", "level": "Advanced", "tags": ["Invalidate every view affected by one catalog edit", "Caching"], "prerequisites": "Versioned data, asynchronous delivery and transaction boundaries", "related": ["hld-cache-aside", "hld-write-through", "hld-micro"], "sources": {"Redis · Client-side caching": "https://redis.io/docs/latest/develop/reference/client-side-caching/", "Microsoft Azure · Cache-aside": "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2027-01-01"}

## Invalidate every view affected by one catalog edit

A teacher moves a course from the Monday schedule to Tuesday. The course detail refreshes correctly, yet the course still appears on Monday and is missing from Tuesday. Removing the detail key did exactly what the developer requested. The mistake was assuming a database row has only one cached representation.

Inventory the projections before designing a protocol. Here `GET /courses/{id}` returns a detail and `GET /schedule/{day}` returns a public day listing. A single `PUT /courses/{id}` changes `course(id,day,revision)`. The old and new day both participate. Reading only the new row after commit cannot tell the consumer which previous listing needs repair.

```dot
"Move course" -> "Delete detail key"
"Delete detail key" -> "Fresh detail"
"Monday list" -> "Stale membership"
"Tuesday list" -> "Missing addition"
```

## Carry the affected scope with the committed change

Update the row and record an outbox event containing course, old day, new day and a commit position in the same transaction. Dispatchers can retry events. Each worker keeps a minimum acceptable position per cached projection. For each affected key advance that minimum using max and discard entries built before it. A delayed event must never lower a minimum or remove a projection already built from a newer snapshot.

A day listing combines many courses. One course's private revision counter is not comparable to another's. This exercise uses a single database history and a comparable snapshot position on every projection. With sharded sources, use per-partition dependencies or a separate version authority for each affected listing. Include tenant and visibility boundaries when caching nonpublic data.

```dot
"Commit move at 8" -> "Outbox with old and new day"
"Outbox with old and new day" -> {"Detail 7" "Monday" "Tuesday"}
{"Detail 7" "Monday" "Tuesday"} -> "Reject older snapshots"
```

## Worked example

At position eight course seven moves Monday to Tuesday. At nine it moves again to Wednesday. Deliver nine first. Wednesday and Tuesday require at least nine. Monday still needs event eight because event nine contains no reference to Monday. Dropping all old events based on one global consumer maximum would miss that removal.

At 200 edits/s, at most three affected keys per move and ten workers, fan-out can reach 6,000 local key checks/s. At 160 bytes per delivered event, broadcasting whole events to ten workers uses about 320 KB/s. A hundred thousand position entries of 48 bytes require 4.8 MB per worker before map overhead.

## Implementation

Save as `hld-invalidation.py` and run `python hld-invalidation.py` with Python 3.11 or newer.

```python
class Projections:
    def __init__(self):
        self.minimum = {}
        self.cache = {}

    def install(self, key, position, body):
        current = self.cache.get(key, (-1, None))[0]
        if position < max(self.minimum.get(key, -1), current):
            return False
        self.cache[key] = (position, body)
        return True

    def changed(self, course, old, new, position):
        for key in {f"course:{course}", old, new}:
            self.minimum[key] = max(self.minimum.get(key, -1), position)
            if key in self.cache and self.cache[key][0] < self.minimum[key]:
                del self.cache[key]

p = Projections()
p.install("Mon", 7, [7])
p.install("Tue", 7, [])
p.changed(7, "Tue", "Wed", 9)
print("after event 9", sorted(p.cache))
p.install("Wed", 9, [7])
p.changed(7, "Mon", "Tue", 8)
p.changed(7, "Mon", "Tue", 8)
print("after retry", sorted(p.cache))
print("late fill", p.install("Tue", 8, [7]))
assert p.cache == {"Wed": (9, [7])}
assert p.minimum["Mon"] == 8 and p.minimum["Tue"] == 9
```

```text
after event 9 ['Mon']
after retry ['Wed']
late fill False
```

## Reading the result

The Monday entry survives until its own invalidation arrives. Tuesday rejects a snapshot from eight even though that snapshot represents a valid historical state. Wednesday survives the duplicate. Each event touches at most three keys and costs expected O(1) in this model. Larger dependencies may need versioned namespaces rather than deleting millions of keys individually.

In production serialize invalidation and publication for each key. Bound the lifetime of in-flight reads before discarding position metadata. A lost subscription requires durable replay or clearing the affected cache before trusting it again. Measure event delay, stale-fill rejections and oldest applied position. Use an authoritative read for permissions and other decisions that cannot wait for asynchronous delivery.

## Interview questions

### Why include the old day in the event?

It identifies a projection that lost a member. Querying the current course after a second move could return a third day and hide both earlier dependencies.

### Does deduplication mean dropping every event older than the largest seen?

Only when a later event fully supersedes earlier effects for the same scope. Here the older move affects Monday independently. Track event identities or use per-projection monotonic positions.

### How would a worker recover after losing its invalidation channel?

Stop serving uncertain entries. Replay from a durable position if retained or clear and refill from a source known to include the missing edits. Reestablish the subscription without leaving a gap during refill.

## Revision

Invalidate dependent projections, carry both sides of a move and reject fills older than each projection's own required position.
