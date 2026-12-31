{"id": "case-twitter", "p": "system", "g": "Case studies", "title": "Twitter", "level": "Advanced", "tags": ["Keep a following timeline fresh during a celebrity post", "Case studies"], "prerequisites": "Fan-out, sorted streams and feed cursors", "related": ["hld-pubsub", "hld-outbox", "hld-cqrs"], "sources": {"Twitter · Published recommendation source": "https://github.com/twitter/the-algorithm", "Meta Engineering · News Feed ranking": "https://engineering.fb.com/2021/01/26/ml-applications/news-feed-ranking/", "Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer"}, "date": "2027-01-01"}

## Keep a following timeline fresh during a celebrity post

An ordinary account publishes a short message to 120 followers. A celebrity publishes to 20 million. Copying the first post ID into follower timelines is inexpensive and makes reads fast. Copying the second through the same queue could delay unrelated posts for minutes. Reading every followed author's history on every refresh merely moves the expensive work to the other side.

This hypothetical Twitter-style case builds a reverse-chronological following timeline. Public recommendation code provides context for the broader product. The follower threshold, queues and storage proposed here are interview assumptions. Search, advertising, trends and personalized ranking are excluded. Preserve stable pagination, avoid duplicates and respect deletes, blocks and private accounts.

```dot
"All authors" -> "One fan-out queue"
"One fan-out queue" -> "Millions of copies"
"Millions of copies" -> "Small authors delayed"
```

## Push ordinary updates and pull high-fan-out authors

`POST /posts` commits `post(id,author,created,visibility,body)` and an outbox record under a client request key. Every post joins the author's ordered stream. For ordinary authors, workers page through followers and upsert `timeline(viewer,created,postId)`. Shard by viewer and keep a bounded recent list. Large publishers can skip this expansion. Use measured write cost and active readership to decide which authors to pull.

`GET /following?before=...` merges a viewer's materialized list with recent streams from selected large authors. Compare a stable pair of server creation time and unique post ID. Fetch the body after selecting candidates. Revalidate permissions and tombstones before presentation. A cursor containing only time can skip posts that share a timestamp. Advance past scanned items when repeated filters leave a short page.

When changing an author from push to pull, old materialized entries can overlap newly pulled history. Deduplicate by post ID. A snapshot cutoff stabilizes paging against new arrivals. Delayed older fan-out can still alter a later page, so explicitly choose between a bounded snapshot and a live best-effort timeline.

```dot
"Ordinary post" -> "Follower inbox"
"Large author" -> "Author stream"
"Follower inbox" -> "Ordered merge"
"Author stream" -> "Ordered merge"
"Ordered merge" -> "Visibility check"
"Visibility check" -> "Timeline page"
```

## Worked example

Suppose 5,000 ordinary posts/s peak and 120 active followers each. This creates 600,000 timeline inserts/s. At 24 bytes per entry the logical write payload is 14.4 MB/s. A celebrity alone could add 480 MB of references for one post. Ten million viewers with a cap of 800 entries each require about 192 GB before indexing and replication. At 50,000 reads/s returning 10 KB, timeline egress reaches 500 MB/s.

The program merges already sorted iterators lazily. One ID appears in both sources during a migration, two posts share a timestamp and a previously stored item is now hidden.

## Implementation

Save as `case-twitter.py` and run `python case-twitter.py` with Python 3.11 or newer.

```python
from heapq import merge

inbox = [(12, 9), (11, 7), (10, 6), (9, 3)]
popular = [(12, 8), (11, 7), (10, 5), (8, 2)]
hidden = {6}

def page(streams, limit, before=None):
    seen = set()
    output = []
    cursor = None
    for pair in merge(*streams, reverse=True):
        if before is not None and pair >= before:
            continue
        cursor = pair
        _, key = pair
        if key in seen or key in hidden:
            continue
        seen.add(key)
        output.append(key)
        if len(output) == limit:
            break
    return output, cursor

first, cursor = page([inbox, popular], 1)
print(first, cursor)
second, cursor = page([inbox, popular], 3, cursor)
print(second, cursor)
third, _ = page([inbox, popular], 3, cursor)
print(third)
assert first + second + third == [9, 8, 7, 5, 3, 2]
```

```text
[9] (12, 9)
[8, 7, 5] (10, 5)
[3, 2]
```

## Reading the result

The first cursor is (12,9). The next read still includes (12,8). Duplicate 7 appears once and hidden 6 is skipped. Merging k sorted streams takes O(log k) per scanned item and O(k) heap space plus the page's seen set. This fixture rescans prefixes on later calls. A production index seeks each stream to the cursor.

Measure fan-out age, timeline gaps, reads per active follower and slow-author impact. Keep private feed caches scoped to the viewer and treat a missing permission dependency conservatively. For small communities a simple query over followed authors can be easier to operate than a hybrid pipeline.

## Interview questions

### Why store references instead of copying full post text?

References reduce write volume and allow edits and removals to take effect through a central content lookup. They introduce a batched hydration read.

### When might a smaller author also belong on the pull path?

If very few followers ever open the service, maintaining their timelines wastes writes. Compare expected read fan-in with actual fan-out cost.

### How can a blocked author disappear quickly despite asynchronous deletion?

Consult up-to-date block and visibility state before returning results, invalidate affected caches and clean up materialized references in the background.

## Revision

Choose fan-out by workload, merge with a total ordering key and account for overlap during migration. Authorization outlives the cached timeline entry.
