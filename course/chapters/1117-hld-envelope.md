{"id": "hld-envelope", "p": "system", "g": "Fundamentals", "title": "Back-of-envelope calculations", "level": "Beginner", "tags": ["Use rough arithmetic to choose what to investigate first", "Fundamentals"], "prerequisites": "Basic arithmetic and decimal units", "related": ["hld-capacity", "hld-bandwidth"], "sources": {"Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer", "Definitions of the SI units: The binary prefixes": "https://physics.nist.gov/cuu/Units/binary.html", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/"}, "date": "2026-12-31"}

## Use rough arithmetic to choose what to investigate first

An interviewer asks whether a campus photo timeline needs a distributed database. Starting with the database assumes it is the expensive part. A back-of-the-envelope calculation should first locate the resource whose order of magnitude affects the design. Keep assumptions visible and change the uncertain ones to see whether the decision survives.

Assume one million daily readers. Each opens ten pages and each page shows twelve thumbnails. Two percent of readers upload one photo daily. Each original is 3 MB, each thumbnail 40 KB and each metadata row 500 bytes. Treat these sizes as decimal. Assume a peak window at eight times the mean. These are scenario inputs, with no claim about an existing platform.

## Write down the unit before the number

A rough day contains about 100,000 seconds. Ten million page reads per day give roughly 100 page reads/s. Each page triggers twelve image deliveries, so the thumbnail rate is closer to 1,200/s on average. At 40 KB per image that is about 48 MB/s before the peak factor. The main question changes from how to store metadata to how to deliver images.

```dot
"Timeline page" -> "Application"
"Application" -> "Metadata query"
"Application" -> "12 thumbnail transfers"
```

`POST /photos` commits `photo(id,owner,visibility,object_key,version,created_at)` after validating the stored object. A thumbnail worker produces a versioned derivative. `GET /timeline?after=…` returns eligible metadata and delivery references. Let an edge serve public derivatives while the API enforces visibility and bounds page size. Private images require authorization at delivery. Avoid caching a personalized page under a shared key.

```dot
"Reader" -> "Timeline API" -> "Metadata index"
"Reader" -> "Image edge" -> "Thumbnail store"
"Upload" -> "Original store" -> "Resize worker"
"Resize worker" -> "Thumbnail store"
```

## Worked example

Use 86,400 seconds for the second pass. Ten million page reads imply about 116/s on average and 926/s at peak. Thumbnails alone need about 444 MB/s at peak. One original per uploading user gives 20,000 originals per day or 60 GB/day. A year holds about 21.9 TB before copies. Metadata grows by only 10 MB/day or 3.65 GB/year. These estimates omit indexes, deletion and lifecycle transitions.

Compare a 90% byte hit ratio with a 50% ratio. The first leaves about 44 MB/s of thumbnail traffic at origin. The second leaves about 222 MB/s. A design that depends on a high hit ratio needs evidence from access logs.

## Implementation

Save as `hld-envelope.py` and run `python hld-envelope.py` with Python 3.11 or newer.

```python
def estimate(users, pages, per_page, thumb_bytes, peak_factor, hit_percent):
    if not 0 <= hit_percent <= 100:
        raise ValueError("invalid cache ratio")
    page_rate = users * pages * peak_factor / 86400
    image_bytes = page_rate * per_page * thumb_bytes
    origin = image_bytes * (100-hit_percent) / 100
    return round(page_rate, 1), round(image_bytes/1e6, 1), round(origin/1e6, 1)

for size in (20_000, 40_000, 80_000):
    for hit in (90, 50):
        print(size, hit, estimate(1_000_000, 10, 12, size, 8, hit))

uploads = 1_000_000 * 2 // 100
print("original TB/year", uploads * 3_000_000 * 365 / 1e12)
print("metadata GB/year", uploads * 500 * 365 / 1e9)
assert estimate(1000, 1, 12, 40000, 8, 100)[2] == 0
```

```text
20000 90 (925.9, 222.2, 22.2)
20000 50 (925.9, 222.2, 111.1)
40000 90 (925.9, 444.4, 44.4)
40000 50 (925.9, 444.4, 222.2)
80000 90 (925.9, 888.9, 88.9)
80000 50 (925.9, 888.9, 444.4)
original TB/year 21.9
metadata GB/year 3.65
```

## Reading the result

The first value in each tuple stays fixed because image size and hit ratio do not change page request demand. Doubling thumbnail size doubles both delivery and origin bytes. The six combinations cost O(s × h) for s sizes and h hit rates with constant working space. The quick estimate using 100,000 seconds understates exact rates by 13.6%. That is acceptable for choosing which dimension to investigate. Use measured peak windows before provisioning.

Watch derivative readiness, byte hit ratio, payload size distribution and origin egress during cache loss. If a resize fails, show a placeholder and retry the versioned job. Avoid falling back to a 3 MB original for every missing 40 KB thumbnail. That fallback would multiply delivery size by 75 for affected images.

## Interview questions

### Why estimate thumbnails separately from pages?

One page can produce many object requests and the traffic follows a different path. A single blended request size obscures which component needs capacity.

### How should you handle an unknown peak factor?

State a range and compute both ends. If the same architecture works at either end, refine a more consequential assumption. If one end saturates the origin, obtain traffic traces or design an overload policy.

### Does a small metadata footprint prove one database is enough?

Footprint says little about write concentration, feed generation, query complexity or availability requirements. Benchmark the actual access patterns and recovery time before committing to one storage topology.

## Revision

Estimate the largest terms first, show dimensions and vary the assumptions that could reverse the decision.
