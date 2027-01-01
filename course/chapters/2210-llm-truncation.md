{"id": "llm-truncation", "p": "ai", "g": "Generative AI", "title": "Top-k and top-p", "level": "Intermediate", "tags": ["Construct a shortlist using rank or probability mass", "LLMs"], "prerequisites": "Temperature, softmax and cumulative probability", "related": ["llm-temperature", "gen-softmax"], "sources": {"Holtzman et al. · The curious case of neural text degeneration": "https://arxiv.org/abs/1904.09751", "Hugging Face · Generation": "https://huggingface.co/docs/transformers/en/main_classes/text_generation"}, "date": "2027-01-01", "module": "LLMs"}

## Construct a shortlist using rank or probability mass

A model completing capital of France is may concentrate most probability on one token. A story opening can spread probability over dozens of reasonable words. A fixed-width shortlist treats both distributions alike. A mass-based shortlist can shrink when the model is confident and expand when several candidates are plausible.

Top-k retains the k highest scores. In the definition used here ties are broken by token ID so exactly k survive when enough tokens exist. Nucleus or top-p sampling sorts probabilities in descending order and takes the smallest prefix whose cumulative mass reaches p. The token crossing the boundary must be included. Renormalize the survivors before drawing.

```math
m=\min\left\{j:\sum_{i=1}^{j}p_{(i)}\geq p_{\rm cut}\right\},\qquad
q_{(i)}=\frac{p_{(i)}}{\sum_{r=1}^{m}p_{(r)}}\quad (i\leq m)
```

## Define the order of operations

Combining these rules requires a convention. If top-k runs first, the remaining mass can be less than the original nucleus threshold. Recompute normalized probabilities on that smaller support before applying top-p. Temperature changes cumulative mass and therefore the nucleus size as well. Record the order for reproducible experiments.

```dot
"50, 20, 15, 10, 5" -> "Top 3"
"50, 20, 15, 10, 5" -> "80 percent mass"
"Top 3" -> "Normalize over 85"
"Normalize over 85" -> "80 percent of 85"
"80 percent of 85" -> "Keep first two"
"80 percent mass" -> "Keep first three"
```

## Worked example

Represent probabilities as integer weights summing to 100. With a threshold of 80 percent, the first two sum to 70 and the third raises the total to 85. If top-three is applied first, the new required mass is 68, so the first two suffice. Use rational arithmetic to make exact boundary behavior unambiguous.

## Implementation

Save as `llm-truncation.py` and run `python llm-truncation.py` with Python 3.11 or newer.

```python
from fractions import Fraction

def shortlist(weights, k=None, cutoff=Fraction(1)):
    if not 0 < cutoff <= 1 or any(x < 0 for x in weights):
        raise ValueError("invalid distribution")
    ranked = sorted((i for i, x in enumerate(weights) if x),
                    key=lambda i: (-weights[i], i))
    if k is not None:
        if k < 1:
            raise ValueError("empty top-k")
        ranked = ranked[:k]
    if not ranked:
        raise ValueError("no positive mass")
    threshold = cutoff * sum(weights[i] for i in ranked)
    kept, total = [], 0
    for i in ranked:
        kept.append(i)
        total += weights[i]
        if total >= threshold:
            break
    return {i: Fraction(weights[i], total) for i in kept}

w = [50, 20, 15, 10, 5]
p = Fraction(4, 5)
for k in [None, 3]:
    result = shortlist(w, k, p)
    print([(i, str(q)) for i, q in result.items()])
    assert sum(result.values()) == 1
assert list(shortlist([80, 20], cutoff=p)) == [0]
assert list(shortlist([1, 1, 1], k=2)) == [0, 1]
assert len(shortlist([20]*5, cutoff=p)) == 4
```

```text
[(0, '10/17'), (1, '4/17'), (2, '3/17')]
[(0, '5/7'), (1, '2/7')]
```

## Reading the result

The first distribution is divided by 85 and the second by 70. Top-p guarantees a cumulative threshold before final normalization, not a fixed number of words or an 80 percent chance of correctness. For a uniform five-token distribution, four tokens survive at the same cutoff. A first token with exactly 80 percent mass suffices alone.

Full sorting costs order V log V for vocabulary size V. A fixed small k can use a heap or a selection routine. Production samplers typically work on device and use floating-point scores. Their tie handling, minimum token counts and rounding may differ from this exact integer exercise.

## Check behavior across tasks

A hard cutoff can remove a rare but required name or closing token. Test long structured answers for premature termination and validate outputs independently. Consider whether deterministic selection or a constrained decoder better matches a task with a narrow set of legal responses.

## Interview questions

### Why include the crossing token?

Before adding it the cumulative probability is below the threshold. Excluding it violates the definition and could even leave no token when the first is very likely.

### What happens when p equals one?

All positive-mass candidates in the current support remain under exact arithmetic. A previous top-k filter or hard mask may already have removed some candidates.

### Does top-k equal one guarantee a globally most likely sentence?

It chooses a local maximum at every step. A slightly less probable first choice can lead to a much more probable continuation and a higher product of conditional probabilities.

## Revision

Sort, select, include the crossing item and renormalize. Specify ties, temperature and filter order when comparing experiments.
