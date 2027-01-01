{"id": "vec-chroma", "p": "ai", "g": "Generative AI", "title": "Chroma", "level": "Intermediate", "tags": ["Keep text, metadata and supplied embeddings together in Chroma", "Vector search"], "prerequisites": "Document IDs, semantic retrieval and filters", "related": ["vec-semantic", "vec-faiss", "vec-metrics"], "sources": {"Chroma · Getting started": "https://docs.trychroma.com/docs/overview/getting-started", "Chroma · Query and get": "https://docs.trychroma.com/docs/querying-collections/query-and-get"}, "date": "2027-01-01", "module": "Vector search"}

## Keep text, metadata and supplied embeddings together in Chroma

A study notebook stores a short passage, its page number and the unit it belongs to. A search result needs all three alongside its relevance score. A vector collection can associate an explicit ID with a document, metadata and a numerical vector. Chroma lets the caller provide already computed embeddings, keeping the encoding step visible and avoiding a model download in this exercise.

## Distinguish lookup from similarity

A get operation addresses stored records through IDs or metadata criteria. It is useful when opening a known source or checking an import. A query operation ranks records by distance to one or more query embeddings. One input query still produces a batch of results. At each rank, IDs, distances, metadata and documents correspond by position within the same query.

A collection's embedding dimension and distance convention must agree with the vectors being supplied. Keep a versioned collection name or metadata entry for the encoder. Filtering by unit can change the set of eligible nearest neighbors. If a unit is an access boundary, construct that restriction in the authorized application path and enforce access independently.

```dot
"Stable ID and text" -> "Study collection"
"Vector and unit" -> "Study collection"
"Study collection" -> "Get by ID"
"Study collection" -> "Filter by unit"
"Filter by unit" -> "Rank by vector"
"Rank by vector" -> "Aligned result fields"
```

## Worked example

Create an ephemeral collection and provide all embeddings explicitly. One graph note and one systems note share an identical point. Restrict the query to graphs, retrieve two records and open the winning ID directly. Then revise the text and embedding for that same ID. Its neighbor should become the new first result without increasing the collection size.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install chromadb==1.5.9`.

Save as `vec-chroma.py` and run `python vec-chroma.py` with Python 3.11 or newer.

```python
# dependency chromadb==1.5.9
import chromadb
from chromadb.config import Settings

client = chromadb.EphemeralClient(settings=Settings(anonymized_telemetry=False))
notes = client.create_collection("cadence-notes-v1", embedding_function=None)
notes.add(ids=["g1", "g2", "s1"],
          documents=["BFS queue", "DFS stack", "CPU queue"],
          embeddings=[[1., 0.], [.7, .3], [1., 0.]],
          metadatas=[{"unit": "graphs"}, {"unit": "graphs"}, {"unit": "systems"}])

def graphs():
    result = notes.query(query_embeddings=[[1., 0.]], n_results=2,
                         where={"unit": "graphs"},
                         include=["documents", "metadatas", "distances"])
    assert all(m["unit"] == "graphs" for m in result["metadatas"][0])
    return list(zip(result["ids"][0], result["documents"][0]))

first = graphs()
print(first)
saved = notes.get(ids=[first[0][0]], include=["documents"])
assert saved["documents"] == ["BFS queue"]
notes.upsert(ids=["g1"], documents=["Tree recursion"], embeddings=[[0., 1.]],
             metadatas=[{"unit": "graphs"}])
print(graphs())
assert notes.count() == 3 and graphs()[0][0] == "g2"
client.delete_collection("cadence-notes-v1")
```

```text
[('g1', 'BFS queue'), ('g2', 'DFS stack')]
[('g2', 'DFS stack'), ('g1', 'Tree recursion')]
```

## Reading the result

The systems note never appears in the filtered results. Before the update, the exact graph match ranks first. After the update its vector points along a different axis. A direct get still resolves the same ID but yields revised content. Upsert is appropriate when the ingestion policy intends to insert missing IDs and update existing ones.

The demonstration creates and removes a disposable in-memory collection in a fresh interpreter. It makes no persistence claim. For a durable store, choose persistent or server-backed storage and explicitly reopen the collection in a separate process. Test a restart and verify both a known ID and a reference query.

## Maintain consistency during updates

Build deterministic IDs from logical document identity and passage identity. When chunk boundaries change, account for old chunks that no longer exist. Upserting only the new rows leaves stale passages searchable. Keep an ingestion manifest, reconcile expected IDs and publish an index version only after verifying coverage. Measure filtered query quality separately for large and small units.

## Interview questions

### Why disable an automatic embedding function?

The caller already provides embeddings. Requiring explicit vectors prevents an accidental query with a different encoder and keeps this example independent of model downloads.

### Why is get output shaped differently from query output?

Get returns a set of addressed records. Query can search many vectors in one call, so each result field has an outer query dimension and an inner rank dimension.

### Does an unchanged ID imply the content is unchanged?

No. An update can replace both text and vector while preserving identity. Include a content revision in citations and saved search caches.

## Revision

Associate each vector with a stable document and metadata, distinguish lookup from ranked search and test that updates change retrieval without duplicating records.
