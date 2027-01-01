{"id": "opt-vllm", "p": "ai", "g": "Generative AI", "title": "vLLM", "level": "Advanced", "tags": ["Map logical token positions onto reusable KV cache blocks", "Optimization"], "prerequisites": "KV caching, continuous batching and memory allocation", "related": ["opt-kv", "opt-batching", "opt-inference"], "sources": {"Kwon et al. · Efficient memory management with PagedAttention": "https://arxiv.org/abs/2309.06180", "vLLM · Quickstart": "https://docs.vllm.ai/en/latest/getting_started/quickstart/", "vLLM · Compatible serving interfaces": "https://docs.vllm.ai/en/latest/serving/online_serving/"}, "date": "2027-01-01", "module": "Optimization"}

## Map logical token positions onto reusable KV cache blocks

A serving engine has many active conversations. One request ends after a short title. Another generates hundreds of tokens. Allocating each conversation a contiguous cache large enough for its maximum possible length wastes memory. Growing contiguous allocations later may require copying earlier states. vLLM introduced PagedAttention to organize key-value memory in fixed-size blocks that can be assigned as sequences grow.

## Follow one logical position

For a block capacity of B token positions, logical token t belongs to block floor(t divided by B) at offset t modulo B. A per-sequence block table translates the logical block to a physical block number. Consecutive logical blocks need not occupy neighboring memory. Attention kernels use these mappings to read the appropriate key and value data.

```math
\operatorname{address}(t)=\left(\operatorname{table}\!\left[\left\lfloor t/B\right\rfloor\right],\,t\bmod B\right)
```

A sequence with T positive positions occupies the ceiling of T divided by B blocks in this simple model. Unused capacity in its final block is at most B minus one positions. Smaller blocks reduce internal waste but increase block-table entries and can affect kernel efficiency.

## Share only compatible state

Several continuations can share a computed prefix. A reference count prevents physical blocks from returning to the free pool while another sequence still uses them. If two branches share a partially filled block and one appends a different token, the writer needs a private copy of that block. The exact sharing policy depends on the engine and release.

```dot
"Prefix A B C" -> "Shared block A B"
"Prefix A B C" -> "Shared tail C"
"Shared tail C" -> "Branch C D"
"Shared tail C" -> "Private copy C E"
"Branch C D" -> "Release on finish"
"Private copy C E" -> "Release on finish"
```

## Worked example

Simulate four physical blocks with capacity two. One sequence stores A, B and C. Fork its block table for a second sequence. Append D to the first branch and E to the second. Show that the first full block is still shared while the two tail blocks diverge. Letters stand for cached positions, not literal model key and value tensors.

## Implementation

Save as `opt-vllm.py` and run `python opt-vllm.py` with Python 3.11 or newer.

```python
B = 2
pages = [[] for _ in range(4)]
refs = [0] * len(pages)

def alloc(values=()):
    if 0 not in refs:
        raise MemoryError("cache full")
    i = refs.index(0)
    pages[i] = list(values)
    refs[i] = 1
    return i

def append(table, value):
    if not table or len(pages[table[-1]]) == B:
        table.append(alloc())
    elif refs[table[-1]] > 1:
        old = table[-1]
        table[-1] = alloc(pages[old])
        refs[old] -= 1
    pages[table[-1]].append(value)

def fork(table):
    for i in table:
        refs[i] += 1
    return table.copy()

def read(table):
    return "".join(x for i in table for x in pages[i])

def release(table):
    while table:
        i = table.pop()
        refs[i] -= 1
        if refs[i] == 0:
            pages[i].clear()

a = []
for letter in "ABC":
    append(a, letter)
b = fork(a)
append(a, "D")
append(b, "E")
print(a, b, refs)
print(read(a), read(b))
assert a[0] == b[0] and a[1] != b[1]
release(a)
assert read(b) == "ABCE"
release(b)
print("free", refs.count(0))
assert not any(refs)
```

```text
[0, 2] [0, 1] [2, 1, 1, 0]
ABCD ABCE
free 4
```

## Reading the result

Both tables begin with physical block zero. The first branch copies the shared tail into a free block before appending D. The second can now write E into the old tail because its reference count has fallen to one. Releasing the first table leaves the second intact. All four blocks become free after both requests finish.

This CPU simulation isolates allocation and copy-on-write behavior. It does not run vLLM, perform attention or reproduce every detail of its scheduler. A real server coordinates concurrent allocation, completion, cancellation and memory pressure with model execution. Compatible prefix sharing requires matching model inputs and an appropriate isolation policy.

## Validate an actual server

On a supported host, use the versioned vLLM installation instructions and serve an approved local checkpoint with `vllm serve /path/to/model`. Verify the reported model identifier, send a bounded request and compare a small deterministic case against the original inference implementation. Benchmark mixed prompt and output lengths. Inspect cache utilization, queue time, preemptions and inter-token delay. The simulation's block counts are not measured GPU throughput.

## Interview questions

### Why avoid reserving maximum output length for every sequence?

Most requests use fewer positions than their configured maximum. Incremental block allocation can admit more active work within a fixed pool, subject to future allocation needs.

### What happens if the allocator has no free block?

The simulation raises an explicit error before modifying a shared block. A serving engine may delay admission or preempt work according to its scheduling policy.

### Why is prefix equality alone insufficient?

Cache entries depend on the actual model, adapter, positions and tokenization. Privacy and access rules can also prevent sharing even for matching text.

## Revision

Translate logical positions through a block table, reference-count shared state and isolate divergent writes. Measure queueing and cache pressure on the deployed engine.
