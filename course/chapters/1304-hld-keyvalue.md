{"id": "hld-keyvalue", "p": "system", "g": "Databases", "title": "Key-value", "level": "Intermediate", "tags": ["Design a key that matches a draft's ownership and lifetime", "Databases"], "prerequisites": "Hash maps, expiration and conditional updates", "related": ["hld-document", "mc-cart"], "sources": {"Redis Strings | Docs": "https://redis.io/docs/latest/develop/data-types/strings/", "Core components of Amazon DynamoDB - Amazon DynamoDB": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.CoreComponents.html", "DeCandia et al. · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf"}, "date": "2026-12-31"}

## Design a key that matches a draft's ownership and lifetime

A student saves an unfinished form and returns an hour later. The application nearly always knows the exact owner and form. It rarely needs to search the body. A key-value store fits this access pattern because one complete key identifies one value. The key design determines which facts can be located directly and which requests would require a secondary index or scan.

Use a tuple of tenant, authenticated student and form as the logical key. The value contains a version, payload and absolute expiry. Validate each component and use a canonical representation. Naively joining arbitrary components with a separator can map two logical identities to one string. The example uses tuples and deliberately separates two tenants with the same student and form IDs.

```dot
"Tenant A / student 7" -> "draft 7"
"Tenant B / student 7" -> "draft 7"
"draft 7" -> "Collision"
```

## Separate validity from physical deletion

`GET /forms/{form}/draft` derives the tenant and student from authentication and returns an active draft or absence. A successful `PUT` carries the last version seen and a required lifetime. Use a conditional write against the current version. Two devices reading version 3 cannot both replace it unconditionally. Expiring a value does not necessarily remove it from memory immediately. Enforce expiry when evaluating reads and writes.

If version numbers restart after expiry, a delayed version-one write might replace a different lifetime that also reached version one. Allocate new versions from a monotonic sequence or use unique incarnation identifiers. The fixture has one serialized writer and a global counter. A replicated implementation needs a durable conditional primitive with the promised consistency.

```dot
"Authenticated principal" -> "Tenant + student + form"
"Tenant + student + form" -> "Key lookup"
"Key lookup" -> "Check expiry"
"Check expiry" -> "Compare version" [label="active"]
"Check expiry" -> "Create only" [label="absent"]
```

## Worked example

At time zero save a draft for tenant A that expires at ten. At time ten read it as absent, then create a new draft for that key. A delayed operation from the first lifetime must fail. Tenant B can use the same student and form identifiers without affecting either lifetime.

Assume one million active drafts at 2 KB each and 100 bytes of key and metadata. Expect 2.1 GB before allocator and replication overhead. At 2,000 reads/s a 2 KB payload consumes 4 MB/s. A save every ten seconds from 50,000 active editors adds 5,000 writes/s. Coalescing changes can reduce that rate at the cost of a longer unsaved interval.

## Implementation

Save as `hld-keyvalue.py` and run `python hld-keyvalue.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Draft:
    version: int
    body: str
    expires: int

class Store:
    def __init__(self):
        self.data = {}
        self.serial = 0

    def get(self, key, now):
        row = self.data.get(key)
        return row if row and now < row.expires else None

    def put(self, key, expected, body, now, ttl):
        if ttl <= 0 or len(body.encode()) > 10_000:
            raise ValueError("invalid draft")
        current = self.get(key, now)
        if (current.version if current else None) != expected:
            return None
        self.serial += 1
        self.data[key] = Draft(self.serial, body, now + ttl)
        return self.serial

store = Store()
a, b = ("A",7,3), ("B",7,3)
old = store.put(a, None, "one", 0, 10)
print(store.get(a, 9), store.get(a, 10))
new = store.put(a, None, "two", 10, 10)
print(old, new, store.put(a, old, "late", 11, 10))
store.put(b, None, "other", 11, 5)
print(store.get(a, 12).body, store.get(b, 12).body)
assert new != old and store.get(a, 20) is None
```

```text
Draft(version=1, body='one', expires=10) None
1 2 None
two other
```

## Reading the result

At the expiry boundary the old row still occupies a dictionary entry, yet get returns absence. The replacement receives a new version. A stale update returns None and leaves the new body intact. Conditional creation with an absent version is allowed only if no active draft exists. A delayed creation retry may need its own operation identity if automatic recreation after expiry would be harmful.

Lookup is expected O(1) for bounded keys. Validation and serialization cost O(payload bytes). Space grows with all keys until a cleanup mechanism removes expired rows. Real deployments need atomic conditional writes, expiry cleanup, protected backups when drafts must survive loss and monitoring for hot keys, eviction and conflicts. A disposable cache alone is risky when a draft is the only copy.

## Interview questions

### How do you list all drafts for one student?

Maintain an owner-scoped index or choose a store with an ordered composite key and prefix query support. Scanning every tenant to answer one student's request is costly and hard to isolate.

### Is a TTL a deletion guarantee?

Expiry defines when the value should stop serving reads. Physical cleanup, backup retention and downstream copies can follow different timelines. Document each requirement separately.

### How do you recover after an ambiguous save?

Read the latest version and compare an operation receipt or stored mutation ID. A later editor may already have replaced the body. Comparing text alone cannot always prove whether a specific save succeeded.

## Revision

Shape the key around authorization and direct lookup. Keep versions distinct across expiration and make conditional writes atomic.
