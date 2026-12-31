{"id": "gen-probability", "p": "ai", "g": "Generative AI", "title": "Probability", "level": "Beginner", "tags": ["Turn next-token counts into conditional probabilities", "Mathematics"], "prerequisites": "Fractions, sums and multiplication", "related": ["gen-dot", "attention"], "sources": {"Dive into Deep Learning · Probability and statistics": "https://d2l.ai/chapter_preliminaries/probability.html", "NumPy · Random generator": "https://numpy.org/doc/stable/reference/random/generator.html", "Dive into Deep Learning · Softmax regression": "https://d2l.ai/chapter_linear-classification/softmax-regression.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Turn next-token counts into conditional probabilities

A small autocomplete system sees the prefix open the and must choose between book, door and file. Counting how often each word occurs in the whole corpus answers a different question from counting what follows this particular prefix. Conditioning means restricting attention to outcomes compatible with information already observed.

A random variable assigns a value to each possible outcome of an experiment. Here the variable is the identity of the next token under a fixed prefix. A discrete probability distribution gives each possible token a nonnegative mass and the masses sum to one. An observed count is a property of a finite dataset. A probability assigned by a model is a prediction that can be evaluated against later observations.

## Separate joint, marginal and conditional events

The joint event A and B requires both events. A marginal probability can be obtained by summing over all alternatives for another variable. Conditional probability divides the mass of compatible outcomes by the probability of the condition, provided that denominator is positive.

```math
P(B\mid A)=\frac{P(A,B)}{P(A)},\qquad
P(A,B)=P(A)P(B\mid A)
```

If the condition changes the next-token distribution, multiplying two marginal probabilities assumes away the dependency we want to model. Applying the product rule repeatedly gives the chain rule for a sequence. Each factor is conditioned on the preceding tokens. Include an end-of-sequence event when comparing the probability of completed sequences of different lengths.

```math
P(x_1,\ldots,x_T)=\prod_{t=1}^{T}P(x_t\mid x_1,\ldots,x_{t-1})
```

```dot
"100 training prefixes" -> "Open the 40"
"100 training prefixes" -> "Other 60"
"Open the 40" -> "Book 24"
"Open the 40" -> "Door 12"
"Open the 40" -> "File 4"
```

## Worked example

Assume 40 of 100 training examples have our prefix, with counts 24, 12 and 4. The other 60 examples contain six books, 18 doors and 36 files. The marginal probability of book is 30 divided by 100. The joint probability of the prefix and book is 24 divided by 100. Conditioning produces 0.24 divided by 0.40, or 0.60. Reversing the condition gives the probability of that prefix given book, which is 24 divided by 30, or 0.80.

If the probability of ending immediately after open the book is 0.5, then given open the, the probability of book followed by an end marker is 0.60 times 0.5, or 0.30. The next step depends on the word just selected.

The program builds a conditional table, validates its rows and uses repeated samples to compare empirical frequencies against the predicted distribution. An unseen context has no denominator. A simple additive prior is used only in that explicit fallback demonstration.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-probability.py` and run `python gen-probability.py` with Python 3.11 or newer.

```python
import numpy as np

counts = np.array([[24, 12, 4], [6, 18, 36]], dtype=np.float64)
joint = counts / counts.sum()
prefixes = joint.sum(axis=1, keepdims=True)
marginal = joint.sum(axis=0)
conditional = joint / prefixes
assert conditional.shape == (2, 3)
np.testing.assert_allclose(conditional.sum(axis=1), 1)
np.testing.assert_allclose(prefixes * conditional, joint)
print("book marginal", round(float(marginal[0]), 2))
print("given prefix", conditional[0].round(2).tolist())
print("reverse", round(float(joint[0, 0] / marginal[0]), 2))

def smooth(row, alpha):
    if alpha <= 0 or np.any(row < 0):
        raise ValueError("positive prior and nonnegative counts required")
    return (row + alpha) / (row.sum() + alpha * row.size)

unseen = smooth(np.zeros(3), 1)
np.testing.assert_allclose(unseen, np.full(3, 1/3))
rng = np.random.default_rng(11)
samples = rng.choice(3, size=20000, p=conditional[0])
observed = np.bincount(samples, minlength=3) / len(samples)
assert np.max(np.abs(observed - conditional[0])) < 0.02
print("sample frequencies within tolerance")
```

```text
book marginal 0.3
given prefix [0.6, 0.3, 0.1]
reverse 0.8
sample frequencies within tolerance
```

## Reading the result

Summing over tokens keeps a column of prefix probabilities with shape (2,1). This shape matters because broadcasting must divide each row by its own total. The sample check uses a fixed seed and a tolerance. Finite samples rarely match the probabilities exactly. Sampling from the fitted table tests the implementation. It cannot establish that real users follow that table.

## Connect probability to generation

An autoregressive language model learns a function mapping a context to token scores. Softmax converts them to probabilities. Greedy selection chooses the largest probability, whereas sampling can produce different valid continuations. Multiplying many small probabilities can underflow. Adding their logarithms preserves the ordering of positive products and is more numerically stable.

A dense table of C contexts and V tokens takes O(CV) memory. Exact long contexts are extremely sparse, which motivates models that share parameters across contexts. Evaluate probability assignments on held-out sequences, protect rare text from unnecessary exposure and remember that likely wording can still describe a false claim.

## Interview questions

### Why are the two conditional probabilities different?

They use the same joint count but normalize by different populations. One considers all matching prefixes and the other all occurrences of book.

### Why does one unseen continuation matter so much in a count model?

A zero factor makes the entire sequence probability zero. Smoothing assigns some mass to unseen events at the cost of changing probabilities for seen events.

### Does choosing the most likely next token always maximize the full sequence probability?

No. A slightly less likely first token may permit a much more probable continuation. Compare products of conditional probabilities for complete alternatives under the same stopping rule.

## Revision

Specify the event and its conditioning information. Check nonnegative normalized probabilities, use the chain rule for sequences and evaluate on data independent of fitting.
