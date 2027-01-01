{"id": "rag-loading", "p": "ai", "g": "Generative AI", "title": "Loading", "level": "Beginner", "tags": ["Load source records without losing identity or provenance", "RAG"], "prerequisites": "Files, CSV parsing and stable document identity", "related": ["rag-architecture", "prompt-context"], "sources": {"LangChain · Document loader integrations": "https://docs.langchain.com/oss/python/integrations/document_loaders", "Python · CSV file reading and writing": "https://docs.python.org/3/library/csv.html"}, "date": "2027-01-01", "module": "RAG"}

## Load source records without losing identity or provenance

A loader sits between a source format and the rest of a retrieval pipeline. Its job is to turn files, rows or remote records into a consistent representation while preserving enough information to find the original. A plain text string is rarely sufficient. A later answer may need to identify a specific revision, page or table row.

## Decide the document boundary

A CSV file of course notices can represent one document per row. A handbook might require one document per section with page coordinates. A transcript may be grouped by speaker and time window. The right boundary depends on how a reader will verify a claim and how an update should replace an existing record.

Use source-defined logical IDs where available. A row number can help a human inspect the current snapshot but can change when someone sorts the spreadsheet. Keep the ID independent of its position. Record the ingestion snapshot, source name, revision, access scope and original field text. Normalize search text later so citations can still refer to the original.

## Parse the format before splitting text

A quoted CSV cell can contain a comma, a double quote or a line break. Splitting the file at every newline can create imaginary documents. Use a format-aware parser, check the header and validate every row. Decide whether a malformed row should quarantine the item or reject the batch. If a partial import becomes active without warning, an answer may look complete while missing an important exception.

```dot
"CSV bytes" -> "Decode and parse"
"Decode and parse" -> "Validate columns"
"Validate columns" -> "Stable source IDs"
"Stable source IDs" -> "Staged documents"
"Validate columns" -> "Reject malformed batch"
```

## Worked example

Load a UTF-8 snapshot containing two notices. One title includes a comma and one body occupies two physical lines. Give each logical row a document ID supplied by the source. Capture the ending physical line as an inspection aid. The loader returns a fresh batch only after validating all records.

## Implementation

Save as `rag-loading.py` and run `python rag-loading.py` with Python 3.11 or newer.

```python
import csv
import io
from dataclasses import dataclass

@dataclass(frozen=True)
class Document:
    key: str
    revision: int
    title: str
    body: str
    end_line: int

def load(data, source):
    stream = io.StringIO(data.decode("utf-8-sig"), newline="")
    rows = csv.DictReader(stream, strict=True)
    if rows.fieldnames != ["id", "rev", "title", "body"]:
        raise ValueError("invalid header")
    staged = {}
    for row in rows:
        if None in row or any(not (v or "").strip() for v in row.values()):
            raise ValueError("invalid row")
        key = source + "/" + row["id"].strip()
        rev = int(row["rev"])
        if rev < 1 or key in staged:
            raise ValueError("bad revision or duplicate")
        staged[key] = Document(key, rev, row["title"], row["body"], rows.line_num)
    return staged

snapshot = (b'id,rev,title,body\n'
            b'A,2,"Lab, OS","Bring notes.\nArrive early."\n'
            b'B,1,Quiz,Friday\n')
docs = load(snapshot, "notices")
for d in docs.values():
    print(d.key, d.revision, d.title, d.end_line)
assert len(docs) == 2 and docs["notices/A"].body.count("\n") == 1
try:
    load(snapshot + b"B,2,Quiz,Monday\n", "notices")
except ValueError as err:
    print(err)
else:
    raise AssertionError("duplicate accepted")
```

```text
notices/A 2 Lab, OS 3
notices/B 1 Quiz 4
bad revision or duplicate
```

## Reading the result

The first logical document ends on physical line three because its body spans two lines. The second ends on line four. The comma inside the quoted title stays in the title. Decoding with utf-8-sig tolerates an optional byte-order mark. Invalid sequences still raise an error so damaged text cannot silently become a different fact.

The duplicate example rejects the whole staged batch. A change feed carrying multiple revisions per ID needs a different rule, such as ordered revision handling with explicit deletion events. A snapshot and an incremental feed cannot safely share an implicit interpretation of missing rows.

## Scale the loader

For a large source, stream records into a staging table with a unique key constraint. Keep the active snapshot untouched until counts and validation checks succeed. Publish the new snapshot atomically. Store a cursor for incremental readers only after durable writes. Apply authorization at source access and carry required visibility metadata through indexing.

## Interview questions

### Why preserve a source-defined ID and a line number?

The ID maintains continuity across reordered snapshots. The line number helps locate content in the exact imported file. One does not replace the other.

### When is an empty file dangerous?

A failed upstream export can look like an intentional empty snapshot. Compare expected record counts and source status before interpreting absence as deletion.

### How would you test a PDF loader using the same principles?

Use a small known document with headings, page breaks and tables. Compare extracted text, page identity, reading order and missing regions against a human-checked reference.

## Revision

Choose a logical document unit, parse the real format, validate identity and revision and publish a complete staged snapshot with provenance.
