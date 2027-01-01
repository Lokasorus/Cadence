{"id": "vec-pinecone", "p": "ai", "g": "Generative AI", "title": "Pinecone", "level": "Intermediate", "tags": ["Build a namespace-scoped Pinecone query and test its contract", "Vector search"], "prerequisites": "HTTP JSON, vector scoring and metadata filters", "related": ["vec-metrics", "vec-qdrant", "vec-knn"], "sources": {"Pinecone · Semantic search": "https://docs.pinecone.io/guides/search/semantic-search", "Pinecone · Search with a vector": "https://docs.pinecone.io/reference/api/latest/data-plane/query", "Pinecone · Mock the API for testing": "https://docs.pinecone.io/guides/operations/local-development"}, "date": "2027-01-01", "module": "Vector search"}

## Build a namespace-scoped Pinecone query and test its contract

A hosted study service stores many courses in a vector index. Class sections may share vocabulary and even duplicate documents. A query needs a vector, a target namespace and optional conditions such as the unit name. The application must also know which index host to target and which embedding revision produced the stored records.

## Separate index management from search

Creating and describing an index are management operations. Searching an existing index is a data operation addressed to the index host. The host, namespace and credentials belong in trusted server configuration. Use a namespace strategy that matches the intended data isolation and lifecycle. Confirm the caller's membership before choosing the namespace. A metadata filter then narrows the allowed records further.

For the REST vector query illustrated here, the request body carries the namespace, vector, topK and a metadata equality filter. Keeping vector values out of the response avoids transferring hundreds of floats per hit. Ask for metadata when the reader needs source labels. Parse the matched IDs and scores under the index's configured similarity convention.

## Test without a hosted account

Separate request construction from the transport. A local reference function can check whether the intended namespace, metadata condition and result limit make it into the serialized JSON. Use records where omitting either condition would change the winner. This test cannot establish remote availability, freshness, latency or billing behavior.

```dot
"Trusted class scope" -> "Namespace"
"Namespace" -> "Query body"
"Embedding and unit" -> "Query body"
"Query body" -> "Transport boundary"
"Transport boundary" -> "Matched IDs and scores"
```

## Worked example

Class blue contains a graph article with score 0.8 and a better matching systems article. Class gold has a graph article scoring one. The intended query is limited to graphs in class blue. Run the same request builder against a small in-process reference transport that scores normalized vectors by dot product. The fixture implements only the parameters shown.

## Implementation

Save as `vec-pinecone.py` and run `python vec-pinecone.py` with Python 3.11 or newer.

```python
import json
from math import hypot, isfinite

records = [("blue", "graphs", "G1", [.8, .6]),
           ("blue", "systems", "S1", [1., 0.]),
           ("gold", "graphs", "G2", [1., 0.])]

def search(scope, query, unit, send):
    if scope not in {"blue", "gold"} or len(query) != 2:
        raise ValueError("scope or width")
    length = hypot(*query)
    if not isfinite(length) or not length:
        raise ValueError("invalid norm")
    body = {"namespace": scope, "vector": [x/length for x in query],
            "topK": 1, "filter": {"unit": {"$eq": unit}},
            "includeValues": False, "includeMetadata": True}
    result = send("/query", json.dumps(body, allow_nan=False))
    return [(hit["id"], hit["score"]) for hit in result["matches"]]

def local(path, raw):
    assert path == "/query"
    req = json.loads(raw)
    unit = req["filter"]["unit"]["$eq"]
    matches = []
    for ns, category, key, row in records:
        if ns == req["namespace"] and category == unit:
            value = sum(a*b for a, b in zip(req["vector"], row, strict=True))
            matches.append({"id": key, "score": value, "metadata": {"unit": unit}})
    matches.sort(key=lambda m: (-m["score"], m["id"]))
    return {"matches": matches[:req["topK"]]}

for scope in ["blue", "gold"]:
    print(scope, search(scope, [3., 0.], "graphs", local))
assert search("blue", [1., 0.], "graphs", local) == [("G1", .8)]
assert search("blue", [1., 0.], "history", local) == []
```

```text
blue [('G1', 0.8)]
gold [('G2', 1.0)]
```

## Reading the result

The input (3,0) becomes (1,0). Both the namespace and unit must match before the reference function scores a row. The two classes produce different IDs under identical query vectors. A valid query with no matching unit returns an empty list. The example assumes the host already authenticated and derived the scope. A list of known class names alone would not establish membership.

## Connect a real transport

For the referenced vector query contract, a production adapter would send the JSON by HTTPS POST to the configured index host at `/query` with the documented API version and server-side authentication. Use a supported SDK or pin the version and test the response contract. Distinguish authentication errors, transient failures and successful empty responses. Configure a timeout and keep credentials out of client bundles and logs.

After ingestion, check visibility of representative IDs and compare top results against an exact sample. Distinguish a recently written record that is not yet visible from a poor embedding match. The local transport intentionally makes no network request.

## Interview questions

### Why keep the namespace out of model-generated arguments?

It determines the data population the operation can read. Derive it from authenticated application context, then validate any optional unit restriction.

### Can an application reuse raw scores after changing index metrics?

The numeric scale and ordering semantics can change. Re-evaluate thresholds on the new configuration and label the metric in diagnostic logs.

### What would a hosted integration test add?

It would verify host targeting, the actual API schema, authorization, service behavior and visibility after writes. An offline fixture isolates request construction and result handling.

## Revision

Resolve the allowed namespace, normalize for the chosen metric and test the serialized filter and returned IDs. Keep local contract checks separate from hosted verification.
