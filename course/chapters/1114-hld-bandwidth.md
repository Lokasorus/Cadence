{"id": "hld-bandwidth", "p": "system", "g": "Fundamentals", "title": "Bandwidth", "level": "Beginner", "tags": ["Size the link for a mixed file download workload", "Fundamentals"], "prerequisites": "Bits, bytes and weighted averages", "related": ["hld-throughput", "hld-latency"], "sources": {"Definitions of the SI units: The binary prefixes": "https://physics.nist.gov/cuu/Units/binary.html", "Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Size the link for a mixed file download workload

A notes service handles only 100 requests per second and still saturates its network link. Ninety requests fetch tiny indexes and ten fetch multi-megabyte documents. Request count alone conceals the difference. Bandwidth describes a link's transfer capacity. Observed throughput includes whatever traffic crosses that link. Goodput counts the useful application bytes delivered successfully.

Always write the unit. One byte is eight bits. In this example MB means one million bytes and Mb means one million bits. A MiB is 1,048,576 bytes. A 100 Mb/s link can carry at most 12.5 MB/s before protocol overhead. A single 25 MB file has a serialization lower bound of two seconds at that capacity. Connection setup, competing traffic and retransmission increase elapsed time.

## Separate the links

An editor uploads an immutable file version and commits `document(id,version,object_key,size,visibility)` only after verifying storage. `GET /documents/{id}` returns the current permitted version. `GET /files/{version}` serves its content after checking access. Public, immutable documents can use shared edge caches. Private materials require access controls at delivery and a cache policy that prevents cross-user exposure.

```dot
"Reader A" -> "Origin"
"Reader B" -> "Origin"
"Origin" -> "File storage"
```

An edge hit reduces origin traffic. The edge still transfers the file to the reader. A byte hit ratio weights large objects more heavily than a request hit ratio. Calculate each link separately and account for cache fill, invalidation and revalidation traffic. Versioned paths reduce ambiguity when an editor replaces a file. Retire old links according to the access policy.

```dot
"Readers" -> "Edge"
"Edge" -> "Local object" [label="hit"]
"Edge" -> "Origin" [label="miss"]
"Origin" -> "Versioned storage"
```

## Worked example

At peak, 90 indexes/s weigh 10 KB each and ten documents/s weigh 5 MB each. The payload is 0.9 + 50 = 50.9 MB/s, or 407.2 Mb/s. Suppose all 90 index requests hit cache and every file misses. Request hit rate is 90% but origin bandwidth remains 400 Mb/s. Now serve eight of the ten documents from the edge as well. Origin traffic drops to 80 Mb/s. Storing 20,000 unique file versions at that size needs 100 GB.

The sizing exercise assumes an additional 10% wire cost relative to payload and a target of at most 70% link utilization. Both values are planning assumptions to replace with measurements.

## Implementation

Save as `hld-bandwidth.py` and run `python hld-bandwidth.py` with Python 3.11 or newer.

```python
from math import ceil

def budget(rows):
    total = hits = delivered = origin = 0
    for requests, size, cached in rows:
        if not (0 <= cached <= requests and size >= 0):
            raise ValueError("invalid sample")
        total += requests
        hits += cached
        delivered += requests * size
        origin += (requests - cached) * size
    if not total or not delivered:
        raise ValueError("empty workload")
    # 110% of payload divided by 70% utilization, then convert to Mb/s
    link = ceil(origin * 8 * 110 / (70 * 1_000_000))
    return (round(hits / total, 3), round(1 - origin / delivered, 3),
            origin * 8 / 1_000_000, link)

indexes = (90, 10_000, 90)
for cached in (0, 8, 10):
    print(budget([indexes, (10, 5_000_000, cached)]))
assert budget([indexes, (10, 5_000_000, 8)])[-1] == 126
```

```text
(0.9, 0.018, 400.0, 629)
(0.98, 0.804, 80.0, 126)
(1.0, 1.0, 0.0, 0)
```

## Reading the result

The columns show request hit rate, byte hit rate, origin payload in Mb/s and required whole Mb/s under the two assumptions. At eight cached file requests the origin needs about 126 Mb/s of provisioned capacity. A zero in the last row means zero modelled payload misses during this sample. Cache refreshes and cold starts still need origin capacity.

The calculation takes linear time in traffic classes and constant extra space. Use transfer logs for actual byte counts, including partial responses. Monitor origin egress, edge delivery, retransmissions and peak utilization by region. When a popular file expires simultaneously at many edges, collapse duplicate fills and limit concurrent origin fetches. Keep a small uncached path for time-sensitive metadata when feasible.

## Interview questions

### How can two services with equal request rates need different links?

Payload size distributions can differ by orders of magnitude. Multiply each class's request rate by its transferred bytes and add the contributions.

### Does compression always help?

Compression can reduce text bytes substantially. Already compressed formats may save little while using CPU and adding delay. Compare measured transfer savings with encoding cost on the actual workload.

### Why can a faster link leave small requests slow?

For small payloads serialization may be negligible compared with connection establishment, propagation, queueing or server work. Trace the time components before buying capacity.

## Revision

Convert bytes to bits explicitly, weight cache hits by bytes and distinguish origin demand from the traffic delivered to clients.
