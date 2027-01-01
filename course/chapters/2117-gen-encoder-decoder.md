{"id": "gen-encoder-decoder", "p": "ai", "g": "Generative AI", "title": "Encoders and decoders", "level": "Intermediate", "tags": ["Separate the source sentence from the generated target", "NLP"], "prerequisites": "Transformer blocks, causal attention and token embeddings", "related": ["gen-transformer", "gen-attention", "attention"], "sources": {"PyTorch · Transformer": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.Transformer.html", "Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762"}, "date": "2027-01-01", "module": "NLP"}

## Separate the source sentence from the generated target

Translate red car into voiture rouge. The target begins with the translation of the second source word. A system that consumes exactly one source token for each generated token imposes an unnecessary alignment. An encoder-decoder Transformer first builds a representation of the source. The decoder can then inspect every valid source position at each step while preserving the order of its own output.

## Three attention operations

Encoder self-attention lets source positions exchange information. Its output is often called memory. Decoder self-attention reads only target positions up to the current one. Cross-attention takes queries from decoder states and keys and values from memory. For source length S and target length T, their score matrices have shapes S by S, T by T and T by S respectively per head.

```math
p(y\mid x)=\prod_{t=1}^{T}p(y_t\mid y_1,\ldots,y_{t-1},\operatorname{Encoder}(x))
```

For teacher forcing, prepend a start marker to the target and shift the labels left relative to decoder inputs. Every step can run in one masked training pass. At inference, produce a token, append it and repeat until an end marker or a length limit. The source encoding can be reused.

Padding is independent of causality. Exclude padded source keys in both encoder self-attention and decoder cross-attention. Exclude padded target labels from the loss. Masking a key does not automatically remove its row as a query.

```dot
"red car" -> "Source encoder"
"Start, voiture, rouge" -> "Masked self-attention"
"Source encoder" -> "Cross-attention" [label="K, V"]
"Masked self-attention" -> "Cross-attention" [label="Q"]
"Cross-attention" -> "voiture, rouge, end"
```

## Worked example

Use source IDs one and two followed by a padded position. Give the decoder a start marker and two actual target IDs. A future target edit should have no effect on earlier states. Replacing a masked source element should have no effect anywhere. Replacing an unmasked source token should generally change the result. These tests measure dependency structure without needing a trained translator.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-encoder-decoder.py` and run `python gen-encoder-decoder.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

torch.manual_seed(12)
embed = nn.Embedding(10, 8)
pos = nn.Embedding(3, 8)
net = nn.Transformer(d_model=8, nhead=2, num_encoder_layers=1,
    num_decoder_layers=1, dim_feedforward=16, dropout=0., batch_first=True)
net.eval()
blocked = torch.ones(3, 3, dtype=torch.bool).triu(1)
pad = torch.tensor([[False, False, True]])

def features(ids):
    return embed(torch.tensor([ids])) + pos(torch.arange(len(ids)))

def decode(src, tgt):
    return net(features(src), features(tgt), tgt_mask=blocked,
               src_key_padding_mask=pad, memory_key_padding_mask=pad)

original = decode([1, 2, 0], [3, 4, 5])
future = decode([1, 2, 0], [3, 4, 6])
padded = decode([1, 2, 9], [3, 4, 5])
changed = decode([7, 2, 0], [3, 4, 5])
checks = [torch.allclose(original[:, :2], future[:, :2]),
          torch.allclose(original, padded),
          not torch.allclose(original, changed)]
print(tuple(original.shape), checks)
assert all(checks)
```

```text
(1, 3, 8) [True, True, True]
```

## Reading the result

The output has three rows of width eight. A vocabulary projection would turn each row into token logits. The upper triangle excludes later target positions because in `nn.Transformer` a true Boolean mask entry blocks that pair. Other attention APIs use different conventions. A test that actually changes the future is more informative than printing a triangular tensor.

Computation for the three score maps grows with S squared plus T squared plus ST per head at fixed head width. A long source still makes each new target query more expensive through cross-attention. Reusing projected source keys and values saves projection work.

## Decide whether two stacks are justified

This arrangement suits tasks with a clear boundary between complete input and generated output. A streaming translation model that cannot see the entire source needs an additional source visibility policy. For classification alone, the encoder may be sufficient.

## Interview questions

### Why shift the target if a causal mask exists?

The diagonal normally allows a query to see its own input. If that input is also its label, a copying shortcut can minimize the training loss without learning prediction.

### Can source and target lengths differ?

Cross-attention normalizes each target query over the source keys. One query can use several source positions and many queries can use the same position.

### Which state can be shared across candidate translations?

The source memory is identical for a fixed input. Decoder histories diverge once candidates emit different tokens, so their target-side state must follow the corresponding hypotheses.

## Revision

Trace which sequence supplies queries, keys and values. Separate source padding, target causality and shifted prediction labels.
