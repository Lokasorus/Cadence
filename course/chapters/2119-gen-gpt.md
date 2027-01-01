{"id": "gen-gpt", "p": "ai", "g": "Generative AI", "title": "GPT", "level": "Intermediate", "tags": ["Train a causal language model to predict the next token", "NLP"], "prerequisites": "Masked attention, language modeling and cross-entropy", "related": ["gen-bert", "gen-transformer", "attention"], "sources": {"Brown et al. · Language Models are Few-Shot Learners": "https://arxiv.org/abs/2005.14165", "Hugging Face · GPT-2": "https://huggingface.co/docs/transformers/en/model_doc/gpt2", "PyTorch · Cross entropy": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html"}, "date": "2027-01-01", "module": "NLP"}

## Train a causal language model to predict the next token

Give a model a prefix such as the sky is and ask what can come next. A generative pretrained Transformer (GPT) turns the hidden state at the final visible position into a distribution over its vocabulary. A continuation becomes part of the next prefix. Repeating this operation creates a longer sequence from a single conditional prediction rule.

## From sequence likelihood to training labels

By the probability chain rule the probability of a text is a product of conditional probabilities. Taking negative logarithms converts the product into a sum of losses. Averaging over the valid predicted tokens gives the usual token-level training objective. With natural logarithms, exponentiating the mean gives perplexity.

```math
L=-\frac{1}{N}\sum_{t=1}^{N}\log p_\theta(x_t\mid x_0,\ldots,x_{t-1}),\qquad
\operatorname{PPL}=\exp(L)
```

Use the actual previous tokens during training. A triangular attention mask lets the model compute many predictions simultaneously while preventing access to future labels. At generation time later inputs depend on earlier choices. The training batch can therefore be much more parallel than one generated continuation.

## What pretraining supplies

Predicting text rewards useful regularities in syntax, subject matter and document structure. A model can continue a question with another question if that fits its training distribution. Later instruction tuning can change which continuations are preferred. Few-shot prompting instead supplies examples in the context, leaving model parameters unchanged.

```dot
"Start, sky, is, blue" -> "Causal Transformer"
"Causal Transformer" -> "Four vocabulary rows"
"sky, is, blue, end" -> "Next-token loss"
"Four vocabulary rows" -> "Next-token loss"
```

## Worked example

Train a miniature Transformer on a single five-token sequence including start and end markers. There are four prediction targets. A vocabulary of five would give perplexity five under uniform probabilities. Compare the trained loss with the model's actual initialization, then decode greedily from just the start symbol. This is an intentional memorization check.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-gpt.py` and run `python gen-gpt.py` with Python 3.11 or newer.

```python
import math
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(31)
torch.set_num_threads(1)
token = nn.Embedding(5, 12)
pos = nn.Embedding(4, 12)
block = nn.TransformerEncoderLayer(12, 3, 24, dropout=0., batch_first=True)
head = nn.Linear(12, 5)
model = nn.ModuleList([token, pos, block, head])
opt = torch.optim.Adam(model.parameters(), lr=.025)

def predict(ids):
    length = ids.size(1)
    blocked = torch.ones(length, length, dtype=torch.bool).triu(1)
    x = token(ids) + pos(torch.arange(length))
    return head(block(x, src_mask=blocked))

data = torch.tensor([[0, 1, 2, 3, 4]])
for step in range(80):
    logits = predict(data[:, :-1])
    loss = F.cross_entropy(logits[0], data[0, 1:])
    if step == 0:
        initial = loss.item()
    opt.zero_grad()
    loss.backward()
    opt.step()
sequence = [0]
model.eval()
with torch.no_grad():
    for _ in range(4):
        choice = predict(torch.tensor([sequence]))[0, -1].argmax().item()
        sequence.append(choice)
        if choice == 4:
            break
print("lower loss", loss.item() < initial)
print("perplexity below 1.1", math.exp(loss.item()) < 1.1)
print(sequence)
assert sequence == data[0].tolist() and loss.item() < .09
```

```text
lower loss True
perplexity below 1.1 True
[0, 1, 2, 3, 4]
```

## Reading the result

The loss falls and the model reproduces the training sentence. The generic encoder layer here has self-attention and an MLP. Supplying a causal mask turns it into the required causal block without a cross-attention input. The output head produces raw logits. Cross-entropy performs the normalization internally.

The position table has four entries because the fifth token is a label and never used as an input. The generation loop stops before a longer prefix would exceed the table. Calling a model that shifts labels internally with already shifted labels would accidentally train a two-step prediction. Confirm the convention with a short trace.

A low training perplexity on one sentence offers no evidence about unfamiliar prompts. Evaluate on held-out documents with compatible tokenization and context rules. Check task success separately from likelihood.

## Interview questions

### Why generate one token at a time if all training logits arrive together?

Training provides the true history for every row. During ordinary decoding the next input must first be chosen from the preceding distribution.

### What does a perplexity near one imply?

The geometric mean probability of the observed tokens is near one. On a training sequence that could reflect memorization or label leakage. Inspect the mask and evaluate on unseen data.

### Where does a few-shot example go?

It is formatted into the prefix along with the task. Its tokens use context space and can influence the next distribution, without a gradient update.

## Revision

Trace a five-token sequence into four input-label pairs. Keep attention causal, shift once and distinguish reproducing a training case from generalization.
