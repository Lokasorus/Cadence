{"id": "case-search", "p": "system", "g": "Case studies", "title": "Search engine", "level": "Advanced", "tags": ["Rank documents without scanning the entire collection", "Case studies"], "prerequisites": "Inverted indexes, logarithms and top-k selection", "related": ["hld-cqrs", "hld-shard", "hld-invalidation"], "sources": {"Elasticsearch · Full-text search": "https://www.elastic.co/docs/solutions/search/full-text", "Donne Martin · System Design Primer": "https://github.com/donnemartin/system-design-primer"}, "date": "2027-01-01"}

## Rank documents without scanning the entire collection

A course portal holds notes, lecture titles and assignments. Searching for cache eviction should favor a short technical note covering both ideas over a long catalog mentioning cache once. Scanning every document for each search is slow and treats frequent boilerplate words as if they were equally informative.

This hypothetical search engine uses a small inverted index and BM25 scoring. It covers lexical retrieval, ordered results, index freshness and access control. Crawling, semantic embeddings and generated answers belong to other chapters. A lexical system offers a directly inspectable explanation of why a document matched, especially for exact technical terms.

```dot
"Query" -> "Read every document"
"Read every document" -> "Tokenize everything"
"Tokenize everything" -> "Sort all matches"
```

## Move text analysis to the indexing path

`PUT /documents/D` stores a version and emits an indexing event. An analyzer normalizes text and divides it into tokens. Store `posting(term,document,frequency)`, the document length and collection statistics. Positions support phrase queries when needed. Build immutable segments and publish a searchable generation. A document deletion needs a visibility marker until older segments are merged away.

`GET /search?q=...` applies compatible query analysis and fetches only relevant posting lists. Common words occur in many documents and provide less evidence. A term repeated ten times in one document gives diminishing additional evidence. BM25 combines inverse document frequency, saturating term frequency and normalization by document length. For the variant below, N counts all indexed documents, d is the number containing the term, f is its count in a particular document and L is that document's length.

```math
\operatorname{IDF}=\ln\left(1+\frac{N-d+0.5}{d+0.5}\right)
```

```math
s=\operatorname{IDF}\frac{f(k_1+1)}{f+k_1(1-b+bL/\bar L)}
```

Sum contributions across distinct query terms. Filter unauthorized results before returning titles or snippets. Production multi-tenant search may require separate indexes or permission-aware statistics so private content cannot affect exposed counts.

```dot
"Document changes" -> "Analyze and index"
"Analyze and index" -> "Term postings"
"Query analyzer" -> "Term postings"
"Term postings" -> "Score permitted matches"
"Score permitted matches" -> "Top results"
```

## Worked example

For four documents, a term present in two has inverse document frequency about 0.693. A term present in just one scores about 1.204 before frequency and length adjustments. With average length, f = 1 and k1 = 1.2, the frequency fraction is one. At f = 2 it becomes 4.4 divided by 3.2, or 1.375. Repetition helps without doubling the score.

Ten million documents with 150 distinct terms each yield 1.5 billion postings. At eight bytes each that is 12 GB before dictionaries, positions and replicas. At 3,000 peak searches/s and 5 KB of results per query, outgoing traffic is 15 MB/s. Internal posting reads can dominate that payload.

## Implementation

Save as `case-search.py` and run `python case-search.py` with Python 3.11 or newer.

```python
from collections import Counter, defaultdict
from heapq import nlargest
from math import log
import re

texts = {"A": "cache eviction", "B": "cache cache design basics",
         "C": "eviction policy", "D": "distributed systems notes"}
postings, lengths = defaultdict(dict), {}
def analyze(text):
    return re.findall(r"[a-z0-9]+", text.lower())

for key, text in texts.items():
    terms = analyze(text)
    lengths[key] = len(terms)
    for term, count in Counter(terms).items():
        postings[term][key] = count

def search(query, allowed, limit=3):
    n = len(lengths)
    average = sum(lengths.values()) / n
    scores = defaultdict(float)
    for term in sorted(set(analyze(query))):
        rows = postings.get(term, {})
        idf = log(1 + (n - len(rows) + 0.5) / (len(rows) + 0.5))
        for key, count in rows.items():
            if key in allowed:
                norm = 1.2 * (0.25 + 0.75 * lengths[key] / average)
                scores[key] += idf * count * 2.2 / (count + norm)
    return [(round(value, 3), key) for value, key in
            nlargest(limit, ((value, key) for key, value in scores.items()))]

result = search("Cache eviction", set(texts))
print(result)
assert result[0][1] == "A"
assert search("absent", set(texts)) == []
print(search("cache eviction", {"B", "C"}))
```

```text
[(1.56, 'A'), (0.845, 'B'), (0.78, 'C')]
[(0.845, 'B'), (0.78, 'C')]
```

## Reading the result

A receives two term contributions. B's repeated cache competes with C's shorter treatment of eviction. The second result excludes A even though its score was highest. The fixture recomputes average length for clarity. Store it per generation to avoid that full scan. With P visited postings and M matched documents, scoring and bounded selection then cost approximately O(P + M log k).

Track indexing delay, empty results, ranking relevance on judged queries and latency for very common terms. Shards can return local top candidates to a coordinator, but incomparable shard-local statistics can distort ordering. Semantic retrieval can recover paraphrases that share no terms.

## Interview questions

### Why store term positions as well as counts?

Counts cannot distinguish adjacent words from terms occurring pages apart. Positions let a phrase query verify order and distance.

### Why can adding a document change existing scores?

Collection size, document frequencies and average length change. A stable search snapshot keeps those statistics consistent during pagination.

### How would you evaluate a ranking change?

Compare the same held-out queries with human relevance judgments using a ranked metric such as NDCG at ten, then examine latency and regressions for rare queries.

## Revision

Index once, retrieve posting lists and score matching documents with bounded frequency and length effects. Evaluate relevance, freshness and access together.
