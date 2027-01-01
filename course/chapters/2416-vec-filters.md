{"id": "vec-filters", "p": "ai", "g": "Generative AI", "title": "Metadata filters", "level": "Intermediate", "tags": ["Define the eligible population before asking for nearest neighbors", "Vector search"], "prerequisites": "Top-k selection, set intersections and typed metadata", "related": ["vec-qdrant", "vec-knn", "vec-pgvector"], "sources": {"Qdrant · Filtering": "https://qdrant.tech/documentation/concepts/filtering/", "Qdrant · Search": "https://qdrant.tech/documentation/concepts/search/", "pgvector · Vector search for PostgreSQL": "https://github.com/pgvector/pgvector"}, "date": "2027-01-01", "module": "Vector search"}

## Define the eligible population before asking for nearest neighbors

A private course contains five study notes. A shared index contains thousands from other courses. A query for the top three notes in the private course is a nearest-neighbor problem over a restricted population. Taking three records from the entire index and removing unrelated items answers a different question.

Model each record as a vector plus typed fields such as course, visibility, version and publication date. Derive the permitted course set from trusted session state. A user-selected difficulty or date range may narrow that set. It must not override the mandatory restriction. Decide whether missing fields mean unknown, ineligible or default before writing a filter.

## Compare the query plans

With prefiltering, evaluate the predicate and search the eligible set. For an exact scan this is straightforward. With postfiltering, obtain an unrestricted candidate set and discard nonmatching items. Overfetching can improve the fill rate but there is no small universal multiplier. An approximate index may combine a payload index with traversal or use an exact scan for a small eligible set.

If each independent candidate qualifies with probability s, the expected number of matches in m draws is ms. For a one percent filter, a thousand draws yield ten matches on average under that assumption. This is neither a guarantee nor an independence model for real ranked data. Similarity can correlate strongly with metadata.

```dot
"Global ranked IDs" -> "Take first two"
"Take first two" -> "Filter leaves zero"
"Eligible course IDs" -> "Rank matching rows"
"Rank matching rows" -> "Return two allowed notes"
```

## Worked example

Construct a ranking where the first three items belong to another course or are drafts. The fourth and fifth are the correct published items. A sixth lacks the published field entirely. Apply a trusted course restriction and an optional level restriction. Inspect what a postfilter loses at several candidate depths. Scores are fixed to isolate selection order.

## Implementation

Save as `vec-filters.py` and run `python vec-filters.py` with Python 3.11 or newer.

```python
rows = [
    {"id": "a", "course": "DB", "published": True, "score": .99},
    {"id": "b", "course": "OS", "published": False, "score": .98},
    {"id": "c", "course": "DB", "published": True, "score": .97},
    {"id": "d", "course": "OS", "published": True, "level": 1, "score": .93},
    {"id": "e", "course": "OS", "published": True, "level": 2, "score": .91},
    {"id": "f", "course": "OS", "score": .89}]

def eligible(row, allowed, level=None):
    return (row.get("course") in allowed and row.get("published") is True
            and (level is None or row.get("level") == level))

def rank(records):
    return sorted(records, key=lambda r: (-r["score"], r["id"]))

allowed = {"OS"}
def query(limit, level=None):
    subset = [r for r in rows if eligible(r, allowed, level)]
    return [r["id"] for r in rank(subset)[:limit]]

for depth in (2, 4, 6):
    survivors = [r["id"] for r in rank(rows)[:depth] if eligible(r, allowed)]
    print(depth, survivors[:2])
print("eligible first", query(2))
assert query(2) == ["d", "e"] and query(2, 1) == ["d"]
assert not eligible(rows[-1], allowed)
assert not any(eligible(r, set()) for r in rows)
```

```text
2 []
4 ['d']
6 ['d', 'e']
eligible first ['d', 'e']
```

## Reading the result

A depth of two finds no eligible item. Doubling it finds just one. The exact filtered reference returns both. Requiring a literal Boolean true excludes the missing publication flag. If the allowed course set is empty, the result is empty even when optional filters are absent. The global ranking exists only inside this synthetic comparison. A client should receive authorized results only.

## Production tests

Measure recall against an exact eligible baseline. Stratify by the fraction of records passing the predicate, the number of distinct field values and any correlation with vector similarity. Include recently revoked access, empty populations and version changes in the test suite. Compare latency for broad and narrow restrictions.

A response cache must incorporate the effective access scope and filter values, and react to changes in permissions. A direct fetch by ID needs its own authorization check. A search predicate alone cannot protect every other data path.

## Interview questions

### Can overfetching guarantee k qualifying records?

Only with enough information about where eligible records occur or by exhausting the relevant collection. If fewer than k qualify, returning fewer is correct.

### Why index metadata fields?

An index can identify a small eligible set without examining every payload. Its usefulness depends on field type, selectivity and the database's available search plans.

### How can a valid filter still yield poor recall?

An approximate traversal can miss eligible neighbors or stop before collecting enough of them. Compare to exact filtered results and adjust traversal or partition strategy.

## Revision

Write the eligible-set predicate first, test missing fields and empty scopes, and measure both relevance and result count across filter selectivities.
