{"id": "vec-representation", "p": "ai", "g": "Generative AI", "title": "Vector representation", "level": "Beginner", "tags": ["Choose coordinates that preserve the information a query needs", "Vector search"], "prerequisites": "Arrays, vector norms and text tokens", "related": ["gen-linear", "vec-model", "cosine"], "sources": {"Scikit-learn · Pairwise metrics and distances": "https://scikit-learn.org/stable/modules/metrics.html", "Faiss · Metric types and distances": "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances", "Scikit-learn · Nearest neighbors": "https://scikit-learn.org/stable/modules/neighbors.html"}, "date": "2027-01-01", "module": "Vector search"}

## Choose coordinates that preserve the information a query needs

A catalog stores programming questions. The literal code E42 must remain distinguishable from E24, while the phrases reset password and regain access should often be close. A single representation may struggle to satisfy both requirements. Start with the distinctions a retrieval system must preserve, then decide what each coordinate means.

## Sparse and dense coordinates

A lexical vector can dedicate one column to each term in a fixed dictionary. A document containing three distinct terms needs at most three nonzero counts regardless of dictionary size. A sparse representation stores the nonzero indices and values. An inverted index takes the opposite view and stores the document IDs and term statistics associated with each term.

A dense learned vector typically spreads information across a smaller fixed number of coordinates. An individual coordinate may have no stable human interpretation. The model, preprocessing and coordinate order together define the space. Two models producing 384 numbers do not necessarily place similar concepts along the same directions.

```math
x^\top y=\sum_{i\in \operatorname{supp}(x)\cap\operatorname{supp}(y)}x_i y_i
```

The support is the set of nonzero coordinates. For sparse dot products, coordinates outside the intersection contribute zero. Dense matrix multiplication may still be faster for moderately dense inputs because of contiguous memory access and vectorized operations.

```dot
"Text E42 reset" -> "Fixed dictionary"
"Fixed dictionary" -> "Sparse term counts"
"Sparse term counts" -> "Exact code match"
"Text E42 reset" -> "Learned encoder"
"Learned encoder" -> "Dense neighborhood"
```

## Worked example

Create a dictionary with two error codes and three ordinary words. Count E42 twice in one document. Compare a sparse dot product with its dense expansion. Then reorder the query vocabulary without updating the document. The shape still matches, yet the result changes. This illustrates why index metadata needs a representation version.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `vec-representation.py` and run `python vec-representation.py` with Python 3.11 or newer.

```python
from collections import Counter
import numpy as np

vocab = ["E42", "E24", "reset", "password", "account"]
def encode(text, columns):
    table = {term: i for i, term in enumerate(columns)}
    return Counter(table[w] for w in text.split() if w in table)

def dense(sparse, width):
    x = np.zeros(width, dtype=np.float32)
    for i, count in sparse.items():
        x[i] = count
    return x

def dot(a, b):
    if len(a) > len(b):
        a, b = b, a
    return sum(value * b.get(i, 0) for i, value in a.items())

doc = encode("E42 E42 reset password", vocab)
query = encode("E42 reset", vocab)
wrong = encode("E42 reset", ["E24", "E42", *vocab[2:]])
print(sorted(doc.items()))
print(dot(query, doc), dot(wrong, doc))
a, b = dense(query, 5), dense(doc, 5)
assert dot(query, doc) == a @ b == 3
assert dot(wrong, doc) == 1
assert dot(encode("missing", vocab), doc) == 0
print("dense bytes", b.nbytes)
```

```text
[(0, 2), (2, 1), (3, 1)]
3 1
dense bytes 20
```

## Reading the result

The correct score is two for the repeated code plus one for reset. The swapped vocabulary puts the query's E42 in column one, where this document has zero. The resulting score still looks plausible. Store a small reference input and check its coordinates when loading an index. Include case sensitivity and punctuation in the test, especially for exact identifiers.

## Estimate storage honestly

The dense vector contains five 32-bit floats and uses 20 bytes of element storage. A packed sparse layout with three 32-bit indices and three 32-bit counts takes 24 bytes before row offsets. For this tiny vector, sparse storage actually costs more. Python dictionaries add further overhead. With a 100,000-term vocabulary and just three nonzero entries the tradeoff reverses.

A million 768-dimensional float32 vectors occupy about 3.072 GB before metadata, copies and index structures. Reducing precision or dimension can save memory but can change the order of close neighbors. Evaluate recall on the stored representation.

## Interview questions

### Why keep error codes in a separate field?

An exact filter can distinguish similar identifiers even when a learned encoder places them close. Combine it with semantic retrieval for the explanatory text.

### What does an all-zero query mean here?

No term from the dictionary was recognized. A dot product gives all documents zero. Cosine would require division by a zero norm, so handle the unsupported query explicitly.

### When is iterating the smaller sparse map useful?

With expected constant-time lookups it takes work proportional to the smaller support. Sorted compressed arrays can instead use merge-style intersection for better locality.

## Revision

Name the coordinate space, representation version and element type. Compare actual storage costs and test that the query and index agree on feature identity.
