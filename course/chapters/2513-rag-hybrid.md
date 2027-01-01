{"id": "rag-hybrid", "p": "ai", "g": "Generative AI", "title": "Hybrid", "level": "Intermediate", "tags": ["Use exact identifiers and semantic evidence in the same answer", "RAG"], "prerequisites": "Lexical and semantic retrieval, rank fusion and citations", "related": ["vec-hybrid", "rag-multi", "rag-context"], "sources": {"Elasticsearch · Reciprocal rank fusion": "https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval", "Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997"}, "date": "2027-01-01", "module": "RAG"}

## Use exact identifiers and semantic evidence in the same answer

An equipment manual contains two nearly identical instructions for models Q7 and Q8. A student asks how to silence the warning on Q7. Semantic retrieval can match silence the warning to acknowledge the alert. A lexical search can locate Q7 exactly. A merged list can still put the fluent instruction for Q8 first. A useful hybrid RAG design must preserve identity all the way to the answer.

## Decide which terms are constraints

An exact model number supplied by the user is an eligibility condition in this task. Apply it to both search branches before ranking. Within that model, use sparse matching for literal words and dense features for paraphrases. Keep general guidance only if the source explicitly states that it applies to this model. A missing identifier in the corpus should trigger a gap, not a guess about a neighboring model.

A fused rank helps select evidence. It is not a statement that two passages agree. Distinct references can describe different stages of a procedure or conflicting revisions. Check the joint evidence before composing a response. Avoid allowing an irrelevant source into the generator merely because it scored strongly in one branch.

```dot
"Q7 request" -> "Model identity filter"
"Model identity filter" -> "Word overlap"
"Model identity filter" -> "Concept similarity"
"Word overlap" -> "Merge scoped IDs"
"Concept similarity" -> "Merge scoped IDs"
"Merge scoped IDs" -> "Return Q7 evidence"
```

## Worked example

Use a fictional classroom timer. The lexical branch sees the words warning and timer. The semantic branch maps alert to warning and acknowledge to silence through a small explicit concept vocabulary. Q8 has an exact lexical match but is ineligible. Combine the surviving ranks and return the first supported source with its model identifier.

## Implementation

Save as `rag-hybrid.py` and run `python rag-hybrid.py` with Python 3.11 or newer.

```python
from collections import defaultdict
from math import sqrt

docs = {"A": ("Q7", "acknowledge alert with blue button"),
        "B": ("Q7", "timer warning symbols"),
        "C": ("Q8", "silence timer warning with red button")}
aliases = {"acknowledge": "silence", "alert": "warning"}

def terms(text, semantic):
    return {aliases.get(t, t) if semantic else t for t in text.split()}

def branch(scope, text, semantic):
    q = terms(text, semantic)
    scores = {}
    for key, (model, passage) in docs.items():
        if model != scope:
            continue
        d = terms(passage, semantic)
        if q & d:
            scores[key] = len(q & d) / sqrt(len(q)*len(d))
    return sorted(scores, key=lambda k: (-scores[k], k))

def evidence(scope, text):
    ranks = [branch(scope, text, flag) for flag in (False, True)]
    merged = defaultdict(float)
    for ids in ranks:
        for rank, key in enumerate(ids, 1):
            merged[key] += 1/(10+rank)
    candidates = sorted(merged, key=lambda k: (-merged[k], k))
    required = {"silence", "warning"}
    usable = [k for k in candidates if required <= terms(docs[k][1], True)]
    return ranks, [(k, docs[k]) for k in usable]

ranks, answer = evidence("Q7", "silence timer warning")
print(ranks)
print(answer)
assert answer == [("A", docs["A"])]
assert evidence("Q9", "silence timer warning")[1] == []
assert all("C" not in ids for ids in ranks)
```

```text
[['B'], ['B', 'A']]
[('A', ('Q7', 'acknowledge alert with blue button'))]
```

## Reading the result

The symbols page wins the literal branch and also appears in the concept branch. Its fused rank can exceed the actual instruction. Checking for the action and subject together prevents an explanation of symbols from becoming a fabricated procedure. The required concepts are fixed for this one question family. A general system needs a query-specific evidence check.

The concept representation is a normalized binary vector implemented through sets. It replaces a learned encoder so every match is inspectable. It cannot recognize a negative statement such as do not silence a warning. A production answer step must verify instruction meaning and applicable conditions against the original source.

## Tune for the final task

Measure exact-identifier accuracy, eligible passage recall, support of the generated claim and the frequency of unsupported answers on unknown models. Run a branch ablation. If the hybrid stage raises candidate recall but not answer support, inspect reranking, context truncation and conflicts. Record source revision and branch ranks in diagnostics.

## Interview questions

### Why apply model identity before fusion?

An ineligible but highly similar record could consume a limited candidate slot or provide misleading instructions. A hard identity requirement should remain binding regardless of score.

### Is a semantic match enough to answer?

A passage about the same concept can omit the requested action or state the opposite. Verify the specific relation and conditions in the passage.

### What if the exact identifier is uncertain?

Ask for clarification or display separately labeled alternatives when appropriate. Keep model-specific facts apart until the intended model is established.

## Revision

Separate hard scope from soft relevance. Use complementary retrieval signals, preserve source identities and verify the actual claim before returning evidence.
