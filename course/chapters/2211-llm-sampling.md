{"id": "llm-sampling", "p": "ai", "g": "Generative AI", "title": "Sampling", "level": "Intermediate", "tags": ["Draw a continuation and account for every stopping condition", "LLMs"], "prerequisites": "Probability distributions, temperature and candidate selection", "related": ["llm-truncation", "llm-temperature", "gen-gpt"], "sources": {"Hugging Face · Generation strategies": "https://huggingface.co/docs/transformers/en/generation_strategies", "Holtzman et al. · The curious case of neural text degeneration": "https://arxiv.org/abs/1904.09751"}, "date": "2027-01-01", "module": "LLMs"}

## Draw a continuation and account for every stopping condition

After a decoder computes next-token probabilities, a sampling rule must turn them into a choice. Greedy decoding takes a largest probability. Categorical sampling divides a unit interval into regions proportional to the probabilities and draws a uniform number. Selecting the region containing that number gives each token its assigned chance.

The distribution is conditional on the entire current prefix. Choosing a token changes the model input for the next step. The probability of a completed path is the product of the conditional probabilities along it, including any sampled end marker. Two locally plausible choices can lead to very different continuation distributions.

```math
F_i=\sum_{j=1}^i p_j,\qquad I=\min\{i:F_i>u\},\qquad 0\leq u<1
```

## Pick a reproducible boundary convention

Use half-open intervals including the lower endpoint and excluding the upper. For probabilities 0.6 and 0.4, a draw exactly equal to 0.6 selects the second token. A zero-probability token occupies no interval. Binary search for the first strictly greater cumulative value automatically skips such tokens. Re-normalize after filtering and reject invalid distributions instead of silently choosing a fallback word.

```dot
"Prefix" -> "Conditional weights"
"Conditional weights" -> "Cumulative intervals"
"Uniform draw" -> "Choose region"
"Cumulative intervals" -> "Choose region"
"Choose region" -> "Append or stop"
"Append or stop" -> "Prefix" [label="continue"]
```

## Worked example

Use integer masses to avoid floating-point endpoint ambiguity. The first step offers read with weight six and write with weight four. Reading leads to notes or an immediate end. Writing leads to code. Enumerate every possible initial ticket, then give the decoder a reproducible random number generator and a hard cap on draws. Keep the finish reason separate from the visible output.

## Implementation

Save as `llm-sampling.py` and run `python llm-sampling.py` with Python 3.11 or newer.

```python
from bisect import bisect_right
from itertools import accumulate
from random import Random

table = {
    "START": [("read", 6), ("write", 4)],
    "read": [("notes", 3), ("END", 1)],
    "write": [("code", 1)],
    "notes": [("END", 1)], "code": [("END", 1)]}

def pick(row, ticket):
    if any(w < 0 for _, w in row):
        raise ValueError("negative weight")
    bounds = list(accumulate(w for _, w in row))
    if not bounds or not 0 <= ticket < bounds[-1]:
        raise ValueError("out of range")
    return row[bisect_right(bounds, ticket)][0]

def generate(seed, limit):
    rng, result, state = Random(seed), [], "START"
    for _ in range(limit):
        row = table[state]
        state = pick(row, rng.randrange(sum(w for _, w in row)))
        if state == "END":
            return result, "end"
        result.append(state)
    return result, "limit"

choices = [pick(table["START"], i) for i in range(10)]
print(choices.count("read"), choices.count("write"))
print(generate(42, 3), generate(42, 1))
assert choices[6] == "write"
assert pick([("skip", 0), ("keep", 1)], 0) == "keep"
assert generate(42, 3)[1] == "end" and generate(42, 1)[1] == "limit"
```

```text
6 4
(['read', 'notes'], 'end') (['read'], 'limit')
```

## Reading the result

The first path read notes END has probability 0.6 times 0.75 times one, or 0.45. The path read END has probability 0.15. Writing code and stopping accounts for the remaining 0.4. Greedy decoding picks read notes here, but another weight table could make the most likely first choice lead to many individually unlikely paths.

Building cumulative masses costs linear work in the candidate count. Binary search costs logarithmic work once the boundaries exist. Since a language model usually changes the distribution after every step, precomputing one cumulative table for an entire response would be incorrect. The example uses last-token transitions to keep the full process inspectable.

## Diagnose repeatability

A seed can reproduce a draw sequence given the same generator and execution order. Different token ordering or an extra random draw can change the selected tokens. Record the generator, seed, model, tokenizer, sampler settings and stopping rules. For quality measurements compare repeated runs on a fixed set of prompts. A single appealing continuation is weak evidence.

## Interview questions

### Why test every ticket instead of drawing ten times?

Independent random draws need not match the exact proportions in a small sample. Exhausting a finite ticket space checks the mapping directly without a flaky frequency test.

### Can the last visible word imply successful completion?

The model might have reached a cap before producing the end marker. Track the finish reason and validate any required output structure before use.

### Why separate candidate filtering from sampling?

Filtering changes the support and relative mass. Sampling draws from that resulting distribution. Testing the two stages independently isolates errors in normalization from errors in random selection.

## Revision

Map masses to nonoverlapping intervals, sample from the current prefix and distinguish an end marker from a forced stop.
