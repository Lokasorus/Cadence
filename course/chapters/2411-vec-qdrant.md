{"id": "vec-qdrant", "p": "ai", "g": "Generative AI", "title": "Qdrant", "level": "Intermediate", "tags": ["Combine a Qdrant point vector with a payload filter", "Vector search"], "prerequisites": "Dense vectors, cosine scores and filters", "related": ["vec-semantic", "vec-chroma", "vec-metrics"], "sources": {"Qdrant · Python client": "https://python-client.qdrant.tech/", "Qdrant · Search": "https://qdrant.tech/documentation/concepts/search/", "Qdrant · Filtering": "https://qdrant.tech/documentation/concepts/filtering/"}, "date": "2027-01-01", "module": "Vector search"}

## Combine a Qdrant point vector with a payload filter

A learner searches for queue exercises in the graphs unit. A systems note about a CPU queue happens to have the highest similarity. Showing that note and discarding it afterward can leave an empty result even though an eligible graph note exists. The query must express the eligible population as well as the requested vector.

In Qdrant a point associates an ID with a vector and optional payload, a collection of structured attributes. A collection defines the vector configuration, including dimension and distance. A filter can require particular field values, admit alternatives or exclude records. Use consistent field types across ingestion and querying. A stored integer and its string representation can have different matching behavior.

## Define the record lifecycle

Choose stable point IDs. When replacing a whole point through upsert, provide the complete data you intend to retain. Use an explicit payload update when only an attribute changes. Keep the source revision in the payload so the application can resolve a result to its original content. A query may request payload fields without returning all vector values.

The authorization layer must derive permitted scopes from the authenticated request. Metadata selection for unit or difficulty is useful for product behavior. It should not grant a caller access beyond that scope. Apply the same constraints to direct ID reads and search.

```dot
"Query vector" -> "Collection search"
"Unit equals graphs" -> "Collection search"
"Collection search" -> "Eligible graph points"
"Eligible graph points" -> "Top point and payload"
"Top point and payload" -> "Open source revision"
```

## Worked example

Use an in-memory Qdrant client. Add a systems point at (1,0), a graph point at (0.8,0.6) and a graph point at (0,1). The query vector is (1,0). Compare unrestricted and filtered top-one retrieval. Change the unit of the winning graph point without changing its vector, then rerun the query.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install qdrant-client==1.21.0`.

Save as `vec-qdrant.py` and run `python vec-qdrant.py` with Python 3.11 or newer.

```python
# dependency qdrant-client==1.21.0
from qdrant_client import QdrantClient, models

db = QdrantClient(":memory:")
name = "study"
db.create_collection(name, vectors_config=models.VectorParams(
    size=2, distance=models.Distance.COSINE))
rows = [(1, [1., 0.], "systems"), (2, [.8, .6], "graphs"), (3, [0., 1.], "graphs")]
db.upsert(name, points=[
    models.PointStruct(id=i, vector=v, payload={"unit": unit, "rev": 1})
    for i, v, unit in rows], wait=True)

def best(unit=None):
    rule = None
    if unit is not None:
        condition = models.FieldCondition(key="unit", match=models.MatchValue(value=unit))
        rule = models.Filter(must=[condition])
    hits = db.query_points(name, query=[1., 0.], query_filter=rule,
                           limit=1, with_payload=True, with_vectors=False).points
    return [(h.id, h.payload["unit"], round(float(h.score), 3)) for h in hits]

try:
    print(best(), best("graphs"))
    assert best("graphs")[0][0] == 2
    db.set_payload(name, payload={"unit": "archive", "rev": 2}, points=[2], wait=True)
    print(best("graphs"), best("missing"))
    assert best("graphs")[0][0] == 3 and best("missing") == []
    assert db.retrieve(name, ids=[2])[0].payload["rev"] == 2
finally:
    db.close()
```

```text
[(1, 'systems', 1.0)] [(2, 'graphs', 0.8)]
[(3, 'graphs', 0.0)] []
```

## Reading the result

All three starting vectors have unit norm. Their scores against the query are one, 0.8 and zero. Filtering the global winner after a top-one request would have discarded point one and returned nothing. Supplying the predicate to the query makes point two eligible to win. Updating the payload moves it out of the eligible population. Point three now wins, but its low score suggests a separate relevance check.

## What local mode covers

This exercise verifies Python API wiring and filter semantics on a tiny dataset. It does not exercise remote network costs, distributed consistency or server-side graph tuning. On a server, index frequently filtered payload fields using the appropriate field types and benchmark representative combinations of filter selectivity and query breadth. An index for a field with many repeated values can behave differently from one with nearly unique values.

## Interview questions

### Can a payload update affect ranking without changing any embedding?

Yes. The eligible set can change even though the pairwise similarities stay identical. Invalidate cached results that depend on the updated field.

### Why request payload but omit vectors?

The interface needs attribution and source identity. Returning every high-dimensional vector consumes additional bandwidth unless a downstream step will use it.

### Why handle the missing unit explicitly?

A valid empty result differs from a transport failure. Broadening a filter automatically can return irrelevant or out-of-scope content. Ask the user to revise an optional selection where appropriate.

## Revision

Set vector configuration once, keep typed payloads, filter before taking top results and test updates and empty sets using the same query.
