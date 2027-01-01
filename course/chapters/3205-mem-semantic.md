{"id": "mem-semantic", "p": "ai", "g": "Agentic AI", "title": "Semantic", "level": "Intermediate", "tags": ["Store a fact with its scope and supporting evidence", "Memory"], "prerequisites": "Fact extraction, entity identity and versioning", "related": ["mem-episodic", "mem-long", "project-knowledge"], "sources": {"LangChain · Memory overview": "https://docs.langchain.com/oss/python/concepts/memory", "LangChain · Long-term memory": "https://docs.langchain.com/oss/python/langchain/long-term-memory", "Park et al. · Generative Agents": "https://arxiv.org/abs/2304.03442"}, "date": "2027-01-01", "module": "Memory"}

## Store a fact with its scope and supporting evidence

A tutor learns that the algorithms lab takes place in Cedar Hall. The observation came from a particular announcement, but a later question asks only where the lab meets. Semantic memory represents the reusable fact independently of the entire episode in which it was learned. The fact still needs a link to its evidence.

The word semantic also appears in semantic search. These concepts are related but independent. A database can store facts as exact subject, relation and value records without any embeddings. A vector index can retrieve an episode or a procedure without turning either into a verified fact. Decide what the record means before deciding how to retrieve it.

## Scope facts that can change

A room assignment applies to a course offering during a particular interval. Using only the course name as a key would mix terms or campuses. Give each subject a stable identifier and store the relation separately. A record may also need a validity interval and the authority that supplied it.

When two current sources disagree, repeating the most frequent string can reward duplicated copies of the same announcement. Collect distinct values and their source identities. A verified correction may explicitly supersede an older record. Without that information, a visible conflict is safer than silently selecting an arbitrary source.

```dot
"Source assertion" -> "Subject and relation"
"Subject and relation" -> "Filter by term and day"
"Filter by term and day" -> "Group by value"
"Group by value" -> "Supported fact"
"Group by value" -> "No evidence"
"Group by value" -> "Conflict for review"
```

## Worked example

The same lab moves from Cedar to Pine on day fifteen. Two sources confirm Pine, but a conflicting board notice lists Elm between days twenty and twenty-two. Use half-open intervals so a record ending on day fifteen no longer applies that day. Check the boundary and the conflict.

## Implementation

Save as `mem-semantic.py` and run `python mem-semantic.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Fact:
    subject: str
    relation: str
    value: str
    first: int
    end: int
    source: str

rows = [
    Fact("algo-spring", "room", "Cedar", 1, 15, "notice-1"),
    Fact("algo-spring", "room", "Pine", 15, 31, "notice-2"),
    Fact("algo-spring", "room", "Pine", 15, 31, "department"),
    Fact("algo-spring", "room", "Elm", 20, 23, "board"),
    Fact("algo-fall", "room", "Birch", 1, 31, "fall-guide")
]

def resolve(subject, relation, day):
    evidence = {}
    for fact in rows:
        if (fact.subject, fact.relation) != (subject, relation):
            continue
        if fact.first <= day < fact.end:
            evidence.setdefault(fact.value, set()).add(fact.source)
    if not evidence:
        return "unknown", []
    if len(evidence) > 1:
        return "disputed", sorted(evidence)
    value, sources = next(iter(evidence.items()))
    return value, sorted(sources)

for day in [14, 15, 21, 23, 31]:
    print(day, resolve("algo-spring", "room", day))
assert resolve("algo-fall", "room", 15)[0] == "Birch"
assert resolve("algo-spring", "instructor", 15)[0] == "unknown"
```

```text
14 ('Cedar', ['notice-1'])
15 ('Pine', ['department', 'notice-2'])
21 ('disputed', ['Elm', 'Pine'])
23 ('Pine', ['department', 'notice-2'])
31 ('unknown', [])
```

## Reading the result

Cedar applies through day fourteen. On day fifteen only Pine has support and both confirming sources appear in the output. Day twenty-one has two distinct room values, so the answer is disputed. The two Pine references do not erase the Elm conflict. Once the board interval ends, the consistent result returns. Day thirty-one lies outside all spring records.

The program scans every assertion, with storage for the distinct supporting sources. An index on subject and relation can narrow the candidates before time filtering. For historical questions, distinguish when the fact was valid from when the system learned it. A correction received today can describe an event that occurred last week.

## Keep extracted facts accountable

When a model proposes a fact from a document, preserve the passage, source revision and relevant qualifiers. Check the entity match and whether the text states a fact, possibility or exception. If a source is withdrawn, remove its support and recompute any derived answer that relied on it.

## Interview questions

### Why store a relation independently of its value?

A query can ask for the room without knowing its name. The relation identifies which property to retrieve and which competing values might conflict.

### Can vector similarity resolve two incompatible facts?

Similarity can find related assertions. It cannot determine which source is authoritative or whether one assertion has expired. That requires additional evidence and policy.

### How should an assistant answer a disputed question?

State the disagreement, show the relevant sources where permitted and seek a current authoritative record before making a confident recommendation.

## Revision

Separate reusable facts from their originating episodes. Keep precise subject identity, validity and source support so changes and contradictions remain visible.
