{"id": "rag-chunking", "p": "ai", "g": "Generative AI", "title": "Chunking", "level": "Intermediate", "tags": ["Choose passage boundaries that keep a rule with its exception", "RAG"], "prerequisites": "Token budgets, offsets and retrieval recall", "related": ["rag-clean", "llm-tokens", "llm-window"], "sources": {"LangChain · Splitting recursively": "https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval", "Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172"}, "date": "2027-01-01", "module": "RAG"}

## Choose passage boundaries that keep a rule with its exception

A notice says refunds are available, followed by except after the deadline. If these phrases fall into separate passages, a search might retrieve the promise and miss the condition. A document-sized passage would preserve both, but could include pages of unrelated text. Chunking chooses which information becomes one retrievable unit.

## From fixed windows to section-aware splitting

For fixed windows of width W and overlap O, advance by W minus O. A zero overlap minimizes duplication. A positive overlap can preserve a short fact that crosses a boundary. Require overlap strictly smaller than width or the loop may never advance. Stop when a window reaches the last token so the final suffix is not emitted needlessly.

```math
N=1+\left\lceil\frac{\max(0,T-W)}{W-O}\right\rceil\quad\text{for }T>0
```

This count assumes fixed token positions with no additional heading budget. An empty input produces zero chunks. A section-aware splitter may first split on headings, then paragraphs, sentences and finally tokens for oversized units. Preserve a table with its headers, an equation with its variable definitions and a code block with its explanation when possible.

## Preserve source ranges

A passage should carry document identity, source revision and start and end positions. Distinguish text appended for retrieval, such as a generated section summary, from the quoted source. A half-open span includes the start and excludes the end. Neighboring spans can then meet exactly without losing or repeating a character.

```dot
"Ten tokens" -> "Window 0 to 5"
"Ten tokens" -> "Window 3 to 8"
"Ten tokens" -> "Window 6 to 10"
"Window 0 to 5" -> "Source offsets"
"Window 3 to 8" -> "Source offsets"
"Window 6 to 10" -> "Source offsets"
```

## Worked example

Use a ten-word notice. The four-word condition except after the deadline occupies token indices four through seven. Width five with no overlap splits the condition. With overlap two, a window starting at index three contains it completely. Use regular-expression spans so the exact source spacing remains available for a quotation.

## Implementation

Save as `rag-chunking.py` and run `python rag-chunking.py` with Python 3.11 or newer.

```python
import re
from math import ceil

def windows(text, width, overlap):
    if width <= 0 or not 0 <= overlap < width:
        raise ValueError("invalid window")
    spans = list(re.finditer(r"\S+", text))
    start = 0
    while start < len(spans):
        end = min(start + width, len(spans))
        lo, hi = spans[start].start(), spans[end-1].end()
        yield (start, end, lo, hi, text[lo:hi])
        if end == len(spans):
            break
        start += width - overlap

notice = "Full refunds are available except after the deadline for submissions"
for overlap in (0, 2):
    chunks = list(windows(notice, 5, overlap))
    intact = any(a <= 4 and b >= 8 for a, b, *_ in chunks)
    print(overlap, [(a, b) for a, b, *_ in chunks], intact)
    assert len(chunks) == 1 + ceil(5/(5-overlap))
    assert intact == (overlap == 2)
    assert all(notice[lo:hi] == s for a, b, lo, hi, s in chunks)
assert list(windows("  ", 5, 2)) == []
assert len(list(windows("a b c d e", 5, 2))) == 1
assert list(windows("a   b", 2, 0))[0][-1] == "a   b"
```

```text
0 [(0, 5), (5, 10)] False
2 [(0, 5), (3, 8), (6, 10)] True
```

## Reading the result

The nonoverlapping windows contain ten word positions in total. The overlapping version stores fourteen, including duplicated neighbors. The central window contains the whole condition but lacks the beginning of the promise. It may be useful to expand a selected passage to its parent sentence before answering. Overlap reduces a boundary risk without guaranteeing complete meaning.

Whitespace words are teaching units. Replace them with the embedding tokenizer's offsets for actual token limits, especially for code and languages without spaces. Verify the final length after adding metadata or a contextual prefix. The generator and embedding model may use different tokenizers.

## Select parameters with evidence

Compare several widths and overlaps on questions labeled with supporting source spans. Measure whether at least one retrieved passage contains the needed evidence, how many near-duplicates reach the prompt, indexing cost and answer support. For questions needing multiple clauses, measure joint coverage. A high passage hit rate can coexist with incomplete answers.

## Interview questions

### Can overlap guarantee every sentence survives intact?

Only under bounds on sentence length and placement. A sentence longer than the window cannot fit at all. Use structure-aware splitting or parent expansion where necessary.

### Why avoid using the chunk number alone as an ID?

An early edit can shift every later boundary. Include document revision and stable source coordinates or an explicit mapping when reconciling versions.

### When do smaller chunks hurt retrieval?

A short passage can omit the subject, time period or applicable audience. Add trustworthy section context or retrieve adjacent passages without confusing the extra context with quoted text.

## Revision

Choose a meaningful unit, store source offsets and test both boundary coverage and duplicated context. Recount tokens after all additions.
