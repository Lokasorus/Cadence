{"id": "llm-temperature", "p": "ai", "g": "Generative AI", "title": "Temperature", "level": "Intermediate", "tags": ["Change the concentration of a next-token distribution", "LLMs"], "prerequisites": "Softmax, exponentials and probability ratios", "related": ["gen-softmax", "gen-gpt"], "sources": {"Hugging Face · Generation": "https://huggingface.co/docs/transformers/en/main_classes/text_generation", "Hugging Face · Generation strategies": "https://huggingface.co/docs/transformers/en/generation_strategies"}, "date": "2027-01-01", "module": "LLMs"}

## Change the concentration of a next-token distribution

A model produces raw scores called logits for possible next tokens. A completion system can choose the highest score every time or sample from a distribution. Temperature rescales the differences between logits before normalization. The trained weights stay fixed. The immediate effect is on the relative likelihood of alternatives at this particular step.

For positive temperature T, divide each logit z by T and apply softmax. Taking the ratio between two resulting probabilities cancels their shared denominator. Their log odds are the original logit gap divided by temperature.

```math
p_i(T)=\frac{\exp(z_i/T)}{\sum_j\exp(z_j/T)},\qquad
\log\frac{p_i(T)}{p_j(T)}=\frac{z_i-z_j}{T}
```

## Reason from the gap

A gap of two yields odds of about 7.39 to one at temperature one. At one half, the gap becomes four and the odds increase to about 54.6 to one. At two, the effective gap is one and the odds fall to about 2.72 to one. The ranking stays fixed for positive temperatures. Sampling from that ranking changes because the mass changes.

As temperature approaches zero, a unique maximum dominates. With exact ties, equal maxima share the limiting mass. Dividing by zero is undefined. Implement greedy selection as an explicit branch with a documented tie policy. At very high temperatures the distribution approaches uniformity over eligible finite logits. A position masked to minus infinity remains excluded.

```dot
"Logits 4, 2, 1" -> "Center on maximum"
"Center on maximum" -> "T = 0.5"
"Center on maximum" -> "T = 2"
"T = 0.5" -> "Odds about 54.6"
"T = 2" -> "Odds about 2.72"
```

## Worked example

Add a fourth candidate whose score is masked. Evaluate three temperatures and measure entropy, the average surprise under each distribution. Subtract the maximum logit before dividing so large common offsets do not overflow exponentiation. Reject invalid inputs separately from the greedy branch.

## Implementation

Save as `llm-temperature.py` and run `python llm-temperature.py` with Python 3.11 or newer.

```python
from math import exp, log, isfinite, isclose

def distribution(z, t):
    if not z or not isfinite(t) or t < 0:
        raise ValueError("invalid scores or temperature")
    if any(not isfinite(x) and x != -float("inf") for x in z):
        raise ValueError("invalid logit")
    peak = max(z)
    if not isfinite(peak):
        raise ValueError("no eligible token")
    if t == 0:
        first = z.index(peak)
        return [float(i == first) for i in range(len(z))]
    mass = [exp((x - peak) / t) for x in z]
    total = sum(mass)
    return [m / total for m in mass]

z = [4., 2., 1., -float("inf")]
entropies = []
for t in [.5, 1., 2.]:
    p = distribution(z, t)
    h = -sum(x * log(x) for x in p if x > 0)
    entropies.append(h)
    print(t, [round(x, 4) for x in p], round(h, 4))
    assert isclose(log(p[0]/p[1]), 2/t) and p[-1] == 0
    assert distribution([x+1000 for x in z], t) == p
assert entropies[0] < entropies[1] < entropies[2]
assert distribution([2., 2.], 0) == [1., 0.]
```

```text
0.5 [0.9796, 0.0179, 0.0024, 0.0] 0.1069
1.0 [0.8438, 0.1142, 0.042, 0.0] 0.5243
2.0 [0.6285, 0.2312, 0.1402, 0.0] 0.906
```

## Reading the result

Entropy increases in this example while the same candidate remains most probable. The zero entry disappears from the entropy sum because its limiting contribution is zero. The offset test demonstrates that only differences matter. The computation takes one pass to find the maximum and linear work to normalize.

## What this setting cannot guarantee

For a fixed prefix, greedy selection usually ignores positive temperature because the maximum is unchanged. A sampled sequence can diverge after one different token changes all subsequent prefixes. Lower temperature can make a consistently wrong answer more frequent. It does not retrieve missing facts or verify a calculation.

When tuning an application, vary one setting at a time with fixed prompts and model versions. Collect repeated runs for stochastic settings. Measure task accuracy, format validity and diversity separately, including uncertainty across prompts.

## Interview questions

### Why can top-p interact with temperature?

The set of tokens required to reach a cumulative mass changes as probabilities flatten. Applying the cutoff before or after scaling can select different candidates.

### Is zero temperature a promise of identical responses?

A greedy rule is deterministic for fixed logits and tie policy. Model revisions, numerical kernels and changes to the input can still change those logits.

### Can temperature revive a masked token?

A hard exclusion represented by minus infinity keeps zero mass for finite positive temperatures. A large finite negative penalty is different and may become less effective as temperature increases.

## Revision

Scale gaps, preserve rank and inspect probability mass. Treat greedy selection as a separate decision and evaluate output quality empirically.
