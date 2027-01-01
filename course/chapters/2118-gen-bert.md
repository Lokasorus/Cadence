{"id": "gen-bert", "p": "ai", "g": "Generative AI", "title": "BERT", "level": "Intermediate", "tags": ["Learn bidirectional context by recovering hidden tokens", "NLP"], "prerequisites": "Transformer encoders, tokenization and cross-entropy", "related": ["gen-encoder-decoder", "gen-contextual", "gen-crossentropy"], "sources": {"Devlin et al. · BERT": "https://arxiv.org/abs/1810.04805", "PyTorch · Transformer": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.Transformer.html"}, "date": "2027-01-01", "module": "NLP"}

## Learn bidirectional context by recovering hidden tokens

In the sentence a crane lifted steel, the words to the right of crane help distinguish a machine from a bird. A bidirectional encoder can incorporate both sides into the representation at the ambiguous position. If training simply asked it to reproduce each visible input, the model could copy. BERT constructs a harder task by selecting positions for prediction and corrupting their inputs.

## Selection and replacement are different events

In the original masked language modeling recipe about 15 percent of eligible token positions are selected. Of those selected, 80 percent receive a mask symbol, 10 percent a random token and 10 percent remain unchanged. All selected positions contribute to the prediction objective. For 1,000 eligible tokens this gives expected counts of 120, 15 and 15. Actual batches vary. Special and padding tokens need their own eligibility policy.

The original architecture sums token, learned position and segment embeddings before the encoder. A vocabulary head predicts the original ID at selected positions. The original work also included a next-sentence prediction task on sentence pairs. Many later encoder training recipes make different choices. The example focuses on masked token recovery only.

```math
L=-\frac{1}{|M|}\sum_{i\in M}\log p_\theta(x_i\mid\widetilde{x})
```

M is the selected set, and the tilde denotes the corrupted sequence. The denominator counts supervised positions. Multiplying the loss by zero after an undefined empty mean would still leave an invalid result. Handle empty selections before reduction.

```dot
"Original IDs" -> "Select positions"
"Select positions" -> "Corrupt inputs"
"Select positions" -> "Keep original labels"
"Corrupt inputs" -> "Bidirectional encoder"
"Bidirectional encoder" -> "Selected loss"
"Keep original labels" -> "Selected loss"
```

## Worked example

Use two sentences whose missing word depends on the final cue. The crane lifts, the bird sings. Reserve IDs for padding, a sequence marker and a mask. Deliberately select the same position in both rows to isolate the mechanism. Inspect which vocabulary logits receive gradients and verify that a cue on the right affects the representation at the mask.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-bert.py` and run `python gen-bert.py` with Python 3.11 or newer.

```python
import torch
from torch import nn
import torch.nn.functional as F

torch.manual_seed(8)
clean = torch.tensor([[1, 3, 4, 5, 0], [1, 3, 6, 7, 0]])
selected = torch.zeros_like(clean, dtype=torch.bool)
selected[:, 2] = True
labels = clean.masked_fill(~selected, -100)
corrupt = clean.masked_fill(selected, 2)
words = nn.Embedding(8, 8, padding_idx=0)
positions = nn.Embedding(5, 8)
encoder = nn.TransformerEncoderLayer(8, 2, 16, dropout=0., batch_first=True)
head = nn.Linear(8, 8)
features = words(corrupt) + positions(torch.arange(5))
states = encoder(features, src_key_padding_mask=corrupt.eq(0))
logits = head(states)
logits.retain_grad()
assert selected.any()
loss = F.cross_entropy(logits.flatten(0, 1), labels.flatten())
direct = F.cross_entropy(logits[selected], clean[selected])
assert torch.allclose(loss, direct)
loss.backward()
active = logits.grad.abs().sum(-1).ne(0)
print(labels.tolist())
print("right context matters", not torch.allclose(states[0, 2], states[1, 2]))
print("supervised positions", active.sum().item())
assert torch.equal(active, selected)
assert not torch.allclose(states[0, 2], states[1, 2])
```

```text
[[-100, -100, 4, -100, -100], [-100, -100, 6, -100, -100]]
right context matters True
supervised positions 2
```

## Reading the result

The two rows match up to and including the mask. The differing state therefore demonstrates use of right-side context. The two gradient-bearing logit rows correspond exactly to the two labels. An unselected input can still receive gradients through attention because it influences a selected position. The tiny randomly initialized layer demonstrates objective wiring and has no learned English competence.

## Reuse the encoder

For document classification, attach a task head to a pooled representation and train against class labels. For entity tagging, predict per aligned token and decide how to handle words split into pieces. For similarity search, test a pooling strategy on retrieval pairs. Pretraining for masked recovery alone does not guarantee well-separated sentence embeddings.

## Interview questions

### Why sometimes leave a selected token unchanged?

A special mask is uncommon in downstream text. Mixing replacement types reduces reliance on seeing that marker. The unchanged examples still contribute to the loss.

### Can a masked encoder score a completion like a causal decoder?

It estimates conditionals given a corrupted sequence that can include future context. Repeatedly masking positions can produce a pseudo-likelihood, which differs from a left-to-right sequence probability.

### Why ignore padding twice?

The attention mask stops valid tokens from reading padding as evidence. The label mask determines which rows contribute direct prediction loss. The two operations affect different computations.

## Revision

Keep the original labels, corrupt selected inputs, expose both directions and reduce the loss over supervised positions only.
