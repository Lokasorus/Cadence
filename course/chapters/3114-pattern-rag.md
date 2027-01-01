{"id": "pattern-rag", "p": "ai", "g": "Agentic AI", "title": "Agentic RAG", "level": "Advanced", "tags": ["Let missing evidence determine the next retrieval", "Patterns"], "prerequisites": "Evidence retrieval, source identity and bounded decisions", "related": ["rag-agentic", "pattern-react", "project-production-rag"], "sources": {"LangGraph · Build a custom RAG agent": "https://docs.langchain.com/oss/python/langgraph/agentic-rag", "Lewis et al. · Retrieval-augmented generation": "https://arxiv.org/abs/2005.11401", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627"}, "date": "2027-01-01", "module": "Patterns"}

## Let missing evidence determine the next retrieval

A learner asks which prerequisite a course requires and when registration closes. The course overview answers the first question. The deadline appears in a separate bulletin. A system that always retrieves one passage may give an incomplete answer. A system that searches every collection on every request spends unnecessary time and may introduce conflicting facts.

Agentic retrieval-augmented generation gives a controller discretion over retrieval steps. The controller can decide which collection to consult, whether the current evidence is sufficient and when to stop. The generated answer should remain grounded in the records returned by permitted searches. More retrieval is useful only when it resolves a specific evidence gap.

## Define a coverage contract

Represent the request as required fields. An evidence record has a field name, a value, a course, an edition and a source identity. A candidate passage can mention the right course while belonging to a different year. Check those conditions before marking a field complete. When current sources disagree, preserve the conflict instead of picking the most convenient value.

The example works with pre-extracted facts so the retrieval policy can be tested independently of language generation. A real pipeline would also verify that each extracted field is supported by its quoted source. Publication authority, access and revision rules should be established by the application.

```dot
"Question fields" -> "Find missing evidence"
"Find missing evidence" -> "Choose source"
"Choose source" -> "Validate facts"
"Validate facts" -> "Update coverage"
"Update coverage" -> "Find missing evidence"
"Find missing evidence" -> "Cite or report gaps"
```

## Worked example

The catalog contains a current prerequisite and an old deadline. The bulletin contains a new deadline. The assistant must ignore the earlier edition, issue a second search for the missing field and cite the source of each value. A shorter question needs only one search. A one-call budget should produce a labeled gap.

## Implementation

Save as `pattern-rag.py` and run `python pattern-rag.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Fact:
    course: str
    year: int
    field: str
    value: str

sources = {
    "catalog": [Fact("AI", 2027, "requires", "Linear algebra"),
                Fact("AI", 2026, "closes", "May 2")],
    "bulletin": [Fact("AI", 2027, "closes", "May 9"),
                 Fact("ML", 2027, "closes", "May 1")]
}
routes = {"requires": "catalog", "closes": "bulletin"}

def run(course, year, fields, budget, corpus):
    evidence = {key: {} for key in fields}
    used = []
    while len(used) < budget:
        missing = [key for key in fields if not evidence[key]]
        pending = [routes[k] for k in missing if routes[k] not in used]
        if not pending:
            break
        source = pending[0]
        used.append(source)
        for row in corpus[source]:
            if (row.course, row.year) != (course, year):
                continue
            if row.field in evidence:
                evidence[row.field][row.value] = source
    answer = []
    for key, values in evidence.items():
        if len(values) == 1:
            value, name = next(iter(values.items()))
            answer.append(f"{key} {value} [{name}]")
        else:
            answer.append(key + (" disputed" if values else " unknown"))
    return answer, used

fields = ["requires", "closes"]
print(run("AI", 2027, fields, 2, sources))
print(run("AI", 2027, fields, 1, sources))
assert run("AI", 2027, ["requires"], 2, sources)[1] == ["catalog"]
conflict = dict(sources, bulletin=sources["bulletin"] + [Fact("AI", 2027, "closes", "May 8")])
assert run("AI", 2027, fields, 2, conflict)[0][-1] == "closes disputed"
```

```text
(['requires Linear algebra [catalog]', 'closes May 9 [bulletin]'], ['catalog', 'bulletin'])
(['requires Linear algebra [catalog]', 'closes unknown'], ['catalog'])
```

## Reading the result

The first search establishes the prerequisite and rejects the previous year's date. The second search keeps the AI deadline and rejects the ML date. The shorter run publishes the verified prerequisite alongside an explicit unknown deadline. Two contradictory bulletin entries produce a dispute. The controller never revisits an exhausted source.

This policy accepts any matching current fact in the collections it searches. It detects disagreements among retrieved evidence only. It can miss a conflict in a source it never consulted. For a critical field, require a named authoritative collection or corroboration from two independent sources. That increases cost and changes the stopping condition.

## Evaluate the retrieval policy

Measure correct field coverage, unsupported answers, unnecessary searches and requests that exhausted the budget. Compare with a single retrieval and a fixed two-source baseline. Include outdated editions, wrong course names and genuinely missing records. A lower call count is valuable only if the resulting answer still satisfies the evidence requirement.

## Interview questions

### Why use required fields instead of a generic relevance score?

A relevant overview may leave one essential part of the question unanswered. Explicit coverage reveals what remains to be retrieved.

### What prevents endless query reformulation?

Set a search budget and record previously attempted source and query combinations. Stop when no eligible new evidence path remains.

### Can a generator fill an unknown deadline from its own knowledge?

A course deadline changes by edition. Without current supporting evidence the answer should identify the gap and direct the learner to the appropriate source.

## Revision

Use evidence gaps to guide retrieval. Check scope and edition, retain citations and stop with a clear distinction between supported, missing and disputed fields.
