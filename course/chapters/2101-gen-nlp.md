{"id": "gen-nlp", "p": "ai", "g": "Generative AI", "title": "NLP basics", "level": "Beginner", "tags": ["Turn a sentence into evidence for a language task", "NLP"], "prerequisites": "Basic Python, sets, vectors and evaluation splits", "related": ["gen-ml", "gen-supervised", "case-search"], "sources": {"NLTK Book · Language processing and Python": "https://www.nltk.org/book/ch01.html", "Hugging Face · Tokenization algorithms": "https://huggingface.co/docs/transformers/tokenizer_summary", "scikit-learn · Common pitfalls": "https://scikit-learn.org/stable/common_pitfalls.html"}, "date": "2027-01-01", "module": "NLP"}

## Turn a sentence into evidence for a language task

A learner types I cannot open my notes. The application could retrieve troubleshooting guides, classify the request for support, locate the name of the affected document or generate an explanation. All four tasks start with the same text. They require different output contracts, supervision and evaluation. Choosing a model before identifying the task makes it difficult to decide what success means.

Natural language processing studies computational methods that work with human language. A document is a unit of text for the task. A corpus is a collection of documents. A token is a unit produced by a chosen segmentation rule. A vocabulary maps units to identities. A representation turns text into numbers that a scoring function or learned model can process. A sentence can have multiple legitimate representations depending on the decision.

## Build a transparent retrieval baseline

Start with a tiny help collection. Normalize case, split the English examples into word-like tokens and count occurrences per document. The resulting bag of words ignores order. Its strength is interpretability. Each nonzero feature points to an observed word. Its limitation is that two sentences with the same counts become indistinguishable.

For a query count vector q and document count vector d, their dot product sums products of matching term counts. A repeated query word increases its weight. A long document may gain an advantage through repeated terms. Dividing by the product of vector lengths gives cosine similarity, which controls for overall scale. A zero-vector query has no direction. Return a clear empty result when the vocabulary has no matching terms.

```math
s(q,d)=\frac{\sum_i q_id_i}{\sqrt{\sum_i q_i^2}\sqrt{\sum_i d_i^2}}
```

Fit the vocabulary on the training or indexed collection. Reuse that mapping at query time. A query-only term must not shift existing columns. A production representation can include subwords, phrases or contextual embeddings, but the agreement between indexing and inference remains essential.

```dot
"Support articles" -> "Fixed vocabulary"
"Fixed vocabulary" -> "Document counts"
"New question" -> "Query counts"
"Fixed vocabulary" -> "Query counts"
"Query counts" -> "Similarity ranking"
"Document counts" -> "Similarity ranking"
```

## Worked example

Take three documents, open notes offline, reset account password and share notes safely. A query open my notes has two known coordinates. The first document shares both. Its score is two divided by the square root of six, about 0.816. The third document shares only notes and scores about 0.408. The account article has no overlap.

Now compare students help tutors with tutors help students. A count model assigns them identical representations, even though the roles have reversed. This counterexample matters more than a high score on a single easy query. Build test cases for word order, negation, abbreviations, spelling variants and queries that should yield no answer.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-nlp.py` and run `python gen-nlp.py` with Python 3.11 or newer.

```python
import re
import numpy as np
from collections import Counter

docs = ["open notes offline", "reset account password", "share notes safely"]
def tokens(text):
    return re.findall(r"[a-z]+", text.casefold())

vocab = sorted({t for doc in docs for t in tokens(doc)})
def counts(text):
    row = Counter(tokens(text))
    return np.array([row[t] for t in vocab], dtype=float)

matrix = np.stack([counts(text) for text in docs])
def retrieve(text):
    q = counts(text)
    denominator = np.linalg.norm(matrix, axis=1) * np.linalg.norm(q)
    scores = np.divide(matrix @ q, denominator, out=np.zeros(len(docs)),
                       where=denominator > 0)
    return [(int(i), round(float(scores[i]), 3))
            for i in np.argsort(-scores, kind="stable") if scores[i] > 0]

print(retrieve("Open my notes"))
print(retrieve("unlisted vocabulary"))
assert retrieve("reset password")[0][0] == 1
assert not retrieve("unlisted vocabulary")
assert Counter(tokens("students help tutors")) == Counter(tokens("tutors help students"))
print("order lost")
```

```text
[(0, 0.816), (2, 0.408)]
[]
order lost
```

## Reading the result

The vocabulary contains eight distinct terms. Each document has three active coordinates. The second query produces no spurious winner because division is guarded and zero scores are excluded. The final check compares counts built directly from the two sentences to isolate order loss from vocabulary coverage.

A dense scan across N documents and V terms costs O(NV) arithmetic and memory for the stored matrix. Sorting all scores adds O(N log N). Sparse inverted indexes skip most zero entries. Compare retrieval recall at k on judged questions, classification precision and recall on labeled examples, and generation faithfulness against evidence. The same metric cannot answer all three questions.

The example's ASCII word pattern is intentionally narrow. It loses many scripts and punctuation-sensitive terms. Evaluate language coverage before deploying globally. Restrict the searchable collection to documents the user can access and avoid retaining raw queries containing personal details when aggregate feedback is enough.

## Interview questions

### Why can vocabulary construction leak evaluation information?

Fitting a representation on future labeled examples can reveal terms unavailable at the intended training point. Match the corpus boundary to the actual deployment task.

### When are word counts a reasonable first solution?

Exact technical identifiers, short controlled vocabularies and explainable keyword search often benefit from a simple lexical baseline. Test paraphrases separately.

### How would you improve a system that retrieves help about enabling a feature for a query about disabling it?

Build labeled contrast pairs, preserve negation and action words, try phrase or contextual features and compare error rates on the paired examples.

## Revision

Define the task and unit of evaluation, freeze the text-to-feature mapping and test which distinctions the representation loses.
