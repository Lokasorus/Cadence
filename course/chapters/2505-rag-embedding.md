{"id": "rag-embedding", "p": "ai", "g": "Generative AI", "title": "Embedding", "level": "Intermediate", "tags": ["Keep passage vectors aligned with the text that produced them", "RAG"], "prerequisites": "Embedding models, document identity and chunking", "related": ["rag-chunking", "vec-model", "vec-representation"], "sources": {"Karpukhin et al. · Dense passage retrieval": "https://arxiv.org/abs/2004.04906", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval"}, "date": "2027-01-01", "module": "RAG"}

## Keep passage vectors aligned with the text that produced them

An ingestion worker has 10,000 passages to embed. It groups similar lengths to reduce padding, sends several batches concurrently and receives responses in a different order. If it zips the returned vectors with the original input list, every array can have the expected shape while the index silently associates articles with the wrong vectors.

An embedding stage is responsible for more than calling a model. It prepares the exact model input, assigns a stable identity to each work item, validates the numerical response and attaches the vector to the intended passage revision. A retrieval system needs the query encoder to remain compatible with this document encoder.

## Define the embedding contract

Record the model revision, document prefix, normalization, dimensionality, truncation policy and pooling method. If a heading is included in the encoded text, an edit to that heading can invalidate every child passage even when the bodies are unchanged. The user-facing quote can still omit the heading if the original offsets are preserved.

Keep input identities in the batch manifest. Some libraries return outputs in input order, while a transport can complete multiple batches out of order. Use request-local indices only inside the batch they identify. Validate cardinality, duplicates, shape, finite values and any nonzero norm requirement. Publish the batch only after all expected IDs are accounted for.

```dot
"Revision and text" -> "Batch manifest"
"Batch manifest" -> "Encode A and B"
"Batch manifest" -> "Encode C"
"Encode C" -> "Join by ID"
"Encode A and B" -> "Join by ID"
"Join by ID" -> "Validate then publish"
```

## Worked example

Encode three passages with a fixed two-axis vocabulary. The axes count graph and systems concepts. Reverse the completion order of the batches. Rebuild the output matrix by stable identity and check that the first row still belongs to the first source. Then test a repeated response, a missing row and a nonfinite coordinate.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `rag-embedding.py` and run `python rag-embedding.py` with Python 3.11 or newer.

```python
import numpy as np

passages = [("a@2", "graph queue"), ("b@1", "cpu scheduling"),
            ("c@3", "graph cpu")]
def encode(text):
    words = text.split()
    return [words.count("graph"), words.count("cpu")]

def align(items, responses):
    keys = [key for key, text in items]
    expected = set(keys)
    if len(keys) != len(expected):
        raise ValueError("duplicate input")
    found = {}
    for key, raw in responses:
        if key in found or key not in expected:
            raise ValueError("unexpected response")
        v = np.asarray(raw, dtype=float)
        if v.shape != (2,) or not np.isfinite(v).all():
            raise ValueError("invalid vector")
        norm = np.linalg.norm(v)
        if not np.isfinite(norm) or norm == 0:
            raise ValueError("invalid norm")
        found[key] = v / norm
    if set(found) != expected:
        raise ValueError("missing response")
    return np.stack([found[key] for key in keys]) if keys else np.empty((0, 2))

batches = [passages[:2], passages[2:]]
rows = [(k, encode(t)) for batch in reversed(batches) for k, t in batch]
matrix = align(passages, rows)
print([k for k, _ in rows], matrix.round(3).tolist())
assert np.allclose(matrix[0], [1., 0.])
for broken in [rows + rows[:1], rows[:-1], [("a@2", [float("nan"), 1.])]]:
    try:
        align(passages, broken)
    except ValueError as err:
        print(err)
    else:
        raise AssertionError("incomplete vector batch accepted")
```

```text
['c@3', 'a@2', 'b@1'] [[1.0, 0.0], [0.0, 1.0], [0.707, 0.707]]
unexpected response
missing response
invalid vector
```

## Reading the result

The first response belongs to c@3. The matrix still begins with the graph-only article a@2. The mixed row has two equal coordinates of about 0.707 after normalization. The closed vocabulary is deliberately small. Text without either concept would produce a zero norm and require a fallback rather than being stored as a cosine vector.

## Reduce work without serving stale data

Cache embeddings under the encoder configuration and exact encoded text within a permitted scope. Maintain a separate mapping to source IDs and revisions. Two documents may share text while retaining different permissions, provenance and deletion schedules. A cached numerical result must not transfer visibility between them.

Batch by token budget as well as row count. Track truncation, failures and throughput by length. A vector width check will miss a model update that keeps the same dimension. Use reference queries and known passages to detect incompatible changes in ranking.

## Interview questions

### Why normalize at ingestion?

For a cosine index implemented as inner product, storing unit rows saves repeating the database normalization per query. Apply matching query normalization and preserve raw vectors if another metric requires them.

### Is a successful HTTP response enough to publish?

Verify all expected identities, numerical validity and dimensions. A partial successful response can leave gaps that only surface for specific queries.

### When should a failed batch be retried?

Retry transient transport failures with bounded attempts and stable identities. A zero vector or oversized input requires a data or configuration decision before repeating work.

## Revision

Version the exact encoder input, preserve identities across batches, validate every vector and publish only a complete aligned result.
