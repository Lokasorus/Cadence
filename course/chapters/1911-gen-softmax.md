{"id": "gen-softmax", "p": "ai", "g": "Generative AI", "title": "Softmax", "level": "Intermediate", "tags": ["Normalize competing token scores without overflowing", "Mathematics"], "prerequisites": "Exponentials, vectors and conditional probabilities", "related": ["gen-probability", "gen-matrices", "attention"], "sources": {"PyTorch · Softmax": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.Softmax.html", "Dive into Deep Learning · Softmax regression": "https://d2l.ai/chapter_linear-classification/softmax-regression.html", "Dive into Deep Learning · Probability and statistics": "https://d2l.ai/chapter_preliminaries/probability.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Normalize competing token scores without overflowing

A language model produces three scores for a toy vocabulary, one each for rain, sun and snow. The values are 2, 1 and 0. They describe relative preference but cannot be sampled as probabilities because their sum is three and a real model can also emit negative values. A softmax maps a finite vector of scores, called logits, into a distribution over mutually exclusive choices.

The exponential turns each logit into a positive weight. Dividing by the sum makes the weights add to one. This changes the scale while preserving the ranking for finite real scores. Differences matter. If the rain logit exceeds the sun logit by one, their probability ratio is the exponential of one regardless of what other choices exist. Adding another candidate changes their individual probabilities because the denominator grows.

```math
p_i=\frac{\exp(z_i)}{\sum_j\exp(z_j)},\qquad
\frac{p_i}{p_j}=\exp(z_i-z_j)
```

## Subtract a shared maximum

A naive float calculation with logits 1,002, 1,001 and 1,000 can overflow before division. Subtracting the same value c from every logit multiplies every exponential by the same factor, which cancels. Choosing the maximum makes the largest exponent zero and its exponential one. Every other exponential lies between zero and one in floating-point arithmetic, with very small terms possibly rounding to zero.

```math
p_i=\frac{\exp(z_i-m)}{\sum_j\exp(z_j-m)},\qquad m=\max_j z_j
```

In a batch, compute this maximum separately for each distribution. For logits shaped (batch, time, vocabulary), normalize over the vocabulary axis. Normalizing across time might still produce plausible numbers while answering a different question. In attention, the analogous normalization is over eligible key positions for each query.

```dot
"Scores 1002, 1001, 1000" -> "Subtract row maximum"
"Subtract row maximum" -> "Shifted 0, -1, -2"
"Shifted 0, -1, -2" -> "Positive weights"
"Positive weights" -> "Divide by row total"
```

## Worked example

For (2,1,0), the shifted weights are approximately (1,0.3679,0.1353). Their sum is 1.5032, so the probabilities are approximately (0.6652,0.2447,0.0900). The same numbers appear for (1002,1001,1000). Masking the middle choice removes its contribution and raises the first probability to about 0.8808.

Dividing logits by a positive temperature changes the gaps. At temperature two the first gap becomes 0.5, giving a less concentrated distribution. A lower positive temperature sharpens it. Temperature zero needs a separately defined deterministic choice policy. It cannot be used as an ordinary divisor.

The implementation checks an explicit validity mask before computing the maximum. A row without an eligible token has no categorical distribution under this contract, so it raises a clear error. NumPy computes the result and PyTorch independently verifies the unmasked rows.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-softmax.py` and run `python gen-softmax.py` with Python 3.11 or newer.

```python
import numpy as np
import torch

def softmax(logits, allowed, temperature=1.0):
    z = np.asarray(logits, dtype=np.float64)
    mask = np.asarray(allowed, dtype=bool)
    if z.ndim != 2 or z.shape != mask.shape:
        raise ValueError("expected equal batch and vocabulary shapes")
    if not np.isfinite(temperature) or temperature <= 0:
        raise ValueError("invalid temperature")
    if not np.isfinite(z[mask]).all() or not mask.any(axis=1).all():
        raise ValueError("invalid row")
    z = np.where(mask, z, -np.inf)
    weights = np.exp((z - z.max(axis=1, keepdims=True)) / temperature)
    return weights / weights.sum(axis=1, keepdims=True)

scores = np.array([[2., 1., 0.], [1002., 1001., 1000.]])
keep = np.ones_like(scores, dtype=bool)
probs = softmax(scores, keep)
np.testing.assert_allclose(probs.sum(axis=1), 1)
np.testing.assert_allclose(probs[0], probs[1])
np.testing.assert_allclose(probs, torch.tensor(scores).softmax(dim=-1).numpy())
print("base", probs[0].round(4).tolist())
print("warm", softmax(scores, keep, 2)[0].round(4).tolist())
keep[0, 1] = False
masked = softmax(scores, keep)
assert masked[0, 1] == 0
print("masked", masked[0].round(4).tolist())
keep[1, :] = False
try:
    softmax(scores, keep)
except ValueError as error:
    print(error)
```

```text
base [0.6652, 0.2447, 0.09]
warm [0.5065, 0.3072, 0.1863]
masked [0.8808, 0.0, 0.1192]
invalid row
```

## Reading the result

The first two rows normalize identically. The masked choice receives exactly zero. The invalid row is detected before subtracting negative infinity from itself. In padded attention some implementations define a zero output for an empty query row. That is a separate application rule and should be tested explicitly.

A distribution over V choices requires O(V) arithmetic. Materializing probabilities for B sequences and T positions costs O(BTV) memory. For a next-token interface request only the needed positions. For training, use a stable combined cross-entropy routine on logits. A high softmax score expresses relative model preference among supplied choices. Check calibration and correctness on held-out examples before interpreting it as confidence.

## Interview questions

### Why does the largest logit give the same greedy choice before and after softmax?

Exponentiation is increasing and every candidate shares the same positive denominator. A consistent tie rule handles equal scores.

### Why not normalize by dividing each score by the raw sum?

Negative scores can yield negative probabilities and the sum can be zero. Softmax creates positive weights and has a useful shift-invariance property.

### Can temperature correct a wrong ranking?

A positive scalar temperature changes concentration and leaves rank order unchanged. It can improve calibration on a validation set but cannot promote a lower-ranked candidate above the current maximum.

## Revision

Subtract the maximum per distribution, mask before normalization and verify the intended axis sums to one. Treat empty rows and zero temperature explicitly.
