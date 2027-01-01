{"id": "gen-decoder-only", "p": "ai", "g": "Generative AI", "title": "Decoder-only", "level": "Advanced", "tags": ["Read a prompt and generate a continuation with one stack", "NLP"], "prerequisites": "Next-token prediction, multi-head attention and positions", "related": ["gen-gpt", "gen-encoder-decoder", "gen-position"], "sources": {"Hugging Face · GPT-2": "https://huggingface.co/docs/transformers/en/model_doc/gpt2", "Touvron et al. · LLaMA": "https://arxiv.org/abs/2302.13971", "Vaswani et al. · Attention Is All You Need": "https://arxiv.org/abs/1706.03762"}, "date": "2027-01-01", "module": "NLP"}

## Read a prompt and generate a continuation with one stack

A decoder-only language model places the prompt and generated text in a single ordered sequence. The first answer token can use earlier prompt states. The prompt cannot read the future answer. Unlike a translation architecture with separate source memory, the same causal self-attention layers carry information across the boundary. Chat roles and separators become part of the serialized input.

## Prefill and decode

During prefill the model computes hidden states for the known prompt. At each layer it can retain projected keys and values for those positions. During decode a new token produces a query plus a new key and value at that layer. Append the new entries and compare that query with all available keys. Only the new state proceeds to the next layer for that step.

This works because adding a suffix cannot change earlier hidden states in an ordinary causal network with fixed position conventions and deterministic evaluation. It would generally fail for an encoder whose earlier positions could read the new suffix.

```math
\operatorname{bytes}_{KV}=2BLTH_{KV}d_hs
```

For a simple dense cache, B is batch size, L layer count, T stored positions, H the number of key-value heads, d the head width and s the bytes per element. The two accounts for keys and values. Memory grows with length even when the model weights are fixed.

```dot
"Prompt rows" -> "Causal prefill"
"Causal prefill" -> "Past K and V"
"Next input" -> "New Q, K and V"
"Past K and V" -> "Append K and V"
"New Q, K and V" -> "Append K and V"
"Append K and V" -> "Read new row"
```

## Worked example

Take a single head with two-dimensional projected features. Supply three prompt rows followed by one continuation row. Compute the whole lower-triangular attention result and compare it with an incremental implementation. Use identity key and query projections and swap coordinates for values. Each new row may attend to itself.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-decoder-only.py` and run `python gen-decoder-only.py` with Python 3.11 or newer.

```python
import numpy as np

x = np.array([[1., 0.], [0., 1.], [1., 1.], [-1., 1.]])
def normalize(s):
    mass = np.exp(s - s.max(axis=-1, keepdims=True))
    return mass / mass.sum(axis=-1, keepdims=True)

def full(rows):
    s = rows @ rows.T / np.sqrt(2.)
    later = np.triu(np.ones_like(s, dtype=bool), 1)
    return normalize(np.where(later, -np.inf, s)) @ rows[:, ::-1]

keys, values, outputs = [], [], []
for row in x:
    keys.append(row.copy())
    values.append(row[::-1].copy())
    last_scores = row @ np.array(keys).T / np.sqrt(2.)
    outputs.append(normalize(last_scores) @ np.array(values))
assert np.allclose(outputs, full(x))
assert np.allclose(full(x[:3]), full(x)[:3])
print("cached positions", len(keys))
print("last row", outputs[-1].round(4).tolist())
print("score counts", sum(range(1, 5)), sum(t*t for t in range(1, 5)))
```

```text
cached positions 4
last row [0.9354, -0.3432]
score counts 10 30
```

## Reading the result

The incremental computation scores one, two, three and four keys. The dense baseline recomputing every prefix forms one, four, nine and sixteen score cells, including its masked cells. These totals count arithmetic in the illustrated implementations. An optimized triangular prefill or fused kernel can have different costs. Python list conversion also copies arrays and would be unsuitable for measuring actual throughput.

For 32 layers, eight key-value heads, width 128 and two-byte elements, one sequence costs 131,072 cache bytes per position. At 4,096 positions that is 512 MiB before allocator overhead. Grouped-query attention can share key-value heads among more query heads. The formula uses the smaller stored count.

## Boundaries to test

Starting a fresh request with a stale cache changes its history. Keep sequences isolated and reset positions consistently. In a padded batch the last array index may be padding. Choose the last valid prompt state and ensure both masks and positions agree with the generation library.

## Interview questions

### Is a decoder-only block the same as a classic Transformer decoder layer?

The classic layer includes cross-attention to an encoder. A typical decoder-only stack omits that branch and uses the prefix as context in self-attention.

### Does caching make each generated token constant time?

It avoids rebuilding past projections. A full-context query still compares with a growing number of keys and reads their values. Restricted windows change that tradeoff.

### Why test the full sequence against incremental execution?

Correct shapes can conceal an offset, misplaced mask or append-order bug. Compare each step's logits with dropout off and an appropriate floating-point tolerance.

## Revision

Serialize the prefix, prefill causal layers, append projected states and check cached outputs against a full pass. Budget storage per active sequence.
