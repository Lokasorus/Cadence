{"id": "gen-moe", "p": "ai", "g": "Generative AI", "title": "Mixture of experts", "level": "Advanced", "tags": ["Route each token to a small subset of feed-forward networks", "NLP"], "prerequisites": "Transformer feed-forward layers, softmax and matrix operations", "related": ["gen-transformer", "gen-softmax", "gen-mha"], "sources": {"Shazeer et al. · Sparsely-Gated Mixture-of-Experts": "https://arxiv.org/abs/1701.06538", "Fedus, Zoph and Shazeer · Switch Transformers": "https://arxiv.org/abs/2101.03961"}, "date": "2027-01-01", "module": "NLP"}

## Route each token to a small subset of feed-forward networks

A dense Transformer applies the same feed-forward weights to every position in a layer. A sparse mixture of experts (MoE) provides several networks at that point and uses a router to choose which networks process each token. The model can hold many more parameters than it evaluates per token. It still needs a way to store those parameters and move data between the devices hosting them.

For a hidden vector x, a router computes one logit per expert. A softmax assigns probabilities. Select a small set S, dispatch copies of x to those experts and combine their outputs. Some designs renormalize selected weights. A Switch-style top-one layer can keep the winning probability as a multiplier. That choice matters for the gradient reaching the router.

```math
p=\operatorname{softmax}(W_r x),\qquad
y=x+\sum_{e\in S(x)} p_e E_e(x)
```

## Capacity and imbalance

Suppose a batch has T tokens, E experts and one assignment per token. A simple uniform capacity is the ceiling of a capacity factor times T divided by E per expert. Balanced assignments make good use of this space. If the router sends most tokens to one expert, other slots can sit empty while the popular expert overflows. An auxiliary balancing loss can penalize concentrated usage. Inspect actual counts as well as mean router probabilities.

Overflow behavior is an architecture decision. Some systems skip the expert contribution for that token while preserving the residual. Others route again or allow dynamic batch sizes. The following deterministic policy accepts the earliest arrivals and exposes the resulting order dependence.

```dot
"Four tokens" -> "Top-one router"
"Top-one router" -> "Expert A" [label="2 admitted"]
"Top-one router" -> "Expert B" [label="1 admitted"]
"Top-one router" -> "Residual only" [label="1 overflow"]
"Expert A" -> "Restore order"
"Expert B" -> "Restore order"
"Residual only" -> "Restore order"
```

## Worked example

Give each token two features and use them directly as router logits. The first three tokens favor expert A. The fourth favors expert B. With capacity two, token index two cannot enter A even though B has room. Compare with capacity three. The output starts as a copy of the input, which implements the residual path.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-moe.py` and run `python gen-moe.py` with Python 3.11 or newer.

```python
import numpy as np

x = np.array([[3., 0.], [2., 1.], [4., 1.], [0., 2.]])
experts = np.array([[[2., 0.], [0., 1.]], [[0., 1.], [1., 0.]]])

def route(rows, capacity):
    exp = np.exp(rows - rows.max(axis=1, keepdims=True))
    prob = exp / exp.sum(axis=1, keepdims=True)
    chosen = prob.argmax(axis=1)
    output = rows.copy()
    overflow = []
    for expert, matrix in enumerate(experts):
        ids = np.flatnonzero(chosen == expert)
        keep = ids[:capacity]
        overflow.extend(ids[capacity:].tolist())
        result = np.maximum(0, rows[keep] @ matrix)
        output[keep] += prob[keep, expert, None] * result
    return output, chosen, overflow

tight, choice, dropped = route(x, 2)
wide, _, other = route(x, 3)
print(choice.tolist(), dropped)
print(tight.round(3).tolist())
assert dropped == [2] and not other
assert np.array_equal(tight[2], x[2])
assert not np.allclose(tight[2], wide[2])
assert np.allclose(tight[[0, 1, 3]], wide[[0, 1, 3]])
```

```text
[0, 0, 0, 1] [2]
[[8.715, 0.0], [4.924, 1.731], [4.0, 1.0], [1.762, 2.0]]
```

## Reading the result

Each expert runs a small linear map followed by a rectifier. Grouping by expert changes execution order. Writing back with the original indices restores token order. The winning probability scales the update. The residual-only row is unchanged until capacity increases. A token that arrived earlier would win that slot under this policy.

## Measure end-to-end performance

The router scores all experts even though the expensive networks operate sparsely. On multiple devices, dispatch and return can require an all-to-all exchange. Small expert batches reduce accelerator utilization. Measure tokens per second, tail latency, overflow fraction and load per expert alongside quality. A higher total parameter count does not predict serving cost by itself.

Hard top-one selection has no ordinary gradient through the discrete index. Retaining the winning probability lets gradients flow through that scalar for admitted tokens. Renormalizing a single selected probability to one removes that particular path. Router training may then require another signal.

## Interview questions

### Does one expert learn one human topic?

The routing objective concerns the loss and any balancing terms. Experts might specialize by syntax, frequency or other features. Inspect held-out routing patterns before attaching topic names.

### Why can batching affect outputs?

With bounded capacity, other rows compete for the same expert. Changing order or batch composition can change overflow decisions. Test the policy with skewed batches and under realistic serving load.

### How does top-two change the budget?

Each token can create two assignments, increasing computation and dispatch volume. Capacity calculations must account for the extra assignments, and the combination rule must specify how weights are scaled.

## Revision

Trace router probabilities, selected experts, admission, weighted updates and residuals. Track active compute separately from total parameters and communication.
