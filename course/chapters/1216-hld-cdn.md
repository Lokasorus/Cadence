{"id": "hld-cdn", "p": "system", "g": "Communication", "title": "CDNs", "level": "Intermediate", "tags": ["Publish a new study guide without mixing versions at the edge", "Communication"], "prerequisites": "HTTP caching, object versions and bandwidth estimates", "related": ["hld-http", "hld-bandwidth", "hld-dns"], "sources": {"What is a CDN? | Learning Center": "https://www.cloudflare.com/learning/cdn/what-is-a-cdn/", "IETF · RFC9111": "https://www.rfc-editor.org/rfc/rfc9111.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Publish a new study guide without mixing versions at the edge

A publisher replaces a course guide and its illustrations at the same URLs. Some students receive a new chapter that refers to a diagram their nearby cache still serves from yesterday. Each cache follows its own freshness lifetime, yet the assembled document is inconsistent. A content delivery network, or CDN, stores reusable representations near readers. Consistent releases need an explicit relationship between cached objects.

Start with an origin containing an HTML guide, diagrams and code samples. A reader far from the origin incurs network delay on every miss. Edge caches reduce repeated retrieval and origin load. They also create multiple independently aged copies. A cache hit is valuable only when the selected representation is appropriate for the request and the version the page expects.

```dot
"Reader A" -> "Single origin"
"Reader B" -> "Single origin"
"Single origin" -> "Mutable guide and diagram"
```

## Publish immutable objects before a mutable reference

Store `release(course,version,manifest_key,published_at)`. Upload all assets under versioned names, verify the manifest lists existing assets and only then update the current release pointer. `GET /courses/7/current` returns a short-lived manifest reference. A manifest under version 2 refers only to assets under version 2. Older manifests keep using version 1 until their allowed lifetime ends.

Long-lived public assets can be cached independently. Keep a shorter freshness lifetime or conditional validation on the pointer. Roll back by moving the pointer to a known release while retaining the old objects. A rights revocation is a different event. Follow the configured invalidation and access policy. Never assume changing a pointer erases downloaded copies. Personalized annotations belong in an authenticated service outside shared public responses.

```dot
"Readers" -> {"Edge A" "Edge B"}
"Edge A" -> "Regional cache"
"Edge B" -> "Regional cache"
"Regional cache" -> "Current pointer"
"Current pointer" -> {"Manifest v1" "Manifest v2"}
"Manifest v1" -> "Diagram v1"
"Manifest v2" -> "Diagram v2"
```

## Worked example

Two edges start with empty caches. Edge A fetches version 1 at time zero and can reuse the pointer for sixty seconds. At time ten publish version 2. Edge B first reads at time twenty and gets version 2. A still serves version 1 at time twenty. At time sixty A refreshes and receives version 2. Both earlier requests are internally consistent.

Assume 5,000 asset reads/s at 100 KB each and a 96% byte hit ratio. Edge delivery is 500 MB/s and direct origin miss payload would be 20 MB/s before a regional cache. Ten thousand assets per release need about 1 GB. Retaining five complete releases needs up to 5 GB without deduplication.

## Implementation

Save as `hld-cdn.py` and run `python hld-cdn.py` with Python 3.11 or newer.

```python
class Origin:
    def __init__(self):
        self.objects = {}
        self.current = None

    def publish(self, version):
        if version in self.objects:
            raise ValueError("immutable release")
        self.objects[version] = (f"guide-{version}", f"diagram-{version}")
        self.current = version

class Edge:
    def __init__(self):
        self.version = None
        self.until = 0
        self.cache = {}

    def read(self, source, now):
        if self.version is None or now >= self.until:
            self.version = source.current
            self.until = now + 60
        key = self.version
        if key not in self.cache:
            self.cache[key] = source.objects[key]
        return self.cache[key]

origin = Origin()
a, b = Edge(), Edge()
origin.publish(1)
print(a.read(origin, 0))
origin.publish(2)
print(a.read(origin, 20), b.read(origin, 20))
print(a.read(origin, 60))
assert a.read(origin, 61) == b.read(origin, 61)
try:
    origin.publish(1)
except ValueError as exc:
    print(exc)
```

```text
('guide-1', 'diagram-1')
('guide-1', 'diagram-1') ('guide-2', 'diagram-2')
('guide-2', 'diagram-2')
immutable release
```

## Reading the result

The fixture treats the manifest and asset pair as one immutable bundle. Edge A and B disagree temporarily about the newest release yet neither mixes versions. The test rejects editing version 1 in place. Pointer lookup and version lookup are expected O(1) for this map. A real release requires O(n) checks over n assets and storage proportional to retained bytes.

Measure origin requests, byte hit ratio, regional cache misses, object errors and observed release age by region. Coalesce concurrent misses for one version to reduce origin spikes. During an origin outage, serve stale public material only if the freshness contract permits it. If a release is incomplete, keep the previous pointer active. Verify recovery from an edge that has never seen the new objects.

## Interview questions

### Why does changing an asset's filename help?

The old and new versions occupy different cache entries. An older guide keeps requesting its original dependency and a new guide can fetch a new asset without waiting for the old entry to expire.

### Why can a cache with high request hits still have large origin bills?

Small objects may dominate hits while large objects repeatedly miss. Track bytes by object class and examine which variants fragment reuse.

### How long should old versions be kept?

Consider pointer freshness, client offline behavior, rollback needs and any promises to load older links. A short pointer lifetime alone does not bound how long a reader may retain a downloaded manifest.

## Revision

Publish complete immutable versions, keep the changing pointer small and monitor both freshness and origin load.
