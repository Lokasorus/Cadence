{"id": "vec-model", "p": "ai", "g": "Generative AI", "title": "Embedding models", "level": "Intermediate", "tags": ["Train a retrieval space from query and passage pairs", "Vector search"], "prerequisites": "Token embeddings, cosine similarity and training losses", "related": ["gen-embeddings", "gen-contextual", "llm-multimodal"], "sources": {"Reimers and Gurevych · Sentence-BERT": "https://arxiv.org/abs/1908.10084", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}, "date": "2027-01-01", "module": "Vector search"}

## Train a retrieval space from query and passage pairs

A learner types regain access. The support library contains reset password. The two strings share no word. To retrieve the passage using vector similarity, a model must learn that requests about access and instructions about passwords can be useful to each other. The similarity function alone has no such knowledge.

An embedding model maps a variable-length input into a fixed-width vector. A typical text encoder produces a vector for each token. A pooling step combines them into a single representation, possibly by averaging valid token states or selecting a special position. Training determines which objects should appear close. A shared vocabulary and equal width alone cannot align two independently trained spaces.

## Teach a pair of encoders to agree

Suppose a batch has B queries and B corresponding passages. Encode every query into a row of Q and every passage into a row of D. For normalized rows, the product of one query and one passage gives their cosine similarity. Score every pairing, divide by a positive temperature and apply cross-entropy with the paired passage as the target.

```math
S=QD^\top/\tau,\qquad
L=-\frac{1}{B}\sum_i\log\frac{\exp(S_{ii})}{\sum_j\exp(S_{ij})}
```

Other passages in the batch act as negatives. They can be too easy or accidentally relevant to the query. Select difficult negatives carefully and allow multiple positives when several documents solve the same problem. For asymmetric retrieval the question and passage may require different prefixes or even different encoders.

```dot
"Queries" -> "Query encoder"
"Passages" -> "Passage encoder"
"Query encoder" -> "Normalized rows Q"
"Passage encoder" -> "Normalized rows D"
"Normalized rows Q" -> "Pairwise scores"
"Normalized rows D" -> "Pairwise scores"
"Pairwise scores" -> "Diagonal targets"
```

## Worked example

Use three requests about access, invoices and delivery. Each request is paired with a short help title using different words. Train two tiny embedding tables by averaging token vectors and learning which pairs match. Compute every score at once. A query with reversed word order gives an additional check of the pooling behavior.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `vec-model.py` and run `python vec-model.py` with Python 3.11 or newer.

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(18)
torch.set_num_threads(1)
queries = ["regain access", "payment proof", "parcel location"]
docs = ["reset password", "download receipt", "track shipment"]
words = sorted(set(" ".join(queries + docs).split()))
ids = {w: i for i, w in enumerate(words)}
qmodel, dmodel = [nn.Embedding(len(ids), 6) for _ in range(2)]
opt = torch.optim.Adam([*qmodel.parameters(), *dmodel.parameters()], lr=.08)

def encode(model, texts):
    rows = []
    for text in texts:
        token_ids = torch.tensor([ids[w] for w in text.split()])
        rows.append(model(token_ids).mean(0))
    return F.normalize(torch.stack(rows), dim=1)

for step in range(100):
    Q = encode(qmodel, queries)
    D = encode(dmodel, docs)
    loss = F.cross_entropy(Q @ D.T / .15, torch.arange(3))
    opt.zero_grad()
    loss.backward()
    opt.step()

with torch.no_grad():
    index = encode(dmodel, docs)
    probes = encode(qmodel, queries + ["access regain"])
    ranked = (probes @ index.T).argmax(dim=1).tolist()
    print("retrieved", [docs[i] for i in ranked])
    assert ranked == [0, 1, 2, 0]
    assert torch.allclose(probes[0], probes[-1])
```

```text
retrieved ['reset password', 'download receipt', 'track shipment', 'reset password']
```

## Reading the result

All training pairs are recovered. Reversing the words leaves the query vector unchanged because mean pooling over static token rows is order independent. The exercise learns correspondences between a few observed tokens. It cannot handle unseen vocabulary and provides no evidence of semantic generalization. A contextual encoder can incorporate order before pooling.

## Choose an embedding model

Measure recall at the retrieval depth used downstream on unseen queries. Include short questions, domain terminology, multilingual inputs and confusable negatives. Check input length, pooling, normalization, vector width, latency and allowed deployment environment. An encoder that truncates the answer-bearing part of a document may appear weak for reasons unrelated to its learned geometry.

Store encoder revision, preprocessing and metric alongside the index. When changing spaces, build a separate index, evaluate it against the old one and switch the query encoder together with the matching index. Equal vector lengths do not prove compatibility.

## Interview questions

### Why precompute the passage vectors?

The passage encoder depends only on the passage. Reusing its output avoids running the encoder once per query-document pair, enabling fast search over many documents.

### What is a false negative in this training batch?

A document counted as an incorrect alternative may actually answer the question. Penalizing its similarity teaches the wrong distinction. Review overlapping passages and use multiple-positive objectives when needed.

### Why can strong classification embeddings perform poorly in retrieval?

A classifier may learn enough to separate coarse topics without preserving fine differences within one topic. Evaluate relevance at the query-document level.

## Revision

Define what a positive pair means, normalize consistently and test retrieval on unseen requests. Treat both encoders and the stored index as a compatible set.
