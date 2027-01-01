{"id": "llm-architecture", "p": "ai", "g": "Generative AI", "title": "Architecture", "level": "Advanced", "tags": ["Account for every parameter in a small language model", "LLMs"], "prerequisites": "Decoder-only blocks, positional encoding and matrix shapes", "related": ["gen-decoder-only", "gen-position", "gen-transformer"], "sources": {"Touvron et al. · LLaMA": "https://arxiv.org/abs/2302.13971", "Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762", "Hugging Face · GPT-2": "https://huggingface.co/docs/transformers/en/model_doc/gpt2"}, "date": "2027-01-01", "module": "LLMs"}

## Account for every parameter in a small language model

A model diagram often compresses most of the computation into one rectangle marked repeated L times. To estimate whether the model will fit in memory, unpack that rectangle. Trace an integer ID into a token vector, through attention and a gated feed-forward network, and back to a vocabulary of scores. Distinguish parameters shared by all requests from the activations created for a particular input.

## Follow a concrete architecture

Use model width D, vocabulary size V, feed-forward width F and L identical blocks with independent weights. Give every attention head the same number of query, key and value channels. Use rotary positions without learned position parameters. Each block has two root mean square normalization layers with a trainable scale per coordinate. RMS normalization divides by the square root of the mean squared feature value plus epsilon and multiplies by the scale. It does not subtract the mean.

The bias-free attention projections Q, K, V and output each have D squared parameters. A gated MLP computes two separate D-to-F projections. Apply SiLU to one and multiply it elementwise by the other. A third projection maps F back to D. This style of feed-forward layer is often called SwiGLU. With a final RMS normalization and a shared input and output table the count is

```math
P=VD+L(4D^2+3DF+2D)+D
```

This is one possible architecture. An independent output projection adds VD. Sharing keys and values across query heads changes the attention count. A learned position table, biases or expert routing would each change the calculation again.

```dot
"Vocabulary rows" -> "Token vectors"
"Token vectors" -> "L residual blocks"
"L residual blocks" -> "Final RMS norm"
"Final RMS norm" -> "Vocabulary logits"
"Vocabulary rows" -> "Vocabulary logits" [label="shared weights"]
```

## Worked example

Use 128 vocabulary entries, width 32, four heads and two blocks. Each head has width eight. Each block has 4,096 attention weights, 6,144 gated MLP weights at F equal to 64 and 64 normalization scales. Add the input table and final scale. Instantiate the actual parameter tensors and compare the formula against the framework's count.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `llm-architecture.py` and run `python llm-architecture.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

V, D, F, L, H = 128, 32, 64, 2, 4
assert D % H == 0 and (D // H) % 2 == 0

def block():
    return nn.ModuleDict({
        "norm1": nn.RMSNorm(D), "norm2": nn.RMSNorm(D),
        "qkv": nn.Linear(D, 3 * D, bias=False),
        "out": nn.Linear(D, D, bias=False),
        "gate": nn.Linear(D, F, bias=False),
        "up": nn.Linear(D, F, bias=False),
        "down": nn.Linear(F, D, bias=False)})

lookup = nn.Embedding(V, D)
readout = nn.Linear(D, V, bias=False)
parts = nn.ModuleList([lookup, *[block() for _ in range(L)],
                       nn.RMSNorm(D), readout])
def count():
    return sum(p.numel() for p in parts.parameters())

expected = V*D + L*(4*D*D + 3*D*F + 2*D) + D
untied = count()
readout.weight = lookup.weight
print("untied", untied, "tied", count())
print("two-byte weights", 2 * count(), "bytes")
assert count() == expected and untied - count() == V*D
assert readout.weight is lookup.weight
print(tuple(readout(lookup(torch.tensor([[2, 8, 1]]))).shape))
```

```text
untied 28832 tied 24736
two-byte weights 49472 bytes
(1, 3, 128)
```

## Reading the result

The inventory sums distinct parameter objects. Assigning the exact table to the readout removes one independent matrix. Copying its initial numbers into a different parameter would leave two trainable tables that could subsequently diverge. The last line checks only the input-output shape contract. The program is a parameter auditor and does not attempt a forward pass through the stack.

## Capacity versus working memory

The printed byte count is a storage estimate at two bytes per element. The program constructs default floating-point tensors. Training can also require gradients, optimizer states, higher-precision copies and retained activations. Inference may need a growing key-value cache per sequence. Multiply by concurrent requests only for request-specific storage. A server can share model weights across many requests in one process.

At fixed width and depth, doubling the context length leaves this parameter count unchanged. Dense prefill attention still compares many more pairs. Test both peak memory and latency at realistic sequence lengths.

## Interview questions

### Does doubling the number of heads double these weights?

With D fixed and equal-width full attention, the heads divide the same D channels. The projection sizes stay fixed. The number of per-head score matrices changes.

### Why can a smaller gated hidden width have the same budget as an ordinary MLP?

A two-projection MLP uses 2DF weights. A three-projection gated layer matches it at approximately two thirds of the original inner width, subject to rounding.

### How would you detect a failed weight tie?

Compare object identity or shared storage and count unique parameters after loading and resizing the vocabulary. A numerical equality check alone misses independent copies.

## Revision

Name dimensions and sharing assumptions before estimating model size. Count tables, projections and normalization, then budget per-request state separately.
