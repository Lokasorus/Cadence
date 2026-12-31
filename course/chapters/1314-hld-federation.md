{"id": "hld-federation", "p": "system", "g": "Databases", "title": "Federation", "level": "Advanced", "tags": ["Join independently owned data without moving every row", "Databases"], "prerequisites": "Joins, remote calls and read consistency", "related": ["joins", "hld-shard", "hld-faults"], "sources": {"PostgreSQL · postgres_fdw": "https://www.postgresql.org/docs/current/postgres-fdw.html", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview"}, "date": "2026-12-31"}

## Join independently owned data without moving every row

A department wants a report showing active enrollments beside the current course title. The registrar owns enrollment records and the teaching team owns course metadata in a separate database. Neither wants a reporting application to write its tables. A federated query lets a coordinator access those independently managed datasets through one query interface. The data can remain at its source.

Sharding commonly splits rows of one logical dataset across owners. Federation can combine entirely different datasets with different schemas, access rules and freshness. A connector may translate supported operations into remote queries. The coordinator finishes whatever work cannot be executed at the source. Query placement determines how much data crosses the network.

```dot
"All registrar rows" -> "Coordinator"
"All catalog rows" -> "Coordinator"
"Coordinator" -> "Filter and join locally"
```

## Push down the selective work

Store `enrollment(student,course,term,status)` at the registrar and `course(id,title)` at the catalog. `GET /reports/enrollment?term=…` authorizes the department and validates term access. Count active students by course at the registrar. Retrieve only the titles for matching IDs when the connector supports it. Join the small aggregate with the catalog at the coordinator. This keeps student-level information out of the result and reduces transferred bytes.

A registrar update commits at the registrar. A catalog rename commits separately. The report can observe a combination of source versions that never existed at a single instant. If the report drives an official census, arrange a consistent export cutoff or use versioned snapshots. A convenient query syntax alone cannot provide a shared transaction across independent systems.

```dot
"Registrar" -> "Filter term and count by course"
"Filter term and count by course" -> "Small result"
"Catalog" -> "Selected titles"
"Small result" -> "Coordinator join"
"Selected titles" -> "Coordinator join"
```

## Worked example

Suppose the registrar has twenty million 100-byte rows, or 2 GB. Fetching the entire table at ten reports per minute would average about 333 MB/s. If the remote aggregate returns 2,000 groups at 32 bytes, its portion of each report is 64 KB. Catalog results and connection overhead are additional. At a peak of four simultaneous reports, remote query slots and scan CPU can still become the limiting costs.

The program uses two independent in-memory SQLite connections. One implementation moves raw rows and joins locally. The other requests a remote aggregate and looks up the corresponding titles. The row counts are measured at the application boundary. This is a local experiment in query placement, without a network or a foreign-data wrapper.

## Implementation

Save as `hld-federation.py` and run `python hld-federation.py` with Python 3.11 or newer.

```python
import sqlite3
from collections import Counter

registrar = sqlite3.connect(":memory:")
catalog = sqlite3.connect(":memory:")
registrar.execute("CREATE TABLE enrollment(student INTEGER,course INTEGER,term INTEGER,active INTEGER)")
catalog.execute("CREATE TABLE course(id INTEGER PRIMARY KEY,title TEXT)")
registrar.executemany("INSERT INTO enrollment VALUES(?,?,?,?)",
                      [(1,7,1,1),(2,7,1,1),(3,8,1,1),(4,9,2,1),(5,8,1,0)])
catalog.executemany("INSERT INTO course VALUES(?,?)", [(7,"OS"),(8,"AI"),(9,"ML")])

raw = registrar.execute("SELECT * FROM enrollment").fetchall()
all_titles = dict(catalog.execute("SELECT * FROM course"))
counts = Counter(c for _,c,t,a in raw if t == 1 and a)
expected = [(c, all_titles[c], counts[c]) for c in sorted(counts)]

groups = registrar.execute("""SELECT course,count(*) FROM enrollment
                              WHERE term=? AND active=1 GROUP BY course
                              ORDER BY course""", (1,)).fetchall()
titles = {}
if groups:
    marks = ",".join("?" for _ in groups)
    titles = dict(catalog.execute(f"SELECT * FROM course WHERE id IN ({marks})",
                                  [c for c,_ in groups]))
result = [(c,titles[c],n) for c,n in groups]
print(result)
print("transferred rows", len(raw)+len(all_titles), len(groups)+len(titles))
assert result == expected
```

```text
[(7, 'OS', 2), (8, 'AI', 1)]
transferred rows 8 4
```

## Reading the result

The report returns two groups. The raw version transfers eight rows across the two connections and the grouped version transfers four. The generated SQL interpolates only placeholder symbols. Values remain bound separately. This fixture assumes a valid course reference and one active row per student per course. A production report must surface dangling references and apply the correct counting rule.

The local join costs expected O(g) time and space for g groups plus network transfer. The registrar still does filtering and aggregation. Review its query plan and limit batch sizes for large ID sets. Use read-only credentials with minimal columns. Monitor bytes transferred, remote execution time and source revisions. A failed remote query should produce an explicit incomplete result or a labelled prior snapshot, never a plausible zero count.

## Interview questions

### When is pushdown a bad choice?

If a shared operational database is already saturated, a heavy aggregation can interfere with transactions. A reporting replica or precomputed snapshot may better isolate the workload.

### How do you verify pushdown happened?

Inspect the remote SQL or connector plan and compare rows and bytes returned with expected group counts. A filter visible in the logical query may still be evaluated locally.

### When would you materialize a combined dataset?

Frequent repeated joins, long remote scans or a requirement for reproducible as-of reporting can justify an ingestion pipeline. Define the refresh delay, deletion propagation and correction process before switching.

## Revision

Choose where each filter, aggregation and join executes. Measure transferred data and state precisely what source versions a report represents.
