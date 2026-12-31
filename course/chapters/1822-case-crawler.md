{"id": "case-crawler", "p": "system", "g": "Case studies", "title": "Web crawler", "level": "Advanced", "tags": ["Build a polite indexer for an approved documentation collection", "Case studies"], "prerequisites": "HTTP status, bounded queues and URL resolution", "related": ["case-search", "hld-backpressure", "hld-queues"], "sources": {"IETF · RFC9309": "https://www.rfc-editor.org/rfc/rfc9309.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2027-01-01"}

## Build a polite indexer for an approved documentation collection

A university owns several public documentation sites. The search team has permission to index their published guides. Each guide links to a shared help page, older versions and several anchors on the same page. A recursive fetch loop can request the same document repeatedly, concentrate load on one host and spend the entire budget before reaching a smaller collection.

This hypothetical crawler processes only approved public documentation. The runnable example reads a closed set of local HTML strings and performs no network requests. The requirements are bounded collection, per-origin pacing, duplicate suppression and resumable indexing. Authentication-only pages, form submission and arbitrary external destinations are outside the scope.

```dot
"Home page" -> "Guide A"
"Home page" -> "Guide B"
"Guide A" -> "Shared help"
"Guide B" -> "Shared help"
"Shared help" -> "Home page"
```

## Schedule origins separately from individual documents

A collection owner submits an approved manifest through `POST /collections`. The service stores `document(url,origin,state,nextEligible,validator,version)` and maintains a frontier, the pending URLs waiting for service. Resolve relative links against the current page. Remove fragments for ordinary document retrieval because anchors refer to positions within a representation. Preserve path case and meaningful query parameters unless the site owner specifies a canonical mapping.

Check the authorized scope and the applicable robots exclusion policy before requesting content. Robots rules communicate crawler preferences and do not grant permission. Honor publisher limits, wait when the origin is overloaded and validate each redirect destination against the same scope. Use conditional requests when prior validators exist. On an unchanged response, update the check time without indexing duplicate text.

Choose an eligible origin, lease a pending URL and persist the resulting version plus an indexing obligation. `GET /collections/{id}/status` reports completed documents and deferred work. A durable queue with lease expiry permits recovery after a worker failure. Cap response size, parsing time, redirect count, total pages and depth. Deletion signals need a separate policy for removing stale index records.

```dot
"Approved manifest" -> "Normalize references"
"Normalize references" -> "Unique frontier"
"Unique frontier" -> "Origin A schedule"
"Unique frontier" -> "Origin B schedule"
"Origin A schedule" -> "Validated documents"
"Origin B schedule" -> "Validated documents"
"Validated documents" -> "Versioned index"
```

## Worked example

Suppose 40 approved origins permit one request every two seconds each. The ideal aggregate is 20 requests/s. At 100 KB per response the peak sustained payload is 2 MB/s. One million pages need at least 50,000 seconds under balanced demand and occupy about 100 GB before compression. One dominant origin can leave most slots unused. Adding workers cannot override its rate agreement.

The code enforces a stricter rule by accepting only exact paths in a fixed in-memory manifest. A heap orders eligible work by logical second. Fragment variants and cycles never enqueue a second copy.

## Implementation

Save as `case-crawler.py` and run `python case-crawler.py` with Python 3.11 or newer.

```python
from html.parser import HTMLParser
from urllib.parse import urljoin, urldefrag, urlsplit
from heapq import heappush, heappop

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = []

    def handle_starttag(self, tag, attrs):
        if tag == "a" and "href" in dict(attrs):
            self.targets.append(dict(attrs)["href"])

pages = {"https://a.example/": '<a href="/guide#one">G</a><a href="/guide#two">G</a>',
         "https://a.example/guide": '<a href="/">home</a><a href="/draft">draft</a>',
         "https://b.example/": '<a href="/faq">FAQ</a>',
         "https://b.example/faq": ""}
frontier, seen, next_time = [], set(), {}

def admit(url, now):
    clean = urldefrag(url).url
    if clean not in pages or clean in seen:
        return
    seen.add(clean)
    origin = urlsplit(clean).netloc
    at = max(now, next_time.get(origin, 0))
    next_time[origin] = at + 2
    heappush(frontier, (at, clean))

admit("https://a.example/", 0)
admit("https://b.example/", 0)
times = []
while frontier and len(times) < 10:
    now, url = heappop(frontier)
    print(now, urlsplit(url).netloc, urlsplit(url).path)
    times.append(now)
    parser = Links()
    parser.feed(pages[url])
    parser.close()
    for link in parser.targets:
        admit(urljoin(url, link), now)
assert times == [0, 0, 2, 2] and seen == set(pages)
```

```text
0 a.example /
0 b.example /
2 a.example /guide
2 b.example /faq
```

## Reading the result

Both origins start at zero and can serve another page at two. The guide is admitted once. The cycle and unpublished draft add no work. Parsing takes work proportional to input bytes, with O(log n) queue operations per accepted URL and linear visited storage. The toy scheduler reserves future slots at admission. A real scheduler must enforce pacing again at dispatch when workers have been delayed.

Watch per-origin errors, duplicate fraction, pending age and time since last successful check. Avoid retaining unnecessary personal content. When the publisher provides a complete versioned export or change feed, prefer that simpler source.

## Interview questions

### Why can a global concurrency cap still overload one site?

Every slot can target the same origin. Per-origin scheduling enforces individual limits independently of overall worker capacity.

### Why avoid deleting all query parameters during normalization?

They can select different languages, versions or documents. Use only normalization rules justified by the collection contract.

### How can restarts avoid reindexing a page twice?

Commit the document version and its pending indexing operation together. Use that version as a stable key for repeated deliveries.

## Revision

Constrain the collection, deduplicate before scheduling and enforce publisher limits at dispatch. Keep durable retrieval state separate from search indexing.
