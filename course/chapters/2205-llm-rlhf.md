{"id": "llm-rlhf", "p": "ai", "g": "Generative AI", "title": "RLHF", "level": "Advanced", "tags": ["Turn pairwise judgments into a reward-guided policy", "LLMs"], "prerequisites": "Supervised tuning, policy rewards and probability distributions", "related": ["llm-sft", "gen-rl", "gen-softmax"], "sources": {"Ouyang et al. · Instruction following with human feedback": "https://arxiv.org/abs/2203.02155", "Schulman et al. · Proximal policy optimization algorithms": "https://arxiv.org/abs/1707.06347"}, "date": "2027-01-01", "module": "LLMs"}

## Turn pairwise judgments into a reward-guided policy

Two support answers can be grammatically fluent and still differ in usefulness. Suppose one states the relevant rule, another gives a vague reassurance and a third invents a deadline. A reviewer can often rank these answers more reliably than assign each an absolute score. Reinforcement learning from human feedback (RLHF) can turn such comparisons into a training signal for a response policy.

## Separate the stages

A common pipeline starts with a supervised policy trained on demonstrations. Sample several answers to the same prompt and gather preference judgments under a written rubric. Train a reward model to assign a larger scalar to preferred responses. For a chosen answer w and rejected answer l, a Bradley-Terry model predicts preference probability as the sigmoid of their reward difference. The loss is negative log probability of the observed choice.

Freeze the reward model for a policy optimization phase. Increasing expected predicted reward alone can encourage behavior outside the region the reviewers covered. A common objective subtracts a penalty proportional to the Kullback-Leibler divergence from a reference distribution, often the initial supervised policy. KL here averages a log probability ratio under the updated policy.

```math
J(\pi)=\sum_y\pi(y\mid x)r(x,y)-\beta\sum_y\pi(y\mid x)\log\frac{\pi(y\mid x)}{\pi_{\rm ref}(y\mid x)}
```

For finitely many responses with positive reference mass and positive beta, the optimum is proportional to reference probability times exp(reward divided by beta). This follows by differentiating with a multiplier enforcing that probabilities sum to one. A language model has far too many full responses to enumerate. Practical algorithms such as PPO estimate updates from rollouts. Its clipped update relative to a sampling policy plays a different role from the penalty against a fixed reference.

```dot
"Demonstrations" -> "Reference policy"
"Reviewer pairs" -> "Reward model"
"Reference policy" -> "Policy update" [label="KL cost"]
"Reward model" -> "Policy update" [label="score"]
"Policy update" -> "Independent evaluation"
```

## Worked example

Use three possible answers for one prompt. Let the initial probabilities be 0.2, 0.5 and 0.3. Record repeated synthetic comparisons, including one disagreement. Fit three rewards using pairwise logistic loss and a small quadratic penalty. Then solve the regularized policy step exactly and compare two penalty strengths.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `llm-rlhf.py` and run `python llm-rlhf.py` with Python 3.11 or newer.

```python
import numpy as np

ref = np.array([.2, .5, .3])
pairs = [(0, 1)] * 4 + [(1, 0), (0, 2), (1, 2), (1, 2)]
r = np.zeros(3)
for _ in range(400):
    grad = .1 * r
    for win, lose in pairs:
        amount = 1 / (1 + np.exp(r[win] - r[lose]))
        grad[win] -= amount
        grad[lose] += amount
    r -= .08 * grad

def policy(beta):
    scores = np.log(ref) + r / beta
    weights = np.exp(scores - scores.max())
    p = weights / weights.sum()
    kl = p @ np.log(p / ref)
    assert p @ r - beta * kl >= ref @ r - 1e-10
    return p, kl

print("rewards", r.round(3).tolist())
for beta in [.5, 3.]:
    p, kl = policy(beta)
    print(beta, p.round(3).tolist(), round(float(kl), 3))
assert r[0] > r[1] > r[2]
assert policy(.5)[1] > policy(3.)[1]
```

```text
rewards [1.606, 0.379, -1.986]
0.5 [0.822, 0.177, 0.001] 0.973
3.0 [0.321, 0.533, 0.145] 0.081
```

## Reading the result

The first response wins most comparisons and gains probability. A larger penalty keeps the new policy closer to the reference. Pairwise labels only identify differences. Adding the same constant to every reward leaves pairwise probabilities and the normalized policy unchanged. The quadratic penalty also prevents rewards from diverging when a pair always has the same winner.

## Audit the feedback loop

Split by prompt or user group before evaluating reward prediction. Measure reviewer agreement and test whether swapping display order changes choices. Compare human preference on fresh model outputs against predicted reward. A rising model score alongside falling task correctness can indicate a shortcut such as rewarding length or confident tone. These synthetic comparisons establish only the mechanics.

## Interview questions

### Why keep a separate reference policy?

It defines a stable behavior against which drift is measured. Updating it after every small step would permit many locally small moves to accumulate into a large departure from the initial policy.

### Can KL regularization guarantee factual answers?

It controls distributional change. A reference can already be wrong, and a reward model can favor unsupported answers. Evaluate factual claims against independent evidence.

### What if beta approaches zero?

With a unique highest reward and positive reference probability, the optimum concentrates there. Diversity falls and reward-model mistakes can dominate behavior.

## Revision

Trace who supplies preferences, which model learns rewards and which distribution is optimized. Inspect reward quality and policy drift separately.
