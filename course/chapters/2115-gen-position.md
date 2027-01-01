{"id": "gen-position", "p": "ai", "g": "Generative AI", "title": "Position encoding", "level": "Intermediate", "tags": ["Give an attention score information about order", "NLP"], "prerequisites": "Trigonometry, dot products and multi-head attention", "related": ["gen-mha", "gen-dot", "attention"], "sources": {"Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762", "Su et al. · RoFormer": "https://arxiv.org/abs/2104.09864"}, "date": "2027-01-01", "module": "NLP"}

## Give an attention score information about order

Compare dogs chase cats with cats chase dogs. Full self-attention on token vectors alone has a symmetry. Permuting the input rows permutes queries, keys and values in the same way. The output rows follow the permutation. Pooling those rows by a mean can lose the distinction altogether. A causal mask already changes visibility by position, but a model can still benefit from explicit distance information.

## Three ways to represent a position

A learned absolute embedding adds one trainable vector for each position to its token vector. It can fit position-specific behavior, at the cost of a finite learned table. A sinusoidal encoding adds pairs of sine and cosine values evaluated at different frequencies. Small offsets rotate each pair by an amount determined by its frequency. This supplies both slowly and rapidly changing channels without a learned row for every position.

Rotary position embedding (RoPE) applies rotations to pairs of projected query and key features. For one pair and angular frequency w, let R be the usual planar rotation. Rotations preserve lengths and the transpose is the inverse. The dot product therefore depends on the difference between positions when the original features are held fixed.

```math
(R(m\omega)q)^\top R(n\omega)k=q^\top R((n-m)\omega)k
```

Different pairs use different frequencies. The attention mechanism still sees content. Equal position differences do not force equal scores when the underlying queries or keys differ.

```dot
"Query at m" -> "Rotate by m times w"
"Key at n" -> "Rotate by n times w"
"Rotate by m times w" -> "Dot product"
"Rotate by n times w" -> "Dot product"
"Dot product" -> "Relative angle"
```

## Worked example

Use a four-dimensional head made of two adjacent pairs. The first rotates by one radian per step. The other rotates by 0.01 radians. Place the query at two and the key at five. Moving both forward by ten should preserve the dot product. Moving only the key changes their separation and usually changes the score.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-position.py` and run `python gen-position.py` with Python 3.11 or newer.

```python
import numpy as np

def rotate(x, pos):
    if x.size % 2:
        raise ValueError("need pairs")
    pairs = x.reshape(-1, 2)
    frequencies = 10000. ** (-np.arange(0, x.size, 2) / x.size)
    angles = pos * frequencies
    c, s = np.cos(angles), np.sin(angles)
    a, b = pairs.T
    return np.column_stack((a*c - b*s, a*s + b*c)).ravel()

q = np.array([1., 2., 0., 1.])
k = np.array([2., 0., 1., 1.])
def score(m, n):
    return rotate(q, m) @ rotate(k, n)

for m, n in [(2, 5), (12, 15), (2, 6)]:
    value = score(m, n)
    print(m, n, round(float(value), 5))
    assert np.isclose(value, q @ rotate(k, n-m))
    assert np.isclose(np.linalg.norm(q), np.linalg.norm(rotate(q, m)))
assert np.isclose(score(2, 5), score(12, 15))
assert not np.isclose(score(2, 5), score(2, 6))
```

```text
2 5 -0.38596
12 15 -0.38596
2 6 -3.29531
```

## Reading the result

The two equal results demonstrate a common shift on fixed content. The final result changes because the offset is four instead of three. This experiment leaves out the ordinary square-root scaling, which would multiply all three scores by the same constant. Rotation costs linear work in head width per position.

## Incremental generation

A cached decoder may store keys after rotation. At the next step rotate the new query using its true index in the sequence and compare it to those keys. Restarting the query index at zero while keeping old key angles introduces an inconsistent offset. Compare cached and full-sequence logits to catch this mistake.

The mathematical ability to evaluate a rotation for a large index does not ensure that the model learned to use those distances. Validate long-context retrieval at multiple offsets and measure quality near the ends and in the middle.

## Interview questions

### Why avoid one scalar index added to every coordinate?

A large common offset can dominate feature magnitudes. Multiple bounded frequencies provide several distance scales and leave a model free to use different pairs.

### Does RoPE rotate the values in this construction?

Only the queries and keys are rotated. Values are combined using the resulting attention weights. An implementation must match its trained feature pairing convention.

### Are adjacent pairs the only valid layout?

A model can pair corresponding coordinates across halves instead. Using a different layout with the same trained weights changes which features interact. Check the checkpoint convention when converting weights.

## Revision

Position can enter as added features or through the matching operation. For rotary encoding, check lengths, relative offsets and agreement between cached and full decoding.
