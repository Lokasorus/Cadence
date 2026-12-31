{"id": "case-facebook", "p": "system", "g": "Case studies", "title": "Facebook news feed", "level": "Advanced", "tags": ["Keep a ranked feed stable while scores and permissions change", "Case studies"], "prerequisites": "Ranked retrieval, cursor pagination and event processing", "related": ["case-instagram", "case-twitter", "hld-cqrs"], "sources": {"Meta Engineering · News Feed ranking": "https://engineering.fb.com/2021/01/26/ml-applications/news-feed-ranking/", "Meta Engineering · Scaling Instagram Explore recommendations": "https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/"}, "date": "2027-01-01"}

## Keep a ranked feed stable while scores and permissions change

A student reads the first three posts in a ranked news feed. A friend reacts to an older item, increasing its score. The student scrolls to page two. A fresh query using an offset into the new ranking may repeat the third item and skip the promoted one entirely. The service needs a policy for how a reading session relates to a changing collection.

Meta's engineering discussion describes multiple signals and ranking stages in News Feed. This hypothetical design isolates session ordering, story aggregation and current permissions. It assumes an audience of connected friends and groups. The weights and expiration policy are fictional. The objective is a useful, stable page sequence while allowing prompt removal of material that is no longer eligible.

```dot
"Ranking at time 1" -> "Read positions 1 to 3"
"New reaction" -> "Reorder all items"
"Reorder all items" -> "Read positions 4 to 6"
"Read positions 4 to 6" -> "Duplicate or missing story"
```

## Freeze an ordering without freezing access

`POST /stories` creates `story(id,author,audience,created,version)` and publishes a change. Candidate generators collect recent posts and aggregate repeated activity around the same story. The ranker estimates relevance using bounded features such as relationship strength, recency and prior interaction. A diversity pass limits near-duplicate items. Cache only the resulting sequence of IDs for a short session.

`GET /feed` creates `snapshot(session,viewer,expires,orderedIds,modelVersion)` and returns an opaque cursor scoped to that viewer and position. Later requests read the same order, hydrate current story data and re-evaluate audience membership. If a group becomes private or a post is deleted, advance over the item and keep looking until the page is full or candidate work reaches a cap. New posts appear on refresh.

A snapshot stores a display decision. Old content and private audience lists should not be copied into it. A separate feedback endpoint records delivered impression IDs idempotently. Training only on displayed posts creates exposure bias, so evaluation needs care when a ranker changes what the system can observe.

```dot
"Candidates" -> "Rank once"
"Rank once" -> "Session ID list"
"Page cursor" -> "Session ID list"
"Session ID list" -> "Current audience check"
"Current audience check" -> "Visible stories"
"Refresh" -> "New snapshot"
```

## Worked example

At 3,000 new sessions/s peak and a ten-minute lifetime, up to 1.8 million snapshots coexist if the rate persists. Five hundred eight-byte IDs each require 7.2 GB before metadata. Building them writes 12 MB/s of references. At 20,000 page requests/s returning 12 KB of story metadata the outgoing rate is 240 MB/s. Hydrating an entire 500-item snapshot on every page would waste reads.

The example uses a deterministic score table. A reaction promotes story 5 before the second page. A group permission removes story 3. The existing reader keeps the old order but loses access immediately. An explicit refresh shows the updated order.

## Implementation

Save as `case-facebook.py` and run `python case-facebook.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Snapshot:
    viewer: str
    until: int
    ids: tuple

def create(viewer, scores, now):
    ranked = sorted(scores, key=lambda key: (-scores[key], key))
    return Snapshot(viewer, now + 600, tuple(ranked))

def fetch(snapshot, viewer, position, now, allowed, size):
    if snapshot.viewer != viewer or now >= snapshot.until:
        raise ValueError("new session required")
    if not 0 <= position <= len(snapshot.ids):
        raise ValueError("invalid cursor")
    result = []
    while position < len(snapshot.ids) and len(result) < size:
        key = snapshot.ids[position]
        position += 1
        if key in allowed:
            result.append(key)
    return result, position

scores = {1: 90, 2: 80, 3: 75, 4: 70, 5: 60}
allowed = set(scores)
snap = create("u", scores, 0)
first, cursor = fetch(snap, "u", 0, 1, allowed, 2)
scores[5] = 99
allowed.remove(3)
second, cursor = fetch(snap, "u", cursor, 2, allowed, 2)
print(first, second, cursor)
assert second == [4, 5] and cursor == 5
print("refresh", fetch(create("u", scores, 3), "u", 0, 3, allowed, 2)[0])
try:
    fetch(snap, "u", 0, 600, allowed, 2)
except ValueError as error:
    print(error)
```

```text
[1, 2] [4, 5] 5
refresh [5, 1]
new session required
```

## Reading the result

The second page consumes three positions to deliver two stories. Advancing by returned count would revisit story 5. A refresh ranks 5 first. Sorting n candidates costs O(n log n) and one page scans only the positions it consumes. Batch current audience lookups and set a maximum scan depth for sparse visibility.

Monitor page repetition, filtered candidates, expired cursors and meaningful interactions rather than only click count. Bind opaque cursors to viewer and session. On cache loss return an explicit refresh instruction. For a chronological stream a stable timestamp-ID pair can avoid maintaining per-session ranking state.

## Interview questions

### Why can score-based cursors still skip items?

Changing scores move entries across the saved threshold. A stable tie-breaker fixes equal scores but cannot freeze a mutable ranking.

### Should a deleted item remain until the snapshot expires?

No. The snapshot preserves ordering only. Check deletion and audience state at delivery and retire unreachable references asynchronously.

### How can you reduce memory for inactive readers?

Store a bounded prefix, expire inactive sessions and generate more candidates only when needed. Define a clear refresh boundary if deeper ranking cannot be reproduced.

## Revision

Choose what remains stable across pages. Keep ordered IDs temporarily, recheck visibility on each read and advance by positions examined.
