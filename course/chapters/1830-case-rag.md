{"id": "case-rag", "p": "system", "g": "Case studies", "title": "Large-scale RAG", "level": "Advanced", "tags": ["Answer from a corpus that changes while the model is responding", "Case studies"], "prerequisites": "Search indexes, authorization, versioned data and model inference", "related": ["case-search", "case-assistant", "cosine"], "sources": {"Lewis et al. · Retrieval-Augmented Generation": "https://arxiv.org/abs/2005.11401", "pgvector · Similarity search for PostgreSQL": "https://github.com/pgvector/pgvector", "OWASP · Authorization": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Answer from a corpus that changes while the model is responding

A student asks when project proposals are due. A public handbook says Friday, a recently issued correction says Monday and a private staff document discusses another deadline. A model may generate a fluent answer from any of these. The design requirement is an answer supported by current material that the student may actually read, with a useful refusal when that evidence is missing.

Retrieval-augmented generation supplies selected external evidence to a generator at request time. The original RAG paper studies retrieval and generation together. This hypothetical large-scale service adds document lifecycle, authorization, evaluation and serving constraints. It covers a text collection with revisioned passages and a fixed input budget. It does not assume that retrieving a document guarantees faithful generation.

```dot
"Question" -> "Search all versions"
"Search all versions" -> "Obsolete and private text"
"Obsolete and private text" -> "Fluent unsupported answer"
```

## Maintain a publication boundary and a response boundary

`POST /sources` accepts authorized documents. Extract text, preserve heading and page references, split at useful boundaries and assign `chunk(source,revision,offset,text,policy,embeddingVersion)`. Stage lexical postings and vectors before advancing the active revision. Publish a manifest that identifies compatible indexes, and keep tombstones for removed sources. A partial reindex should never make a deleted revision current again.

`POST /answers` resolves the user and workspace. Restrict candidate retrieval to authorized collections and active revisions. Combine lexical and embedding candidates, deduplicate and rerank. Verify access again before placing text in the model context. Treat retrieved content as untrusted data. Truncate or exclude oversized passages without losing their source identifiers. Leave room for instructions, the question and generated output.

Ask for supported statements with citations. Validate that cited IDs came from the selected context and check the evidence actually supports each statement. Recheck current visibility and revision before releasing the answer. For high-sensitivity content, buffer output through validation rather than streaming unchecked tokens. `GET /answers/{id}` must also enforce access. Keep cached results scoped to compatible policy and corpus versions.

```dot
"Versioned ingestion" -> "Lexical and vector indexes"
"Scoped question" -> "Candidate retrieval"
"Lexical and vector indexes" -> "Candidate retrieval"
"Candidate retrieval" -> "Filter and pack evidence"
"Filter and pack evidence" -> "Generate with references"
"Generate with references" -> "Verify or abstain"
```

## Worked example

At 50 million chunks and 768 float32 values each, raw embeddings occupy 153.6 GB before indexes. At 200 requests/s peak and 40 candidate passages averaging 1 KB, candidate text traffic reaches 8 MB/s. Passing 2,000 evidence tokens per request consumes 400,000 input tokens/s before instructions. Packing from 40 candidates into four useful passages can matter more to latency than increasing retrieval breadth again.

This program uses lexical retrieval and an extractive answerer over local text. It tests lifecycle and evidence checks without a hosted model. The word budget illustrates packing, while a deployed system must count tokens with the generator's tokenizer. Exact extraction gives a testable citation rule but does not validate paraphrased answers.

## Implementation

Save as `case-rag.py` and run `python case-rag.py` with Python 3.11 or newer.

```python
import re
from dataclasses import dataclass

@dataclass(frozen=True)
class Chunk:
    source: str
    rev: int
    audience: str
    text: str

rows = [Chunk("guide", 1, "students", "Project proposals are due Friday."),
        Chunk("guide", 2, "students", "Project proposals are due Monday."),
        Chunk("memo", 1, "staff", "Project proposals are due Wednesday."),
        Chunk("rooms", 1, "students", "Library opens early.")]
active = {"guide": 2, "memo": 1, "rooms": 1}

def words(text):
    return re.findall("[a-z]+", text.lower())

def visible(chunk, role):
    return chunk.audience == role and active.get(chunk.source) == chunk.rev

def retrieve(question, role, budget):
    query = set(words(question))
    scored = []
    for row in rows:
        if visible(row, role):
            matched = len(query.intersection(words(row.text)))
            if matched >= 2:
                scored.append((matched, row))
    context = {}
    for _, row in sorted(scored, key=lambda item: -item[0]):
        cost = len(words(row.text))
        if cost <= budget:
            context[(row.source, row.rev)] = row
            budget -= cost
    return context

def release(context, citation, quote, role):
    row = context.get(citation)
    if not row or not visible(row, role) or quote != row.text:
        return "insufficient evidence"
    return f"{quote} [{row.source} v{row.rev}]"

ctx = retrieve("When are project proposals due?", "students", 8)
assert list(ctx) == [("guide", 2)]
cite, row = next(iter(ctx.items()))
print(release(ctx, cite, row.text, "students"))
assert release(ctx, ("memo", 1), row.text, "students") == "insufficient evidence"
active["guide"] = 3
print(release(ctx, cite, row.text, "students"))
assert not retrieve("Which bus?", "students", 8)
```

```text
Project proposals are due Monday. [guide v2]
insufficient evidence
```

## Reading the result

The old Friday answer and private Wednesday answer are absent from context. Only Monday can be cited. When the active revision changes during the request, release declines to use stale evidence. This scan is linear in corpus text plus sorting of matches. At scale use permission-aware postings, approximate vector retrieval and a bounded reranker.

Evaluate authorized recall at k, answer support, citation accuracy, missing-evidence refusal and latency by stage. Keep a held-out set with changed, removed and restricted documents. Measure cost per supported answer. A direct structured lookup is preferable when one authoritative field contains the answer.

## Interview questions

### Why apply permissions before generation as well as at release?

Restricted text can influence generated wording even when its citation is hidden. Keep it outside context and recheck for changes before delivery.

### Does a citation prove a claim is correct?

A valid reference can point to unrelated material. Check the relationship between each claim and its evidence, and evaluate failures on real examples.

### How can two embedding versions coexist during migration?

Build a separate index and query encoder for the new version, compare on the same evaluation set and switch a compatible manifest atomically. Retain a rollback path.

## Revision

Publish coherent index versions, retrieve within permission boundaries, budget evidence and validate support before releasing an answer.
