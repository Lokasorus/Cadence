{"id": "rag-context", "p": "ai", "g": "Generative AI", "title": "Context construction", "level": "Intermediate", "tags": ["Pack selected evidence without duplicating overlapping text", "RAG"], "prerequisites": "Evidence retrieval, context windows and passage boundaries", "related": ["rag-retrieval", "rag-chunking", "llm-window"], "sources": {"Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval", "Anthropic · Effective context engineering for AI agents": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"}, "date": "2027-01-01", "module": "RAG"}

## Pack selected evidence without duplicating overlapping text

Two high-ranking chunks may share half their words because the ingestion pipeline uses overlapping windows. Sending both chunks independently spends context twice on the same material and can make one source look like two independent confirmations. A context builder decides which source spans appear, in what order and with what provenance.

## Preserve identity while merging

Use original coordinates for passages from the same document revision. Sort intervals by start position. Merge overlapping or directly adjacent intervals when the source, version and permissions agree. Reconstruct the merged text from the original source. String concatenation would repeat the overlap. Two different documents that happen to use identical offsets must remain separate.

Keep the IDs of the contributing spans and a citation for the merged range. A later answer may refer to one part of a long merged block. The reader should be able to open the original passage rather than just the derived summary. If a long merged block is too expensive, choose a smaller supported unit or revise the retrieval request.

## Account for the actual request

Reserve space for the generation and fixed messages first. Count the source labels, delimiters, section headings and question together with the proposed evidence. Some tokenizers merge across text boundaries, so summing isolated counts is only an estimate. Recount after serialization. Keep retrieved passages in a distinct data region and avoid turning their wording into application instructions.

```dot
"Span A 0 to 5" -> "Union 0 to 8"
"Span B 3 to 8" -> "Union 0 to 8"
"Union 0 to 8" -> "Source label and text"
"Separate source" -> "Another labeled unit"
"Source label and text" -> "Budget check"
"Another labeled unit" -> "Budget check"
```

## Worked example

Use word positions within two fictional source revisions. The first two passages cover indices zero to five and three to eight, exclusive at the end. Their union contains eight words instead of ten. A separate source contributes a format requirement. Use a transparent whitespace budget that charges one extra word for each source label.

## Implementation

Save as `rag-context.py` and run `python rag-context.py` with Python 3.11 or newer.

```python
docs = {"rules@4": "Submit the lab report by noon on Friday".split(),
        "format@2": "Upload one PDF".split()}
spans = [("rules@4", 0, 5), ("rules@4", 3, 8), ("format@2", 0, 3)]

def merge(spans):
    grouped = {}
    for doc, lo, hi in spans:
        if doc not in docs or not 0 <= lo < hi <= len(docs[doc]):
            raise ValueError("invalid span")
        grouped.setdefault(doc, []).append((lo, hi))
    for doc, intervals in grouped.items():
        merged = []
        for a, b in sorted(intervals):
            if merged and a <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], b)
            else:
                merged.append([a, b])
        for a, b in merged:
            yield doc, a, b

def pack(spans, budget):
    kept, missing = [], []
    for doc, lo, hi in merge(spans):
        tag = f"[{doc}/{lo}-{hi}]"
        line = " ".join([tag] + docs[doc][lo:hi])
        if len(line.split()) <= budget:
            kept.append(line)
            budget -= len(line.split())
        else:
            missing.append(tag)
    return kept, missing

blocks, skipped = pack(spans, 13)
print(*blocks, sep="\n")
print(pack(spans, 12)[1])
assert not skipped and len(" ".join(blocks).split()) == 13
assert list(merge([spans[0], spans[0]])) == [("rules@4", 0, 5)]
assert len(list(merge(spans))) == 2
```

```text
[rules@4/0-8] Submit the lab report by noon on Friday
[format@2/0-3] Upload one PDF
['[format@2/0-3]']
```

## Reading the result

The first label and its eight words cost nine budget units. The next label and three words cost four. Both fit in thirteen. A budget of twelve leaves the second block out and reports its ID. If the question requires both, the application must treat the packed context as incomplete. Silent omission would invite an unsupported claim.

The algorithm keeps documents in first-seen order and sorts intervals within each one. Sorting costs at most order N log N for N input ranges. The simple word arrays lose original formatting. In a citation-sensitive pipeline store character or byte coordinates in a named source representation and slice the original content.

## Test where evidence appears

Measure accuracy after placing a known supporting block near the beginning, middle and end while keeping the other passages fixed. Some models are sensitive to position, especially on long inputs. Test actual request lengths and task types. Reordering should not break chronological reasoning or detach an exception from its rule.

## Interview questions

### Why avoid merging passages from different revisions?

Offsets can refer to different words after an edit. Combining ranges across versions creates text that may never have existed as one source.

### Should every retrieved hit appear in the prompt?

No. Retrieval depth can exceed context capacity. Remove redundant evidence and preserve passages necessary to answer the question, tracking required omissions explicitly.

### Why count labels and delimiters?

They consume model positions and enable attribution. Treating them as free can make an otherwise valid budget overflow after the final request is formatted.

## Revision

Merge compatible source spans, reconstruct their union once and account for labels. Return a record of anything the budget excluded.
