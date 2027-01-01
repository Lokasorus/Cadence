{"id": "gen-attention", "p": "ai", "g": "Generative AI", "title": "Attention", "level": "Intermediate", "tags": ["Retrieve different source evidence at each decoding step", "NLP"], "prerequisites": "Softmax, weighted averages and sequence encoders", "related": ["gen-rnn", "gen-softmax", "attention"], "sources": {"Bahdanau, Cho and Bengio · Neural machine translation with alignment": "https://arxiv.org/abs/1409.0473", "Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762"}, "date": "2027-01-01", "module": "NLP"}

## Retrieve different source evidence at each decoding step

Translating a long sentence through just the encoder's final hidden state forces all details through a fixed-size representation. When the decoder needs a particular date or place, earlier source information may be difficult to recover. Attention retains a collection of source states and computes a fresh weighted summary for each query.

A query represents what the current step needs. Each key represents attributes used for matching. The value at the same position carries information to retrieve. The key and value can be different projections of the same state. An attention score compares one query with one key. Normalize scores across eligible keys and combine values using the resulting weights.

```math
e_{ti}=v^\top\tanh(W_q q_t+W_k k_i+b),\qquad
\alpha_{ti}=\frac{\exp(e_{ti})}{\sum_{j\in S_t}\exp(e_{tj})},\qquad
c_t=\sum_{i\in S_t}\alpha_{ti}V_i
```

## Why the scoring function matters

The expression above uses additive attention. The two projections give queries and keys a common width even when the original dimensions differ. A learned vector turns the nonlinear combination into one score. Removing tanh from this particular sum would cause the query contribution to cancel under softmax because it adds the same constant to every key. Dot-product scoring instead creates interactions through multiplication.

Cross-attention uses queries from one sequence and keys and values from another. Self-attention draws all three from the same sequence. The permitted source positions are a separate design choice. A decoder can attend to a complete source sentence while limiting target-side self-attention to the prefix.

```dot
"Target query" -> "Additive scorer"
"Source keys" -> "Additive scorer"
"Additive scorer" -> "Mask then softmax"
"Mask then softmax" -> "Weighted sum"
"Source values" -> "Weighted sum"
```

## Worked example

A source has two valid positions and one padding position. Project its keys to coordinates minus one and one. Define a score that peaks at a match using the difference between two shifted tanh functions. The first query matches the first position. Switching the query reverses the preference. Assign the padded value a huge magnitude to expose masking errors.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-attention.py` and run `python gen-attention.py` with Python 3.11 or newer.

```python
import numpy as np

keys = np.array([-1., 1., 0.])
values = np.array([[2., 0.], [0., 4.], [999., 999.]])
mask = np.array([True, True, False])

def attend(query, valid):
    if not valid.any():
        raise ValueError("empty source")
    d = keys - query
    scores = 2 * (np.tanh(d + .5) - np.tanh(d - .5))
    scores = np.where(valid, scores, -np.inf)
    mass = np.exp(scores - scores.max())
    weights = mass / mass.sum()
    return weights, weights @ values

for q in [-1., 1.]:
    w, context = attend(q, mask)
    print(w.round(3).tolist(), context.round(3).tolist())
    assert np.isclose(w.sum(), 1) and w[2] == 0
    assert np.argmax(w) == (0 if q < 0 else 1)
try:
    attend(0., ~np.ones(3, dtype=bool))
except ValueError as err:
    print(err)
```

```text
[0.844, 0.156, 0.0] [1.687, 0.625]
[0.156, 0.844, 0.0] [0.313, 3.375]
empty source
```

## Reading the result

For a match the score is four times tanh of one half. The other valid position has a smaller but finite score. Consequently both real values contribute. The resulting first coordinate is twice the first weight and the second is four times the second weight. The impossible position receives zero mass because its score was excluded before normalization.

Subtracting the maximum protects the exponential from overflow. If every score were minus infinity the subtraction would be undefined. Detect the empty set before applying softmax. On large source collections each query still inspects every eligible key. Precomputing projected source keys saves repeated projection work but leaves the comparisons.

## Interpret with care

Weights describe one intermediate aggregation. Equal weights can combine very different value magnitudes. Other layers and residual paths also affect predictions. To study dependence on a source phrase, compare outputs after carefully controlled edits in addition to inspecting weights.

## Interview questions

### Why avoid hard argmax during training?

A hard choice changes discontinuously and offers no ordinary gradient through the selected index. A weighted sum lets a loss change relative scores through a differentiable path.

### Can attention produce a value outside the input range?

With nonnegative normalized weights each coordinate of this sum lies between its minimum and maximum source values. A learned output projection or residual can move the final representation outside that range.

### How does padding change the denominator?

Even a zero-valued padded row steals probability if its score is finite. Mask the score before normalization or explicitly renormalize the surviving weights.

## Revision

Choose query, keys, values and eligible positions. Score pairs, mask, normalize across sources and inspect which value coordinates actually reach the output.
