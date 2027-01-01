{"id": "rag-architecture", "p": "ai", "g": "Generative AI", "title": "Architecture", "level": "Intermediate", "tags": ["Trace one question from source ingestion to a supported answer", "RAG"], "prerequisites": "Semantic retrieval, prompt construction and claim checking", "related": ["vec-semantic", "llm-hallucinations", "case-rag"], "sources": {"Lewis et al. · Retrieval-augmented generation": "https://arxiv.org/abs/2005.11401", "LangChain · Retrieval": "https://docs.langchain.com/oss/python/langchain/retrieval", "Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997"}, "date": "2027-01-01", "module": "RAG"}

## Trace one question from source ingestion to a supported answer

A course office changes its deadline from Monday to Thursday. A model trained months ago cannot reliably know which deadline applies. Retrieval-augmented generation (RAG) supplies information from an external collection at request time. It lets a system update knowledge by changing the collection and index while preserving the generation model. It also creates a responsibility to show which version supplied the answer.

## Build an offline path and an online path

The offline path reads authorized documents, preserves their identities and revisions, extracts text, splits it into useful passages and builds a searchable representation. Store the source location alongside each indexed record. When a document is replaced, reconcile removed passages as well as newly added ones.

The online path receives a question and an access scope. Retrieve candidate passages, optionally rerank them and pack a bounded context. A generator uses the selected passages and the question to create a response. A validation step checks source references and unsupported claims. A valid outcome can be an explicit statement that the available evidence is insufficient.

The original RAG research considered probabilistic combinations over retrieved documents. A common application design instead concatenates selected passages into an instruction. These designs share the use of retrieved information but model uncertainty differently. Simply listing several documents in a prompt does not compute a probability marginal over them.

```dot
"Versioned sources" -> "Build passage index"
"Question and course" -> "Retrieve"
"Build passage index" -> "Retrieve"
"Retrieve" -> "Construct evidence"
"Construct evidence" -> "Answer with source"
"Construct evidence" -> "Insufficient evidence"
```

## Worked example

Use a directory of course facts. At ingestion keep only the latest revision of each course and property. At query time score term overlap and verify that all requested property words occur in a single eligible record. Render a direct answer with its source ID. By keeping the generator deterministic, the example makes it easy to distinguish stale data from a retrieval failure.

## Implementation

Save as `rag-architecture.py` and run `python rag-architecture.py` with Python 3.11 or newer.

```python
import re
from dataclasses import dataclass

@dataclass(frozen=True)
class Fact:
    course: str
    field: str
    value: str
    revision: int

def build(rows):
    current = {}
    for row in rows:
        key = (row.course, row.field)
        if key not in current or row.revision > current[key].revision:
            current[key] = row
    return list(current.values())

def terms(s):
    return set(re.findall(r"[a-z]+", s.lower())) - {"what", "is", "the"}

def answer(index, course, question):
    wanted = terms(question)
    candidates = [r for r in index if r.course == course]
    ranked = sorted(candidates, key=lambda r: -len(wanted & terms(r.field)))
    matches = [r for r in ranked if wanted and wanted <= terms(r.field)]
    if len(matches) != 1:
        return "Insufficient evidence"
    hit = matches[0]
    citation = f"{course}/{hit.field}/{hit.revision}"
    return f"{hit.field} is {hit.value} [{citation}]"

rows = [Fact("OS", "lab deadline", "Monday", 1),
        Fact("DB", "lab deadline", "Friday", 3),
        Fact("OS", "lab room", "Oak", 1)]
q = "What is the lab deadline?"
print(answer(build(rows), "OS", q))
rows.append(Fact("OS", "lab deadline", "Thursday", 2))
index = build(rows)
print(answer(index, "OS", q))
print(answer(index, "OS", "exam date"))
assert answer(index, "OS", "lab") == "Insufficient evidence"
assert "Thursday" in answer(build(rows[::-1]), "OS", q)
```

```text
lab deadline is Monday [OS/lab deadline/1]
lab deadline is Thursday [OS/lab deadline/2]
Insufficient evidence
```

## Reading the result

The revised OS deadline appears after rebuilding. The DB document has a higher revision but belongs to another course and cannot replace the OS fact. An exam date is missing. The word lab alone matches two properties. Both conditions cause abstention for different reasons. A user interface could request clarification in the ambiguous case.

This small collection assumes unique revisions per logical fact and trusted course scope. The exact term rule will miss paraphrases. A learned retriever and generator can accept more varied language, but also introduce ranking and unsupported-answer errors. Preserve the explicit failure cases when replacing these components.

## Diagnose a wrong answer

First check whether the authoritative document was present and current. Next check retrieval and the final serialized context separately. Finally inspect the actual answer and its citation. A missing document calls for ingestion repair. A visible correct passage followed by an incorrect answer calls for a generation or validation change. Evaluate each stage against the same question IDs.

## Interview questions

### Why might a knowledge update still produce an old answer?

An old passage can survive reindexing or a response cache can ignore the new corpus revision. Trace the index generation and evidence IDs used by that request.

### When is ordinary lookup preferable?

For a known course and exact field, direct structured lookup is simpler and easier to verify. RAG adds value when locating and combining relevant information from unstructured sources is the hard part.

### Does a citation guarantee support?

It identifies a source. The cited revision still has to contain the relevant claim and any qualifications. Check the mapping between claim and supporting text.

## Revision

Separate ingestion, retrieval, context construction, generation and validation. Preserve scope and version through every step and make missing evidence an explicit outcome.
