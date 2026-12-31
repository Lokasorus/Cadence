{"id": "case-instagram", "p": "system", "g": "Case studies", "title": "Instagram", "level": "Advanced", "tags": ["Build an Explore page with retrieval, ranking and diversity", "Case studies"], "prerequisites": "Inverted indexes, scoring, caching and access control", "related": ["hld-cdn", "hld-cqrs", "hld-auth"], "sources": {"Meta Engineering · Scaling Instagram Explore recommendations": "https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/", "Meta Engineering · News Feed ranking": "https://engineering.fb.com/2021/01/26/ml-applications/news-feed-ranking/"}, "date": "2027-01-01"}

## Build an Explore page with retrieval, ranking and diversity

A student who usually watches photography tutorials opens an Explore page after following several new creators. The page should reflect that change quickly, avoid a screen full of one photographer's work and omit posts the student can no longer view. Scoring every published image with the most expensive model for each request is unnecessary and infeasible at large scale.

Meta's public Instagram Explore article describes a multi-stage recommendation system. The design here is hypothetical. It covers discovery of published media, candidate selection, ranking, visibility and pagination. Camera processing, advertising and model training infrastructure are separate problems. The illustrative scores and budgets are invented.

```dot
"Every post" -> "Full model per request"
"Full model per request" -> "Top results"
"Top results" -> "Repeated creator"
```

## Spend expensive scoring only on plausible results

`POST /posts` records `post(id,creator,visibility,mediaRef,state)`. The media pipeline produces approved renditions. A publication event updates topic indexes, creator lists and retrieval features. Only ready posts should become candidates. Keep object bytes behind a delivery service and store compact IDs in ranking indexes. Deletion and audience changes must reach an authoritative visibility check even if an index is stale.

`GET /explore?cursor=...` retrieves candidates from several sources such as similar interests, followed creators and recent popular items. Deduplicate IDs, remove blocked and ineligible items, then apply a cheap score to narrow the set. A more expensive ranker estimates value for the remaining items. A final pass can limit repeated creators and exclude recently seen IDs. Recheck permissions at delivery. Use a short-lived ranking snapshot and opaque cursor to avoid duplicates between pages.

Separate fast-changing viewer actions from slower model features. When the personalization dependency is late, return a smaller authorized popular set. A failed access check must never be treated as permission. A newly private post may require removal from an already ranked page.

```dot
"Topic retrieval" -> "Union and eligibility"
"Recent posts" -> "Union and eligibility"
"Union and eligibility" -> "Cheap shortlist"
"Cheap shortlist" -> "Detailed score"
"Detailed score" -> "Diversity and access"
"Diversity and access" -> "Media references"
```

## Worked example

Suppose 5,000 page requests/s at peak. Retrieving 1,000 IDs each produces five million candidate references/s or 40 MB/s at eight bytes per ID. Narrowing to 100 cuts detailed scoring to 500,000 items/s. A 20-item page with 300 bytes of metadata per item needs 30 MB/s before images. At ten million posts/day and 250 KB per thumbnail, a month of one rendition uses 75 TB before replicas.

The program combines two overlapping retrieval sources and removes unseen-but-private posts before scoring. It uses small integer feature values so a reader can audit each decision. It then enforces a per-creator cap and a final visibility change.

## Implementation

Save as `case-instagram.py` and run `python case-instagram.py` with Python 3.11 or newer.

```python
from heapq import nlargest
from collections import Counter

# creator, interest, quality, recent
posts = {1: ("A", 9, 8, 2), 2: ("A", 9, 9, 1), 3: ("B", 8, 9, 3),
         4: ("C", 7, 8, 4), 5: ("D", 10, 10, 5), 6: ("E", 6, 6, 5),
         7: ("F", 8, 7, 2)}
topics, recent = [1, 2, 3, 5, 7], [5, 4, 2, 6]
seen, hidden = {7}, {5}

def score(key):
    _, interest, quality, freshness = posts[key]
    return 3 * interest + 2 * quality + freshness

pool = (set(topics) | set(recent)) - seen - hidden
shortlist = nlargest(5, pool, key=lambda k: (posts[k][1], -k))
ranked = sorted(shortlist, key=lambda k: (-score(k), k))
print("ranked", [(k, score(k)) for k in ranked])

def page(snapshot, excluded, limit):
    counts, result = Counter(), []
    for key in snapshot:
        creator = posts[key][0]
        if key in excluded or counts[creator] >= 1:
            continue
        result.append(key)
        counts[creator] += 1
        if len(result) == limit:
            break
    return result

print("page", page(ranked, hidden, 3))
hidden.add(3)
updated = page(ranked, hidden, 3)
assert updated == [2, 4, 6]
print("after change", updated)
```

```text
ranked [(2, 46), (1, 45), (3, 45), (4, 41), (6, 35)]
page [2, 3, 4]
after change [2, 4, 6]
```

## Reading the result

Post 5 has strong features but is ineligible. Post 2 outranks post 1 and occupies creator A's slot. When post 3 becomes hidden, post 6 fills the gap. Shortlisting n candidates to k costs O(n log k) with a bounded heap. Sorting finalists costs O(k log k). The example uses a transparent arithmetic score instead of a trained recommendation model.

Measure candidate recall, ranking latency, duplicate rate, creator concentration and user feedback about unwanted recommendations. Compare outcomes across new and established creators. A chronological feed is a simpler alternative for subscriptions. Protect interaction histories, isolate viewer-specific caches and retain only necessary features.

## Interview questions

### Why can a stronger final model fail to improve results?

It cannot score relevant posts eliminated during candidate retrieval. Evaluate whether desirable items reach each stage before changing the final ranker.

### Why perform an eligibility check twice?

Early filtering saves work. The serving check catches changes during caching or pagination, when the ranked snapshot may contain a removed item.

### How would you prevent pagination drift?

Preserve ordered candidate IDs and a snapshot generation for a bounded session. Advance past scanned entries, remember delivered IDs and refill from permitted candidates if visibility changes.

## Revision

Separate retrieval quality from ranking quality. Deduplicate and filter before expensive work, preserve diversity and authorize again at the point of delivery.
