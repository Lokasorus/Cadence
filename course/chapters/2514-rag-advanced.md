{"id": "rag-advanced", "p": "ai", "g": "Generative AI", "title": "Advanced RAG", "level": "Advanced", "tags": ["Retrieve small passages and expand only the context they need", "RAG"], "prerequisites": "Passage boundaries, reranking and context budgets", "related": ["rag-chunking", "vec-rerank", "rag-context"], "sources": {"Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval", "Asai et al. · Self-RAG": "https://arxiv.org/abs/2310.11511"}, "date": "2027-01-01", "module": "RAG"}

## Retrieve small passages and expand only the context they need

A policy section begins with a default rule, followed by exceptions and an effective date. A small chunk containing a rare exception can be easy to retrieve and impossible to interpret in isolation. Embedding the entire section may dilute that rare phrase. Parent-child retrieval separates the text used for matching from the evidence shown to the generator.

## Index at one granularity and read at another

Split each approved document revision into parent sections and smaller child spans. Index the children with their parent identities and offsets. When a child wins, resolve its exact parent revision. Expand to a local sentence window or to the full section if it fits. A parent may include conditions the child lacks. Keep the location of the original match visible for attribution.

This technique can be combined with contextual prefixes at indexing time, query rewriting, a second-stage reranker or a request to retrieve missing evidence. Each addition changes cost and introduces failure modes. Add a component only after identifying the failure it addresses. A missing parent ID calls for an ingestion repair, not another generation pass.

## Control how much context expansion consumes

Several children may refer to the same parent. Charge the parent once, preserve all matching child IDs and avoid giving a long document unlimited space. Treat access at the expanded scope carefully. A visible child is not automatic permission to read every neighboring paragraph. If permissions differ, restrict expansion to authorized ranges.

```dot
"Ranked child hits" -> "Resolve parent revision"
"Resolve parent revision" -> "Access and size checks"
"Access and size checks" -> "Full section once"
"Access and size checks" -> "Local authorized window"
"Full section once" -> "Preserve child links"
"Local authorized window" -> "Preserve child links"
```

## Worked example

The matching clause says except during exam week. The prior sentence states which service is affected and the next specifies the replacement time. Two child hits point into the same section. Expand their immediate neighbors, deduplicate line positions and keep the contributing IDs. Use a reference to an unavailable parent revision to demonstrate an explicit gap.

## Implementation

Save as `rag-advanced.py` and run `python rag-advanced.py` with Python 3.11 or newer.

```python
parents = {
    "hours@4": ["The library closes at eight.",
                "This applies except during exam week.",
                "During exam week it closes at ten.",
                "Bring a student card."]}
hits = [("c2", "hours@4", 1), ("c3", "hours@4", 2), ("old", "hours@3", 1)]

def expand(hits, allowed, radius, budget):
    selected, gaps = {}, []
    for child, parent, index in hits:
        lines = parents.get(parent)
        if parent not in allowed or lines is None or not 0 <= index < len(lines):
            gaps.append(child)
            continue
        start, end = max(0, index-radius), min(len(lines), index+radius+1)
        locations = [(parent, n) for n in range(start, end)]
        new = [key for key in locations if key not in selected]
        cost = sum(len(lines[n].split()) for _, n in new)
        if cost > budget:
            gaps.append(child)
            continue
        budget -= cost
        for key in locations:
            selected.setdefault(key, set()).add(child)
    return selected, gaps

window, gaps = expand(hits, {"hours@4"}, 1, 30)
for key in sorted(window):
    parent, i = key
    print(i, sorted(window[key]), parents[parent][i])
print("gaps", gaps)
assert len(window) == 4 and gaps == ["old"]
assert window["hours@4", 1] == {"c2", "c3"}
assert expand(hits, set(), 1, 30)[0] == {}
assert expand(hits, {"hours@4"}, 1, 3)[0] == {}
```

```text
0 ['c2'] The library closes at eight.
1 ['c2', 'c3'] This applies except during exam week.
2 ['c2', 'c3'] During exam week it closes at ten.
3 ['c3'] Bring a student card.
gaps ['old']
```

## Reading the result

The two three-line windows overlap at two positions. Four lines suffice to represent their union. The older revision is unavailable, so the function never borrows text from a newer document to fill it. With only three words available neither complete window fits. A policy requiring all contextual lines can return an explicit gap rather than showing an incomplete exception.

The example assumes one permission scope per parent and measures whitespace words. A production builder must count the final serialized labels and model tokens. It also needs a policy for overlapping windows that are partially useful when the entire expansion will not fit. Sorting parent positions preserves source order within each section.

## Measure added value

Compare child-only context, fixed neighbor expansion and complete parent sections on the same retrieved children. Measure exception coverage, incorrect scope, final support, prompt length and latency. A larger context can introduce distractors. The student card line illustrates a sentence that costs space without changing the closing-time answer.

## Interview questions

### Why can a child score better than its parent?

A focused span gives the rare phrase more influence on its representation. Pooling many unrelated sentences into one vector can weaken that signal.

### What makes a parent reference stale?

An edit can change the sentence order or meaning. Resolve the stored parent revision and verify offsets before expanding. Reindex child references when the parent changes.

### How is expansion different from reranking?

Reranking changes which candidates appear first. Expansion changes how much surrounding evidence is supplied for a selected hit. They can be evaluated independently.

## Revision

Keep retrieval granularity separate from reading granularity, expand within authorized revisions and charge overlapping evidence only once.
