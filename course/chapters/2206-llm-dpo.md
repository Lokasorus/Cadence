{"id": "llm-dpo", "p": "ai", "g": "Generative AI", "title": "DPO", "level": "Advanced", "tags": ["Optimize preference pairs through policy log ratios", "LLMs"], "prerequisites": "Pairwise preference learning, log probabilities and gradients", "related": ["llm-rlhf", "llm-sft", "gen-crossentropy"], "sources": {"Rafailov et al. · Direct preference optimization": "https://arxiv.org/abs/2305.18290", "Ouyang et al. · Instruction following with human feedback": "https://arxiv.org/abs/2203.02155"}, "date": "2027-01-01", "module": "LLMs"}

## Optimize preference pairs through policy log ratios

Suppose reviewers prefer a precise two-sentence response over a vague one. Supervised training on the winner increases its likelihood, but throws away the information that this particular alternative lost. Direct preference optimization (DPO) uses both responses and compares how much the trainable policy has changed their relative odds since a fixed reference.

## Derive the comparison

For a KL-regularized reward optimum the policy is proportional to the reference times an exponential of reward divided by beta. Taking logs expresses reward as beta times the log policy-to-reference ratio plus a constant depending only on the prompt. When comparing two answers to the same prompt, that constant cancels. Substitute the resulting reward difference into a logistic preference model.

```math
m=\beta\left[\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\rm ref}(y_w\mid x)}-\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\rm ref}(y_l\mid x)}\right],\qquad
L=\log(1+e^{-m})
```

When the policy equals the reference, the margin is zero and each pair has loss log two. This remains true if the reference initially likes the rejected answer more. The derivative with respect to the margin is sigmoid(m) minus one. A large negative margin therefore produces a strong correction, while a large positive margin receives a smaller one.

For a causal model, the log probability of a response is a sum of conditional token log probabilities. Align the same prompt and template on both sides. Mask the prompt and padding and decide consistently whether the end marker is part of a completion.

```dot
"Winner and loser" -> "Policy log scores"
"Winner and loser" -> "Frozen reference scores"
"Policy log scores" -> "Change in log odds"
"Frozen reference scores" -> "Change in log odds"
"Change in log odds" -> "Pairwise logistic loss"
```

## Worked example

Use a tiny conditional bigram policy. Row zero predicts the first response token. Both paths share that first transition and diverge at row one. Score paths 0,1,2,4 and 0,1,3,4 including end ID four. Start at the frozen reference and optimize the pair with a numerically stable log-sigmoid.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `llm-dpo.py` and run `python llm-dpo.py` with Python 3.11 or newer.

```python
import math
import torch
import torch.nn.functional as F

torch.set_num_threads(1)
ref = torch.zeros(5, 5, dtype=torch.float64)
ref[1, 3] = 1.
theta = torch.nn.Parameter(ref.clone())
opt = torch.optim.SGD([theta], lr=.25)
chosen, rejected = [0, 1, 2, 4], [0, 1, 3, 4]

def score(matrix, path):
    logp = matrix.log_softmax(dim=-1)
    return logp[path[:-1], path[1:]].sum()

def gap(matrix):
    return score(matrix, chosen) - score(matrix, rejected)

baseline = gap(ref)
for i in range(30):
    margin = .5 * (gap(theta) - baseline)
    loss = -F.logsigmoid(margin)
    if i in (0, 29):
        print(i, round(margin.item(), 3), round(loss.item(), 3))
    if i == 0:
        assert math.isclose(loss.item(), math.log(2))
    opt.zero_grad()
    loss.backward()
    assert torch.equal(theta.grad[0], torch.zeros_like(theta.grad[0]))
    opt.step()
assert gap(theta).item() > baseline.item()
assert not ref.requires_grad and ref[1, 3] == 1
```

```text
0 0.0 0.693
29 1.767 0.158
```

## Reading the result

The shared first transition contributes exactly the same term to both paths. Its gradient cancels. The divergent transitions and the end probabilities after different histories still contribute. An implementation that compared only the first differing token would omit the latter. The final margin is positive even though the formula never requires an explicit reward-model training loop.

## Practical checks

Precompute reference scores only when the reference checkpoint, tokenization, truncation policy and serialized pairs are fixed. Drop pairs whose identifying difference is truncated away. A global pair accuracy can hide regressions for long answers or rare topics. Inspect length distributions, absolute chosen and rejected log probabilities and held-out task quality. The loss can improve if both answers lose probability but the rejected one loses more.

## Interview questions

### Is DPO just supervised training on preferred answers?

Its gradient depends on a rejected response and a reference-relative margin. Two pairs with the same chosen answer can produce different updates when the alternative changes.

### Why compare responses under the same prompt?

The derivation cancels a prompt-specific normalization term. Unrelated prompts can have different normalization constants and different difficulty, making that subtraction invalid.

### Does a larger beta simply give stronger updates?

Beta multiplies the raw margin and the gradient scale, while the sigmoid changes how quickly gradients saturate. The net effect depends on the current pair and optimizer. Compare drift and validation results.

## Revision

Compute response log-probability sums, subtract the frozen reference gap and apply a stable pairwise loss. Check equal-policy initialization and shared-prefix cancellation.
