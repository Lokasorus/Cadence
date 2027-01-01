{"id": "project-production-rag", "p": "ai", "g": "Generative AI", "title": "Production RAG", "level": "Advanced", "tags": ["Keep a cited answer correct across a document change", "Projects"], "prerequisites": "Retrieval, source versions, access control and caching", "related": ["rag-production", "project-knowledge", "ai-semcache"], "sources": {"Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627", "NIST · Privacy Framework": "https://www.nist.gov/privacy-framework"}, "date": "2027-01-01", "module": "Projects"}

## Keep a cited answer correct across a document change

A student asks when the library closes. The retriever finds 18:00, but a librarian posts a correction while a model is drafting the answer. The final text can be perfectly supported by a passage that is already obsolete. A practical retrieval service must decide how fresh its answer promises to be.

Choose a precise guarantee for the exercise. An answer must be supported by a document the reader may see at the final validation point. A content or permission change while an answer is being prepared invalidates the attempt. Allow one restart with fresh evidence. If another change occurs, stop and ask the reader to retry. This puts a bound on repeated generation.

## Treat cached answers as derived data

A cache key depends on the user scope, the normalized question, the knowledge revision and the answer policy. The demonstration uses one global generation counter for all document and membership changes. It is simple to reason about and causes broad invalidation. A larger library can keep separate collection and entitlement versions, but must account for new documents that could change the best result.

Search only the accessible collection. Carry a source identifier and exact sentence through generation. A proposed answer must cite an eligible result and reproduce its evidence. This extractive policy handles short factual rules well. For a paraphrasing system, one needs an additional check that every claim follows from the cited passages.

```dot
"Question and scope" -> "Read revision"
"Read revision" -> "Cache or retrieval"
"Cache or retrieval" -> "Check quotation"
"Check quotation" -> "Confirm revision"
"Confirm revision" -> "Same · cite"
"Confirm revision" -> "Changed · retry once"
"Changed · retry once" -> "Read revision"
```

## Worked example

Simulate a publication between retrieval and rendering by supplying a callback. The second attempt should return an updated time, and the next identical request should use the cache. Then remove access, repeat the query and verify that the old cached answer cannot be returned. Finally inject a deliberately unsupported time.

## Implementation

Save as `project-production-rag.py` and run `python project-production-rag.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Document:
    key: str
    topic: str
    sentence: str

class Library:
    def __init__(self):
        self.version = 0
        self.docs = {}
        self.members = set()
        self.cache = {}

    def publish(self, document):
        self.docs[document.key] = document
        self.changed()

    def changed(self):
        self.version += 1
        self.cache.clear()

    def access(self, members):
        self.members = set(members)
        self.changed()

    def ask(self, user, query, generate):
        topic = " ".join(query.lower().split())
        for attempt in range(2):
            rev = self.version
            if user not in self.members:
                return "Unavailable"
            key = (user, topic, rev, "quote-v1")
            if key in self.cache:
                return "cached " + self.cache[key]
            hits = [d for d in self.docs.values() if d.topic == topic]
            if len(hits) != 1:
                return "Need one source"
            doc = hits[0]
            cite, quote = generate(doc)
            if rev != self.version:
                continue
            if (cite, quote) != (doc.key, doc.sentence):
                return "Unsupported"
            answer = f"{quote} [{cite} snapshot {rev}]"
            self.cache[key] = answer
            return answer
        return "Retry later"

lib = Library()
lib.access({"A"})
lib.publish(Document("hours", "library", "Closes at 18:00."))

def correct_during_generation(doc):
    if lib.version == 2:
        lib.publish(Document("hours", "library", "Closes at 19:00."))
    return doc.key, doc.sentence

reply = lib.ask("A", "Library", correct_during_generation)
assert "19:00" in reply and "18:00" not in reply
print(reply)
print(lib.ask("A", " library ", correct_during_generation))
lib.access(set())
print(lib.ask("A", "library", correct_during_generation))
lib.access({"A"})
print(lib.ask("A", "library", lambda d: (d.key, "Open all night.")))

def churn(doc):
    lib.publish(doc)
    return doc.key, doc.sentence

assert lib.ask("A", "library", churn) == "Retry later"
```

```text
Closes at 19:00. [hours snapshot 3]
cached Closes at 19:00. [hours snapshot 3]
Unavailable
Unsupported
```

## Reading the result

The initial access grant and document publication advance the counter to two. The callback replaces the document and increments it to three. The first quote matches the old object, but the revision check discards it. The second pass returns the corrected evidence. Once the reader loses access the service returns a generic response, even for a previously successful question.

This single-threaded program models controlled interleavings. In a concurrent service, perform the final check and cache publication atomically against authoritative state. A version read from a lagging replica could approve a stale answer. Client delivery still takes time after validation. Show a revision or timestamp when later changes matter and authorize the citation again when it is opened.

## Measure production behavior

Collect the rates of empty retrieval, unsupported proposals, retries, stale rejections and cache hits. A spike in restarts can mean a shared generation counter is too coarse. Compare response latency and evidence quality on edits and revocations as well as on steady traffic. Bound cache size and avoid storing sensitive query text without a retention plan.

## Interview questions

### Why validate even an exact quotation?

The evidence may have been revised or become inaccessible after it was retrieved. Text matching alone cannot establish freshness or access.

### Would a per-document revision always suffice?

A newly published competing source might change the correct result without touching the cited document. Track the collection or query dependency as well.

### What if a model streams immediately to the client?

The reader could see text before the last check. Buffer sensitive answers until validation, or provide a clearly scoped snapshot with a policy appropriate to the data.

## Revision

Define the freshness guarantee, validate evidence and permissions at publication, and bound retries when documents change repeatedly.
