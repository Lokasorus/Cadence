{"id": "llm-evaluation", "p": "ai", "g": "Generative AI", "title": "Selection and evaluation", "level": "Intermediate", "tags": ["Select a model using paired evidence and hard constraints", "LLMs"], "prerequisites": "Evaluation splits, uncertainty and application quality checks", "related": ["gen-statistics", "gen-fit", "llm-hallucinations", "llm-structured"], "sources": {"Liang et al. · Holistic evaluation of language models": "https://arxiv.org/abs/2211.09110", "Zheng et al. · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena": "https://arxiv.org/abs/2306.05685"}, "date": "2027-01-01", "module": "LLMs"}

## Select a model using paired evidence and hard constraints

A study assistant answers both short factual questions and multi-paragraph explanations. A model that wins a general leaderboard might miss the application's latency target or consistently mishandle citations. Selection starts with the actual request distribution, failure costs and deployment constraints. Define the unit of success before looking at model results.

## Separate feasibility from preference

Some requirements are gates. A candidate that cannot run in the allowed environment or violates a required output contract may be ineligible regardless of its mean score. Other measures support tradeoffs among feasible candidates. Compare task success by request type, tail latency, cost per successful answer and the handling of unsupported questions.

Use the same held-out prompts for every candidate. Preserve the retrieval snapshot, scoring rubric, tools and decoding budget. If each model needs its own prompt format, tune on development data and report the comparison as an end-to-end system comparison. Include timeouts and invalid outputs in the denominator.

```math
\widehat{Q}=\sum_s w_s\widehat{q}_s,\qquad
\widehat{q}_s=\frac{1}{n_s}\sum_{i\in s}\mathbf{1}[\text{pass}_i]
```

The weights describe expected traffic. An evaluation set can intentionally overrepresent a rare task for better measurement, then use traffic weights for an overall estimate. Always retain the individual slice results so a large easy category cannot hide weak performance elsewhere.

```dot
"Shared test prompts" -> "System A"
"Shared test prompts" -> "System B"
"System A" -> "Paired outcomes"
"System B" -> "Paired outcomes"
"Paired outcomes" -> "Check limits"
"Check limits" -> "Compare eligible systems"
```

## Worked example

Test four short and four long prompts. Real traffic is assumed to be 75 percent short. A handles all short questions and half the long ones. B misses one short question and answers all long ones. A latency gate requires the nearest-rank 95th percentile to stay at or below 900 milliseconds. Use synthetic measurements to illustrate both weighting and the limited information in a tiny sample.

## Implementation

Save as `llm-evaluation.py` and run `python llm-evaluation.py` with Python 3.11 or newer.

```python
from math import ceil
from itertools import product

runs = {
    "A": ([1, 1, 1, 1, 1, 0, 1, 0], [310, 320, 290, 350, 540, 760, 640, 800]),
    "B": ([1, 0, 1, 1, 1, 1, 1, 1], [330, 340, 350, 320, 710, 950, 780, 860])}

def summarize(rows):
    passed, ms = rows
    short, long = sum(passed[:4])/4, sum(passed[4:])/4
    p95 = sorted(ms)[ceil(.95 * len(ms))-1]
    return .75*short + .25*long, p95, sum(passed)/len(passed)

eligible = {}
for name, rows in runs.items():
    score, p95, raw = summarize(rows)
    print(name, score, p95, raw)
    if p95 <= 900:
        eligible[name] = score

a, b = runs["A"][0], runs["B"][0]
gaps = [x-y for x, y in zip(a, b)]
def resampled_means(group):
    return [sum(sample)/len(group)
            for sample in product(group, repeat=len(group))]
short, long = resampled_means(gaps[:4]), resampled_means(gaps[4:])
wins = sum(.75*s + .25*l > 0 for s in short for l in long)
print("positive resampled gaps", wins, "of", len(short)*len(long))
assert set(eligible) == {"A"}
assert min(short)*.75 + min(long)*.25 < 0
```

```text
A 0.875 800 0.75
B 0.8125 950 0.875
positive resampled gaps 36160 of 65536
```

## Reading the result

B wins the unweighted average. A wins after traffic weighting and is the only candidate within this example's latency gate. With eight measurements the empirical 95th percentile is simply the largest observation. One slow response determines the gate. Repeated measurements under realistic concurrency are essential before making a deployment decision.

## Quantify the paired difference

Each element of gaps compares two systems on the same prompt. The program enumerates all ordered resamples with replacement inside each slice. Each slice has four to the fourth possible index sequences. Combining them gives 65,536 paired bootstrap outcomes. Some favor B despite a positive observed difference for A. The count describes this empirical resampling distribution and is not the probability that A is universally superior.

For larger suites draw a practical number of resamples and group related prompts by user or document when they are correlated. Use confidence intervals and predefined tolerances. If a language model judges open answers, blind system identities, swap presentation order and compare a subset with independent human ratings. Record disagreement and judge versions.

## Interview questions

### Why use paired prompts?

Shared examples remove some variability due to differences in task difficulty. Pairing also exposes which specific prompts improved or regressed when the total stayed constant.

### How can a cheap model cost more per success?

Invalid outputs, retries and escalations all consume resources. Divide total serving and fallback cost by completed successful tasks and disclose how failures are counted.

### What if no candidate passes the gates?

Return an explicit no-selection result. Investigate routing, caching or a changed design and rerun a frozen evaluation. Do not relax a hard requirement after seeing the leaderboard without an explicit decision.

## Revision

Fix tasks and weights, verify eligibility, compare paired quality and report uncertainty. Keep evaluation artifacts versioned and preserve the cases that drove the decision.
