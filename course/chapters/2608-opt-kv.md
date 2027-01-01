{"id": "opt-kv", "p": "ai", "g": "Generative AI", "title": "KV cache", "level": "Advanced", "tags": ["Reuse past projections while maintaining the correct causal offset", "Optimization"], "prerequisites": "Causal attention, decoder-only inference and positional encoding", "related": ["gen-decoder-only", "gen-position", "gen-mha"], "sources": {"Hugging Face · Cache strategies": "https://huggingface.co/docs/transformers/en/kv_cache", "Kwon et al. · Efficient memory management with PagedAttention": "https://arxiv.org/abs/2309.06180"}, "date": "2027-01-01", "module": "Optimization"}

## Reuse past projections while maintaining the correct causal offset

Generating token one hundred does not change the preceding ninety-nine positions in a causal decoder with deterministic evaluation and fixed position conventions. At each attention layer the previous keys and values can therefore be reused. A key-value cache stores those projections in sequence order and appends the new ones as decoding advances.

## Track memory and visibility

For L layers with H key-value heads of width d, two stored arrays and b bytes per scalar, a dense cache for T positions in one sequence needs 2LTHdb bytes. Sum actual lengths across independent sequences when storage is packed. A padded static allocation may instead reserve the same maximum for every sequence. Query heads can outnumber key-value heads when projections are shared.

The cache avoids recomputing previous keys and values. A new full-context query still attends across its prefix. As sequences grow, the cost of reading previous states can dominate a decode step. Quantized caches, restricted windows and offloading change the latency, accuracy and memory tradeoffs.

## The rectangular mask trap

Suppose a prefix has P cached tokens and a new block has B tokens. There are B new queries and P plus B available keys. The local query numbered i in the new block corresponds to absolute position P plus i. It must see all previous keys and new keys up to its own position.

```math
M_{ij}=\begin{cases}0& j\leq P+i\\-\infty&j>P+i\end{cases}
```

Applying a square mask anchored at local row zero would hide most of the prefix. Removing the mask altogether would allow a new query to see later tokens in the same block.

```dot
"Cached keys 0, 1, 2" -> "Append 3, 4"
"Append 3, 4" -> "Query 3 sees 0 to 3"
"Append 3, 4" -> "Query 4 sees 0 to 4"
"Query 3 sees 0 to 3" -> "Compare full pass"
"Query 4 sees 0 to 4" -> "Compare full pass"
```

## Worked example

Build a single attention head and prefill three positions. Append two new positions together. Let the input features stand for projected queries and keys, and use a fixed linear value projection. Compare both output rows with a complete five-token causal pass. Perturb the final new input and check that the first new output stays unchanged.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `opt-kv.py` and run `python opt-kv.py` with Python 3.11 or newer.

```python
import numpy as np

def append(cache, block):
    old_k, old_v = cache
    p = len(old_k)
    k = np.vstack([old_k, block])
    v = np.vstack([old_v, block @ np.array([[1., 2.], [0., 1.]])])
    visible = np.arange(len(k))[None, :] <= p + np.arange(len(block))[:, None]
    logits = block @ k.T / np.sqrt(k.shape[1])
    logits = np.where(visible, logits, -np.inf)
    mass = np.exp(logits - logits.max(axis=1, keepdims=True))
    return (k, v), (mass / mass.sum(axis=1, keepdims=True)) @ v, visible

empty = (np.empty((0, 2)), np.empty((0, 2)))
x = np.array([[1., 0.], [0., 1.], [1., 1.], [1., -1.], [2., 0.]])
prefix, _, _ = append(empty, x[:3])
cache, out, mask = append(prefix, x[3:])
_, full, _ = append(empty, x)
modified = x[3:].copy()
modified[-1] = [8., 9.]
_, changed, _ = append(prefix, modified)
print(mask.astype(int).tolist())
print(out.round(4).tolist())
assert np.allclose(out, full[3:])
assert np.allclose(changed[0], out[0])
assert not np.allclose(changed[1], out[1])
print("bytes", sum(a.nbytes for a in cache))
```

```text
[[1, 1, 1, 1, 0], [1, 1, 1, 1, 1]]
[[0.9354, 1.5276], [1.5261, 3.0852]]
bytes 160
```

## Reading the result

The visibility rows contain four and five ones. The first new query sees no future key. The stored arrays each have shape five by two and use eight-byte NumPy floats, so their combined element count costs 160 bytes. The example concatenates arrays for clarity. Repeated copying reallocates the prefix and can undermine the purpose of caching. Real serving implementations often write into preallocated or paged storage.

Position-dependent transforms must use the absolute positions of new tokens, including any valid prefix. Cache sharing is appropriate only when the model, adapter, token prefix, positions and access policy are compatible. A cache keyed by visually identical text alone can silently reuse states under different tokenization.

## Interview questions

### Why cache keys and values but usually not previous queries?

New output rows need their own queries and the accumulated keys and values. Previous queries have already produced their output rows and are not needed in this calculation.

### When is a causal mask unnecessary for the newest step?

With one new token and exactly the allowed prefix plus that token, there is no later key. Padding, packed sequences or multiple new tokens can still require masking.

### Does dropping the oldest cache entries preserve full attention?

It changes which evidence is visible unless the model already restricts attention to the retained range. Test quality and position handling before using a sliding cache.

## Revision

Compute cache size from stored heads and actual lengths. Offset each query by the cached prefix and compare blockwise results with a full causal pass.
