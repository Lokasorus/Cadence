{"id": "vec-weaviate", "p": "ai", "g": "Generative AI", "title": "Weaviate", "level": "Intermediate", "tags": ["Search objects by vector and project only the needed fields", "Vector search"], "prerequisites": "HTTP request contracts, distance metrics and vector retrieval", "related": ["vec-metrics", "vec-pinecone", "vec-qdrant"], "sources": {"Weaviate · Vector similarity search": "https://docs.weaviate.io/weaviate/search/similarity", "Weaviate · REST reference and search availability": "https://docs.weaviate.io/weaviate/api/rest", "Weaviate · REST API schema": "https://docs.weaviate.io/openapi.json"}, "date": "2027-01-01", "module": "Vector search"}

## Search objects by vector and project only the needed fields

A reading app needs a passage title, page number and a link back to the source. It does not need to return every field of every object or the original embedding to display the match. Weaviate organizes objects into collections with properties and associated vectors. Search can use those vectors to rank objects and return a projection of their fields.

## Separate representation, retrieval and projection

A vectorizer can produce embeddings from selected properties. A client can also supply its own vectors and issue a near-vector query. The request vector must match the target embedding space in both dimension and meaning. A collection with named vectors can represent different views of an object, such as title and body, and the caller must select the intended space.

A distance is interpreted according to the configured metric. For cosine distance defined as one minus cosine similarity, zero denotes the same nonzero direction. Smaller distances are better. Request distance metadata explicitly when using it in a threshold or diagnostics. A property projection determines which stored fields appear in the response. It does not redefine the indexed representation.

## Define a versioned interface

The following exercise uses the REST Search near-vector request shape for a collection with one vector. The REST Search interface is documented as a preview, and its availability depends on server version and configuration. Confirm support against the target installation or use a supported client. The example runs an offline reference function and does not require a running Weaviate server.

```dot
"Passage collection" -> "Vector index"
"Query direction" -> "Near-vector search"
"Vector index" -> "Near-vector search"
"Near-vector search" -> "Ranked objects"
"Ranked objects" -> "Title and page"
"Ranked objects" -> "Distance metadata"
```

## Worked example

Use two normalized directions and an extra internal field that should never appear in the selected properties. Ask for the two closest objects to (1,0). Project title and page, request distance metadata and validate that a stricter distance threshold would keep only the first result. The local handler accepts exactly this teaching contract.

## Implementation

Save as `vec-weaviate.py` and run `python vec-weaviate.py` with Python 3.11 or newer.

```python
import json
from math import hypot
from uuid import UUID

rows = [
    ([.6, .8], {"title": "Stacks", "page": 8, "draft": True}),
    ([1., 0.], {"title": "Queues", "page": 3, "draft": False})]
path = "/v1/search/Passage/near-vector"
body = {"vector": [1., 0.], "limit": 2,
        "returnProperties": ["title", "page"], "returnMetadata": ["distance"]}

def reference(endpoint, raw):
    req = json.loads(raw)
    if endpoint != path or req["returnMetadata"] != ["distance"]:
        raise ValueError("unsupported request")
    fields = req["returnProperties"]
    if not set(fields) <= {"title", "page"}:
        raise ValueError("unknown field")
    q = req["vector"]
    if len(q) != 2 or not 0 < hypot(*q) < float("inf"):
        raise ValueError("bad query")
    hits = []
    for i, (v, obj) in enumerate(rows, 1):
        sim = sum(a*b for a, b in zip(q, v)) / (hypot(*q)*hypot(*v))
        hits.append({"id": str(UUID(int=i)),
                     "properties": {k: obj[k] for k in fields},
                     "metadata": {"distance": 1-sim}})
    hits.sort(key=lambda h: h["metadata"]["distance"])
    return {"results": hits[:req["limit"]]}

hits = reference(path, json.dumps(body))["results"]
for h in hits:
    print(h["properties"], round(h["metadata"]["distance"], 2))
assert all("draft" not in h["properties"] for h in hits)
assert [h["properties"]["page"] for h in hits if h["metadata"]["distance"] <= .2] == [3]
```

```text
{'title': 'Queues', 'page': 3} 0.0
{'title': 'Stacks', 'page': 8} 0.4
```

## Reading the result

The queue object has distance zero. The stack object has cosine similarity 0.6, so its distance is 0.4. A maximum distance of 0.2 keeps the exact directional match. The program uses a linear scan so both scores can be checked by hand. A deployed approximate index can select a different candidate set.

The fixture permits only two output properties. A real application also needs to authorize the objects themselves before retrieval. Omitting a draft flag from the projection would not make draft content suitable for publication. Add an eligibility restriction if draft objects must be hidden.

## Integration checks

Use a disposable collection in the target environment. Insert known objects and verify field names, target vector, tenant selection where enabled and distance ordering. Confirm how missing properties and empty results are represented. Keep response parsing separate from the transport so contract fixtures can be replayed after a client or server upgrade.

## Interview questions

### Why request metadata separately from properties?

A page number belongs to the stored object. A distance depends on the current query. Treating the latter as a permanent document attribute would make it stale immediately.

### When is near-vector useful instead of text-based lookup?

It lets the caller use an existing encoder or a multimodal vector directly. That transfers responsibility for compatibility with indexed embeddings to the caller.

### Why avoid one distance cutoff across collections?

Different encoders, dimensions, metrics and relevance distributions change score behavior. Select a threshold using labeled queries for each target space.

## Revision

Specify the collection and vector space, choose the metric, request the necessary properties and verify distance metadata. Test server support separately from the local contract.
