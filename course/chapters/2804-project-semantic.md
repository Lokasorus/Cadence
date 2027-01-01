{"id": "project-semantic", "p": "ai", "g": "Generative AI", "title": "Semantic search", "level": "Advanced", "tags": ["Learn a search space from paired descriptions", "Projects"], "prerequisites": "Word vectors, ranking, cosine similarity and evaluation", "related": ["vec-semantic", "vec-metrics", "vec-hybrid"], "sources": {"Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html", "PyTorch · EmbeddingBag": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.EmbeddingBag.html", "Ollama · Generate embeddings": "https://docs.ollama.com/api/embed"}, "date": "2027-01-01", "module": "Projects"}

## Learn a search space from paired descriptions

A learner types “remove upper item” into a study library. A dictionary index struggles to find “stack pop” because none of the surface words match. The real requirement is to rank the relevant note before related distractors such as a queue removal. This project learns the relationship from examples of how learners phrase the same concept.

A dual encoder maps a query and a document to vectors of equal width. The vectors can be compared cheaply, so the application can encode the documents ahead of time. Here the two sides share a tiny learned word table. The encoder averages a phrase's word vectors and normalizes the result. Order disappears in the average. This limitation matters for expressions like “A depends on B”.

## Supervise the ranking

One training row contains a query and the index of the correct note. Score that query against every candidate. With unit vectors the dot product equals cosine similarity. Dividing by a positive temperature changes how strongly the training objective penalizes close competitors. The minimum loss favors the correct note over all other notes in the training set.

```math
L_i=-\log\frac{\exp(q_i^\top d_{y_i}/T)}{\sum_j\exp(q_i^\top d_j/T)}
```

Every other document becomes a negative for that row. Duplicate explanations would introduce false negatives. The tiny corpus deliberately contains just one note for each operation. A production collection may need multiple relevant targets or a masked loss.

```dot
"Paired descriptions" -> "Train encoder"
"Train encoder" -> "Encode three notes"
"Train encoder" -> "Encode new query"
"Encode three notes" -> "Cosine scores"
"Encode new query" -> "Cosine scores"
"Cosine scores" -> "Rank and evaluate"
```

## Worked example

Train on two descriptions per note. Reserve a different combination of familiar words for evaluation. Compare a literal word-overlap baseline with the learned ranking. A query made entirely of unfamiliar words has no meaningful vector and must take a separate path.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `project-semantic.py` and run `python project-semantic.py` with Python 3.11 or newer.

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(12)
torch.set_num_threads(1)
docs = ["stack pop", "queue dequeue", "binary search"]
pairs = [("remove upper item", 0), ("take top element", 0),
         ("remove oldest item", 1), ("take front element", 1),
         ("halve sorted interval", 2), ("split ordered range", 2)]
test = [("take upper element", 0), ("remove front item", 1),
        ("halve ordered range", 2)]
vocab = sorted(set(" ".join(docs + [q for q, _ in pairs]).split()))
ids = {w: i for i, w in enumerate(vocab)}
model = nn.EmbeddingBag(len(ids), 12, mode="mean")

def encode(texts):
    words, offsets = [], []
    for text in texts:
        row = [ids[w] for w in text.split() if w in ids]
        if not row:
            raise ValueError("no known words")
        offsets.append(len(words))
        words.extend(row)
    return F.normalize(model(torch.tensor(words), torch.tensor(offsets)), dim=1)

optimizer = torch.optim.Adam(model.parameters(), lr=0.05)
queries = [q for q, _ in pairs]
target = torch.tensor([j for _, j in pairs])
for _ in range(180):
    scores = encode(queries) @ encode(docs).T
    loss = F.cross_entropy(scores / 0.12, target)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

with torch.no_grad():
    index = encode(docs)
    correct = 0
    for query, label in test:
        lexical = [len(set(query.split()) & set(d.split())) for d in docs]
        assert max(lexical) == 0
        first = int((encode([query]) @ index.T).argmax())
        correct += int(first == label)
        print(query, "->", docs[first])
    print("correct", correct, "of", len(test))
    assert correct == len(test)
    try:
        encode(["unknown"])
    except ValueError as err:
        print(err)
```

```text
take upper element -> stack pop
remove front item -> queue dequeue
halve ordered range -> binary search
correct 3 of 3
no known words
```

## Reading the result

The lexical baseline has three ties with no evidence. The embedding model can associate a new combination of training words with an operation. The examples share “remove” and “item”, so identifying the operation requires learning from distinctive words such as “front” and “upper”. Backpropagation adjusts both the query words and the note vectors. Recompute the note index after the final update.

This is a controlled recombination test with a vocabulary of only a few words. Its score gives little information about general English or spelling errors. A useful follow-up is a test with unseen synonyms, several notes about each topic and queries whose answer is absent. Measure recall at the number of results the reader actually sees.

## Deploy a practical version

Replace the small table with a pretrained sentence encoder or a local embedding endpoint. Record the model version, normalization and query formatting alongside the index. Exact scoring over N notes of dimension D costs time proportional to ND per query. At larger sizes compare approximate nearest neighbors against exact results before trading recall for speed. Keep lexical retrieval for identifiers and error codes.

## Interview questions

### Why avoid building the index before training?

The geometry changes after every update. The final query encoder must be compared against notes encoded in the same space.

### Can cosine similarity identify an unsupported query?

Even a poor query has a highest scoring neighbor. Calibrate a rejection rule using answerable and unanswerable examples and inspect the errors near the cutoff.

### Why use separate test phrases?

Repeating the training questions measures memorization. New combinations probe a limited form of generalization, and a separately collected test set gives a stronger estimate.

## Revision

Train on explicit relevance signals, freeze and rebuild the document vectors, and compare ranked results against a lexical baseline and unseen queries.
