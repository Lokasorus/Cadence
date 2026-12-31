{"id": "gen-crossentropy", "p": "ai", "g": "Generative AI", "title": "Cross entropy", "level": "Intermediate", "tags": ["Measure the probability assigned to the observed token", "Mathematics"], "prerequisites": "Logarithms, softmax, probability and gradients", "related": ["gen-softmax", "gen-loss", "gen-gradients"], "sources": {"PyTorch · Cross entropy": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html", "Dive into Deep Learning · Softmax regression": "https://d2l.ai/chapter_linear-classification/softmax-regression.html", "PyTorch · Mean squared error": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.MSELoss.html"}, "date": "2027-01-01", "module": "Mathematics"}

## Measure the probability assigned to the observed token

Two models both predict the next word correctly. One assigns the correct word probability 0.51 and the other assigns it 0.98. Accuracy records a success for both. A training signal should distinguish their probability assignments and should strongly penalize a model that confidently rules out the word that actually occurs.

Cross entropy compares a target distribution q with a predicted distribution p. The logarithm turns products of sequence probabilities into sums, making individual token contributions additive. Natural logarithms give loss in nats. With a one-hot target, every term except the observed class vanishes. The loss is the negative log probability assigned to that class.

```math
H(q,p)=-\sum_i q_i\log p_i,\qquad
L(z,y)=\log\left(\sum_j e^{z_j}\right)-z_y
```

The second expression follows by substituting softmax and splitting the logarithm of a ratio. Use a stable log-sum-exp calculation by subtracting the row maximum before exponentiation, taking the log of the shifted sum and adding the maximum back. This avoids forming a tiny rounded probability and then taking its logarithm.

## Derive the error signal at the logits

The derivative of log-sum-exp with respect to one score is its exponential divided by the sum of exponentials. That is exactly its softmax probability. The derivative of the selected target score is one for its own class and zero otherwise. For one token the gradient is therefore the predicted distribution minus the target indicator.

```math
\frac{\partial L}{\partial z_i}=p_i-\mathbf{1}[i=y]
```

The target coordinate has a negative gradient unless it already has probability one. A descent step acting directly on logits raises that score and lowers the competing scores. The components sum to zero, matching the fact that shifting all logits equally cannot change the loss.

```dot
"Logits per token" -> "Stable log-sum-exp"
"Target token ID" -> "Select target score"
"Stable log-sum-exp" -> "Subtract selected score"
"Select target score" -> "Subtract selected score"
"Subtract selected score" -> "Mean over valid tokens"
```

## Worked example

For logits (2,1,0) and target zero, softmax gives about (0.6652,0.2447,0.0900). The loss is about 0.4076. Changing the observed class to two raises the loss to 2.4076. The exact difference equals the logit gap of two. For the first target the gradient is approximately (-0.3348,0.2447,0.0900).

With next-token prediction, every position predicts the following token. A sequence of four tokens yields three shifted input-target pairs before padding. The example uses two sequences of three score vectors each, three vocabulary choices and one ignored position. It compares PyTorch's cross entropy to an explicit stable calculation and verifies the complete gradient, including the averaging factor.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-crossentropy.py` and run `python gen-crossentropy.py` with Python 3.11 or newer.

```python
import torch
import torch.nn.functional as F

scores = torch.tensor([[[2.,1.,0.], [1.,2.,0.], [0.,0.,0.]],
                       [[2.,1.,0.], [0.,1.,2.], [1.,2.,0.]]],
                      dtype=torch.float64, requires_grad=True)
labels = torch.tensor([[0, 1, -100], [2, 2, 1]])
B, T, V = scores.shape
flat, target = scores.reshape(B*T, V), labels.reshape(B*T)
valid = target != -100
assert valid.any()
loss = F.cross_entropy(flat, target, ignore_index=-100)
selected = flat[valid]
ids = target[valid]
correct = selected.gather(1, ids[:, None]).squeeze(1)
terms = torch.logsumexp(selected, dim=1) - correct
torch.testing.assert_close(loss, terms.mean())
loss.backward()

with torch.no_grad():
    expected = torch.zeros_like(flat)
    expected[valid] = (selected.softmax(-1) - F.one_hot(ids, V)) / valid.sum()
    torch.testing.assert_close(scores.grad.reshape(-1, V), expected)
    torch.testing.assert_close(scores.grad[0, 2], torch.zeros_like(scores.grad[0, 2]))
    print("token losses", [round(x, 4) for x in terms.tolist()])
    print("mean", round(loss.item(), 4))
    print("perplexity", round(loss.exp().item(), 4))
```

```text
token losses [0.4076, 0.4076, 2.4076, 0.4076, 0.4076]
mean 0.8076
perplexity 2.2425
```

## Reading the result

Four valid tokens contribute about 0.4076 and one contributes 2.4076. The total divided by five is about 0.8076. Perplexity is the exponential of the mean negative log likelihood, here about 2.24. It summarizes the geometric average assigned probability through its reciprocal. Compare perplexity only under compatible tokenization, masking and evaluation data.

PyTorch's class-index loss accepts raw logits with the class axis in the expected position. Flattening B and T makes the class axis explicit. Passing softmax probabilities as logits applies another normalization and changes both objective and gradients. Computing all vocabulary contributions costs O(BTV). Use held-out sequences and exclude padding from both totals and denominators. Lower loss alone cannot establish factual correctness or privacy.

## Interview questions

### Why can a model have correct top-one predictions and still have poor loss?

A model barely favoring correct tokens can incur substantial loss. A few very confident mistakes also contribute large negative log probabilities.

### Why is an ignored position different from a uniform target?

Ignoring removes that position's loss and gradient. A uniform target actively encourages a flat predicted distribution and changes parameter updates.

### How do you combine batches of different valid lengths for perplexity?

Sum negative log likelihoods and valid token counts across batches, divide once and exponentiate. Averaging batch perplexities weights examples incorrectly and applies the nonlinear operation too early.

## Revision

Feed logits and aligned labels into a stable loss. Verify class axes, padding and the mean reduction. The one-token gradient is prediction minus target.
