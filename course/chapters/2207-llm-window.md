{"id": "llm-window", "p": "ai", "g": "Generative AI", "title": "Context windows", "level": "Intermediate", "tags": ["Budget a request for evidence, history and generation", "LLMs"], "prerequisites": "Tokenization, causal attention and decoding", "related": ["gen-tokenization", "gen-decoder-only", "gen-position"], "sources": {"Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating", "Hugging Face · Generation": "https://huggingface.co/docs/transformers/en/main_classes/text_generation"}, "date": "2027-01-01", "module": "LLMs"}

## Budget a request for evidence, history and generation

An assistant promises to answer from a policy manual and remember earlier questions. A new request arrives with twelve passages, a long conversation and a request for a detailed reply. The model can process only a bounded sequence. Something must be omitted or condensed before generation begins. Which material survives matters as much as the advertised window.

For a model with a shared context limit C, subtract reserved output R and the tokens F needed by fixed instructions, role markers, tool definitions and the current query. The remainder is the budget for optional history and retrieved evidence. Some systems impose separate input and output limits as well. Honor all applicable limits and use the actual chat serialization when measuring.

```math
B=C-R-F,\qquad \sum_{i\in S}\operatorname{cost}(i)\leq B
```

## Choose what to preserve

Mandatory rules and the current request form a protected core. Keep a tool result with the call that explains it. Keep passage IDs with source text. If the core cannot fit, reduce the task or report the size problem explicitly. Silently clipping from the start can remove the very rules or references required to answer.

Optional passages can be selected by relevance, diversity and length. With independent integer costs and additive benefits, selection becomes a zero-one knapsack problem. A simple highest-score-first rule can spend the entire budget on one long passage even when two smaller ones are more useful together.

```dot
"Window 32" -> "Output reserve 8"
"Window 32" -> "Fixed content 12"
"Window 32" -> "Optional budget 12"
"Optional budget 12" -> "Two passages of 6"
"Two passages of 6" -> "Recount final input"
```

## Worked example

Let a teaching window hold 32 units. Reserve eight for the reply and twelve for everything fixed. Passage A costs eleven with utility twelve. Passages B and C each cost six with utility seven. The best pair is B and C. An extra history turn also competes for space. Use a descending capacity loop so no passage can be admitted twice.

## Implementation

Save as `llm-window.py` and run `python llm-window.py` with Python 3.11 or newer.

```python
def pack(window, reserve, fixed, options):
    if min(window, reserve, fixed) < 0:
        raise ValueError("negative size")
    budget = window - reserve - fixed
    if budget < 0:
        raise ValueError("required content exceeds window")
    best = [(0, ()) for _ in range(budget + 1)]
    for name, size, value in options:
        if size <= 0:
            raise ValueError("invalid size")
        for room in range(budget, size - 1, -1):
            score, chosen = best[room - size]
            if score + value > best[room][0]:
                best[room] = (score + value, chosen + (name,))
    return best[budget]

parts = [("A", 11, 12), ("B", 6, 7), ("C", 6, 7), ("history", 3, 2)]
print(pack(32, 8, 12, parts))
print(pack(32, 11, 12, parts))
assert pack(32, 8, 12, parts) == (14, ("B", "C"))
assert pack(20, 8, 12, parts) == (0, ())
try:
    pack(19, 8, 12, parts)
except ValueError as error:
    print(error)
```

```text
(14, ('B', 'C'))
(9, ('B', 'history'))
required content exceeds window
```

## Reading the result

Reserving three more output units leaves nine for optional content. A no longer fits. B plus history earns nine, and its tie with C plus history is resolved by input order. For n passages the algorithm examines at most n times B cells. The stored tuples add copying and storage overhead. Large windows can use approximate selection or backpointers.

These sizes are supplied token costs. Actual text pieces can merge across boundaries, formatting can add markers and overlapping passages can duplicate evidence. Serialize the final request and count again. If necessary, remove low-value optional items and repeat. Preserve order within any restored conversation turns.

## Capacity is not retrieval accuracy

A valid input may still yield a poor answer. Place the same supporting passage at the beginning, middle and end of matched prompts and compare correct citations. Repeat across lengths. Long-context studies have observed position-dependent behavior in some models. A deployed system needs its own measurements on realistic prompts.

## Interview questions

### Why reserve output upfront?

With a shared limit, filling every position with input leaves no legal room to generate. The application may otherwise fail or truncate halfway through a required record.

### Can a summary replace all history?

A summary can lose names, exceptions and unresolved commitments. Retain authoritative state separately and preserve access to original turns when a detail matters.

### When is the additive utility assumption weak?

Two passages might repeat one fact or supply complementary halves of a rule. Include diversity or bundle dependent evidence before selecting items.

## Revision

Compute the protected budget, select complete context units, remeasure the serialized request and test whether evidence is actually used.
