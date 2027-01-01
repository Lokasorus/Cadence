{"id": "rag-transform", "p": "ai", "g": "Generative AI", "title": "Query transformation", "level": "Intermediate", "tags": ["Rewrite a follow-up question without changing its meaning", "RAG"], "prerequisites": "Conversational context, retrieval and evidence validation", "related": ["rag-retrieval", "rag-citations", "prompt-context"], "sources": {"Gao et al. · Precise zero-shot dense retrieval without relevance labels": "https://arxiv.org/abs/2212.10496", "Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997", "LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval"}, "date": "2027-01-01", "module": "RAG"}

## Rewrite a follow-up question without changing its meaning

A learner asks about the OS lab report, then types can I submit it after Friday. A retriever that sees only the latest message may not know what it refers to. Passing the entire chat can dilute the question with unrelated projects. A query transformation can supply the missing subject while preserving the condition after Friday.

A useful rewrite is a search aid. It can expand abbreviations, resolve a recent reference or express an information need as a direct search phrase. It must not supply the missing answer. If the conversation merely asks whether a deadline can be extended, rewriting it as deadline extended changes the claim being searched for.

## Preserve the high-cost distinctions

Keep stable course IDs, exact error codes, numbers, negation, comparison operators and time direction. Distinguish before from after and may from must. Use a trusted current selection when one exists. If two plausible referents remain, ask which one the user intended. Do not silently bind a term to whichever topic was mentioned most recently.

Some dense retrieval techniques generate a hypothetical answer-like text and encode that as a query. This can reduce the mismatch between a short question and a long passage. Such a draft can also contain invented details. Retrieve real sources with the derived representation and keep the hypothetical text outside the citation pool.

```dot
"Follow-up question" -> "Resolve reference"
"Selected topic" -> "Resolve reference"
"Resolve reference" -> "Ambiguous, clarify"
"Resolve reference" -> "Standalone query"
"Standalone query" -> "Check constraints"
"Check constraints" -> "Retrieve real passages"
```

## Worked example

Use the explicit topic OS lab report as the only allowed referent for it. A conservative rewriter substitutes that phrase and leaves the rest unchanged. A separate check compares protected words and numbers before and after a rewrite. Demonstrate why a rewrite that swaps after for before must fail even though nearly every word overlaps.

## Implementation

Save as `rag-transform.py` and run `python rag-transform.py` with Python 3.11 or newer.

```python
import re

markers = {"not", "never", "without", "before", "after", "only",
           "friday", "monday", "may", "must"}

def protected(s):
    tokens = re.findall(r"\b[a-z]+\d+|\d+(?:\.\d+)?|[a-z]+", s.casefold())
    return [t for t in tokens if t in markers or any(c.isdigit() for c in t)]

def standalone(question, topics):
    choices = sorted(set(t for t in topics if t.strip()))
    if not re.search(r"\bit\b", question, flags=re.I):
        return question
    if len(choices) != 1:
        return None
    result = re.sub(r"\bit\b", lambda _: choices[0], question, count=1, flags=re.I)
    return result if protected(result) == protected(question) else None

q = "May I submit it after Friday without form E42?"
rewrite = standalone(q, ["the OS lab report"])
print(rewrite)
print(protected(rewrite))
print(standalone(q, ["the report", "the quiz"]))
assert protected(q) != protected(rewrite.replace("after", "before"))
assert protected(q) != protected(rewrite.replace("E42", "E24"))
assert standalone("Submit the report", []) == "Submit the report"
assert standalone(q, []) is None
```

```text
May I submit the OS lab report after Friday without form E42?
['may', 'after', 'friday', 'without', 'e42']
None
```

## Reading the result

The standalone query includes the topic while preserving the ordered markers may, after, Friday, without and E42. The ambiguous request returns no rewrite. A model-generated alternative could be checked using a similar contract. The small marker list is incomplete. It misses many date formats and semantic changes, and adding a legitimate topic containing digits can trigger a conservative rejection.

## Measure whether rewriting helps

Run original and transformed queries on a fixed corpus with known supporting passages. Compare recall, first relevant rank and final claim support. Record rewrite failures separately from retrieval misses. For exact identifiers, running the original query alongside the rewrite can preserve lexical matches. A rewrite that consistently hurts a question category should be bypassed for that category.

The example handles one English pronoun in a controlled request. A general conversational system should track entities with their scope and source turns. Preserve the original question for final generation so the answer addresses the user's wording rather than only the expanded search terms.

## Interview questions

### Why avoid silently resolving an ambiguous pronoun?

Retrieving a correct passage about the wrong entity can produce a well-supported but irrelevant answer. Clarification often costs less than confidently answering the wrong question.

### Can generated hypothetical passages be cited?

They are search representations without independent authority. Cite the retrieved source material that actually supports the answer.

### How can an apparently better rewrite reduce retrieval quality?

Replacing a precise identifier with a broad synonym or changing a qualifier can improve general semantic similarity while removing the distinguishing term. Evaluate results by query type.

## Revision

Resolve only supported references, preserve qualifiers and keep the original question. Treat generated rewrites as retrieval inputs and verify the answer against real evidence.
