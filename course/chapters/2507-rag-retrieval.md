{"id": "rag-retrieval", "p": "ai", "g": "Generative AI", "title": "Retrieval", "level": "Intermediate", "tags": ["Retrieve all parts of a question under one access scope", "RAG"], "prerequisites": "Vector similarity, ranking and corpus snapshots", "related": ["rag-storage", "vec-knn", "vec-filters"], "sources": {"Karpukhin et al. · Dense passage retrieval": "https://arxiv.org/abs/2004.04906", "LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval", "Sentence Transformers · Semantic search": "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}, "date": "2027-01-01", "module": "RAG"}

## Retrieve all parts of a question under one access scope

A student asks which lab report is due and which file formats are accepted. The first three passages in the search result may all repeat the deadline. They are relevant individually, yet the set cannot support a complete answer. Retrieval for generation should be evaluated against the evidence required by the full question.

## Define the contract between retriever and generator

The retriever receives a question, a trusted access scope and a corpus version. It returns eligible source IDs, locations, scores and content. The generator can use only the evidence that survives this stage and subsequent context construction. Returning an empty or incomplete evidence set is sometimes correct. Distinguish that result from an unavailable index or a failed query.

Start with a candidate depth larger than the final evidence budget. Near-duplicate passages can crowd out different parts of the answer. One strategy is to reward relevance while penalizing similarity to already selected passages. Another is to model the question as requiring specific evidence categories. When those categories are known, explicitly track which remain uncovered.

```math
\operatorname{gain}(d\mid S)=\left|F_d\cap(R\setminus\bigcup_{s\in S}F_s)\right|
```

Here R is the set of required fields, F is the set supported by a passage and S is the current selection. Choose the candidate covering the most still-missing fields, using relevance to break ties. This greedy coverage rule assumes equally valuable fields and equal passage cost. It need not produce a globally optimal set.

```dot
"Deadline and format" -> "Eligible candidates"
"Eligible candidates" -> "Two deadline hits"
"Eligible candidates" -> "One format hit"
"Two deadline hits" -> "Choose one per need"
"One format hit" -> "Choose one per need"
"Choose one per need" -> "Evidence set"
```

## Worked example

Retrieve two passages for deadline and format. Assign high relevance to two copies of the deadline and lower relevance to a format notice. Include an inaccessible passage that appears to answer both parts. Compare plain ranking with a coverage-aware selector. The field annotations are verified metadata in this small example.

## Implementation

Save as `rag-retrieval.py` and run `python rag-retrieval.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Hit:
    key: str
    course: str
    score: float
    fields: frozenset

hits = [Hit("d1", "OS", .98, frozenset(["deadline"])),
        Hit("d2", "OS", .96, frozenset(["deadline"])),
        Hit("f1", "OS", .82, frozenset(["format"])),
        Hit("x", "DB", .99, frozenset(["format", "deadline"]))]

def select(pool, course, needed, limit):
    eligible = [h for h in pool if h.course == course]
    remaining, chosen = set(needed), []
    while remaining and eligible and len(chosen) < limit:
        def priority(h):
            return (-len(h.fields & remaining), -h.score, h.key)
        hit = min(eligible, key=priority)
        if not hit.fields & remaining:
            break
        chosen.append(hit.key)
        remaining -= hit.fields
        eligible.remove(hit)
    return chosen, sorted(remaining)

needs = {"deadline", "format"}
plain = sorted((h for h in hits if h.course == "OS"), key=lambda h: -h.score)
print([h.key for h in plain[:2]])
print(select(hits, "OS", needs, 2))
print(select(hits, "OS", needs, 1))
assert select(hits[::-1], "OS", needs, 2) == (["d1", "f1"], [])
assert select(hits, "AI", needs, 2)[0] == []
```

```text
['d1', 'd2']
(['d1', 'f1'], [])
(['d1'], ['format'])
```

## Reading the result

Both methods choose d1. The plain top two spend the remaining slot on d2. Once the deadline is covered, the marginal gain for d2 is zero while the gain for f1 remains one. With a budget of one, the selector explicitly returns format as missing. The DB passage never competes in the allowed population.

The coverage loop scans the candidate list up to the requested limit. With K selected items, N candidates and at most F field memberships per comparison, straightforward work is bounded by order KNF. In an open-domain system, field labels may need extraction or query decomposition. Wrong annotations can select irrelevant evidence. Verify source support before rendering an answer.

## Evaluate retrieval apart from generation

Label source spans needed for each question. Measure any-hit success, all-required coverage and the number of redundant passages. Include cases where no authorized passage exists. If the candidate pool lacks a required source, a more sophisticated selection rule alone cannot fix it. Revisit ingestion, query wording, access scope and retrieval depth.

## Interview questions

### Why can high precision coexist with a bad answer?

Every selected passage may concern the question while all omit the same condition. Precision counts relevant items without requiring coverage of all evidence categories.

### Should an incomplete result trigger another search?

If a required field is missing and budget allows, issue a focused request under the same scope. Stop when evidence is unavailable or the next search repeats the same results.

### How does this differ from index recall?

Index recall compares returned IDs with exact geometric neighbors. Evidence coverage compares the returned set with the facts needed for an answer. A perfect index can still use an unsuitable representation.

## Revision

Retrieve within scope, select complementary evidence and return explicit gaps. Measure whether the whole question is answerable before judging the generated text.
