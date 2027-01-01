{"id": "llm-sft", "p": "ai", "g": "Generative AI", "title": "SFT", "level": "Advanced", "tags": ["Supervise the answer tokens in a causal training batch", "LLMs"], "prerequisites": "Instruction datasets, cross-entropy and causal masking", "related": ["llm-instruction", "gen-gpt", "gen-crossentropy"], "sources": {"Hugging Face TRL · SFT Trainer": "https://huggingface.co/docs/trl/en/sft_trainer", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating", "PyTorch · Cross entropy": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html"}, "date": "2027-01-01", "module": "LLMs"}

## Supervise the answer tokens in a causal training batch

A training transcript contains a user question and a reference answer. Fitting every token teaches the model to reproduce user questions as well as answers. That can be useful for some objectives. For a response-only objective, keep the prompt visible as context and compute direct prediction loss only on the assistant span, usually including the intended end marker.

## Three masks serve different purposes

Causality determines whether a query can read a later position. Padding masks identify artificial tokens added to make a rectangular batch. A label mask identifies which predictions count toward the loss. A prompt token can be visible to attention while its own prediction is ignored. Gradients from an answer still flow through the prompt representations that influenced it.

Let A be the set of answer token indices in the original transcript. The score row at position i minus one predicts token i. With teacher forcing the response-only objective is

```math
L=-\frac{1}{|A|}\sum_{i\in A}\log p_\theta(x_i\mid x_{<i})
```

When a library shifts labels internally, supply labels aligned to the input. When implementing the loss manually, align logits and labels once. Do not manually shift a second time. A response that was entirely removed by truncation has no supervised targets. Filter it or revise the context policy before reduction.

```dot
"User, question, assistant" -> "Visible prompt"
"Answer, end, pad" -> "Label mask"
"Visible prompt" -> "Causal logits"
"Causal logits" -> "Shift one row"
"Label mask" -> "Shift one row"
"Shift one row" -> "Mean answer loss"
```

## Worked example

Reserve ID zero for padding, one for user, two for assistant and three for end. The two rows differ in response length. The first has a one-token answer plus end. The second has two answer tokens plus end. Build a small causal model using cumulative embeddings, fit it with teacher forcing and check which logit rows have nonzero derivatives.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `llm-sft.py` and run `python llm-sft.py` with Python 3.11 or newer.

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(42)
torch.set_num_threads(1)
ids = torch.tensor([[1, 4, 2, 6, 3, 0], [1, 5, 2, 7, 8, 3]])
answer = (ids == 2).cumsum(dim=1).gt(0) & ids.ne(2) & ids.ne(0)
labels = ids.masked_fill(~answer, -100)
targets = labels[:, 1:]
assert targets.ne(-100).sum().item() == 5
emb = nn.Embedding(9, 16, padding_idx=0)
head = nn.Linear(16, 9)
opt = torch.optim.Adam([*emb.parameters(), *head.parameters()], lr=.04)
for step in range(90):
    logits = head(emb(ids[:, :-1]).cumsum(dim=1))
    logits.retain_grad()
    loss = F.cross_entropy(logits.reshape(-1, 9), targets.reshape(-1))
    opt.zero_grad()
    loss.backward()
    if step == 0:
        initial = loss.item()
        direct = logits.grad.abs().sum(-1).gt(0)
        assert torch.equal(direct, targets.ne(-100))
        assert emb.weight.grad[4].abs().sum().item() > 0
    opt.step()
print(targets.tolist())
valid = targets.ne(-100)
pred = logits.argmax(-1)[valid]
print(pred.tolist(), "loss fell", loss.item() < initial)
assert torch.equal(pred, targets[valid])
```

```text
[[-100, -100, 6, 3, -100], [-100, -100, 7, 8, 3]]
[6, 3, 7, 8, 3] loss fell True
```

## Reading the result

The first two prediction rows are ignored. The row at the assistant marker predicts the first answer token. The following selected rows predict the remaining answer and end marker. Although the question ID four is never a target, its embedding gets a gradient. The cumulative sum makes each prompt feature available to subsequent predictions.

## Prepare real transcripts safely

This single-turn example assumes a reserved assistant marker that cannot appear in ordinary content. A production formatter should track role spans during serialization, including multiple turns and tool responses. A substring search for the word assistant can silently supervise quoted user text. Inspect decoded selected spans and the first and last supervised positions. If padding shares the end ID, derive padding from lengths rather than suppressing every occurrence of that ID.

A global token mean gives the second response three fifths of this batch's weight. A mean of per-response means would give each response one half. Document which objective you intend before comparing losses.

## Interview questions

### Does masking a prompt label freeze its embedding?

No. The loss on later tokens can backpropagate through the prompt. Freezing parameters is an independent optimizer decision.

### Why include the end marker?

It supplies a supervised stopping event at the desired boundary. Excluding every end token removes that signal and can increase unwanted continuation.

### How would you catch an off-by-one error?

Print decoded input prefixes beside the next supervised labels for a one-token answer. The prefix ending at the assistant marker must predict that answer, followed by its end marker.

## Revision

Serialize roles, preserve prompt visibility, select supervised spans, shift exactly once and divide by the number of valid targets.
