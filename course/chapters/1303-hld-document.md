{"id": "hld-document", "p": "system", "g": "Databases", "title": "Document", "level": "Intermediate", "tags": ["Set an explicit boundary around an editable document", "Databases"], "prerequisites": "JSON, aggregate ownership and optimistic concurrency", "related": ["hld-data-choice", "hld-client"], "sources": {"Embedded Data in Your MongoDB Schema - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/data-modeling/embedding/", "JSON Functions And Operators": "https://www.sqlite.org/json1.html", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview"}, "date": "2026-12-31"}

## Set an explicit boundary around an editable document

A course editor opens a chapter and its headings together. A reader may add thousands of comments over time. Embedding both sections and comments in the chapter makes the first read convenient but turns every new comment into a write against the same growing object. A document model works best when the embedded parts are bounded, usually read together and governed by the same ownership and update rules.

Model a chapter with an ID, owner, revision, schema version and an ordered list of sections. Each section has a stable key and a title. Restrict the draft to 50 sections and bound the encoded size separately. Store comments by chapter and creation time in their own collection. A document database can offer native nested queries and updates. This exercise uses JSON in SQLite to demonstrate the application contract.

```dot
"Chapter document" -> {"Sections" "All comments"}
"All comments" -> "Unbounded growth"
"New comment" -> "Rewrite shared object"
```

## Give concurrent edits a predictable outcome

`GET /chapters/{id}` returns the draft revision. `PUT /chapters/{id}` validates the complete proposed representation, checks authenticated ownership and writes only if the expected revision matches. A conflict returns the current version to an authorized editor for merging. `POST /chapters/{id}/comments` appends a separate record with its own retry identity. Deleting a chapter needs a rule for comments that still reference it. A tombstone can hide them immediately while cleanup proceeds.

An editor who changes a title should not overwrite another editor's newly inserted section. A single atomic document replacement protects against partial writes. The version predicate additionally protects against decisions based on obsolete reads. A schema version describes the shape of stored data. It should not increment merely because someone corrected a spelling mistake.

```dot
"Editor" -> "Validate sections"
"Validate sections" -> "Compare revision"
"Compare revision" -> "Bounded chapter"
"Reader" -> "Comment collection"
"Comment collection" -> "Page by chapter and time"
```

## Worked example

Two editors start at revision 4. The first adds a section and commits revision 5. The second edits the old title. Its conditional write affects no row. Reload the latest document, apply the title change and save revision 6. The final chapter has both changes.

With 60,000 chapters averaging 24 KB, payload storage is 1.44 GB. At 300 full reads/s the API transfers 7.2 MB/s before compression. Adding 2,000 comments of 500 bytes to a popular chapter would add 1 MB to a single aggregate. Paginating comments isolates that variable cost.

## Implementation

Save as `hld-document.py` and run `python hld-document.py` with Python 3.11 or newer.

```python
import json
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE draft(id INTEGER PRIMARY KEY,owner TEXT,rev INTEGER,body TEXT)")
seed = {"schema":1,"sections":[{"id":1,"title":"Start"}]}
db.execute("INSERT INTO draft VALUES(7,'editor',4,?)", (json.dumps(seed),))
db.commit()

def read():
    rev, body = db.execute("SELECT rev,body FROM draft WHERE id=7").fetchone()
    return rev, json.loads(body)

def save(owner, expected, doc):
    sections = doc["sections"]
    keys = [section["id"] for section in sections]
    if doc["schema"] != 1 or len(keys) > 50 or len(set(keys)) != len(keys):
        raise ValueError("invalid document")
    raw = json.dumps(doc)
    if len(raw.encode()) > 100_000:
        raise ValueError("document too large")
    with db:
        return db.execute("""UPDATE draft SET rev=rev+1,body=?
                             WHERE id=7 AND owner=? AND rev=?""",
                          (raw,owner,expected)).rowcount == 1

ra, a = read()
rb, b = read()
a["sections"].append({"id":2,"title":"Example"})
b["sections"][0]["title"] = "Intro"
print(save("editor",ra,a), save("editor",rb,b))
revision, current = read()
current["sections"][0]["title"] = b["sections"][0]["title"]
print(save("editor",revision,current))
print(read())
assert read()[0] == 6 and len(read()[1]["sections"]) == 2
assert not save("other",6,current)
```

```text
True False
True
(6, {'schema': 1, 'sections': [{'id': 1, 'title': 'Intro'}, {'id': 2, 'title': 'Example'}]})
```

## Reading the result

The first save succeeds and the stale save fails. A fresh read creates a separate in-memory copy, preventing an accidental shared-object mutation. The manual merge is safe here because different sections changed. For collisions on the same title ask the editor to choose. Production validation should also check field types, allowed fields, title lengths and permitted content.

Reading and replacing a document of b bytes costs O(b) in serialization and network transfer. Checking s keys with a set takes expected O(s). Monitor the size distribution, rewrite rate and conflicts per document. When one draft becomes hot, split edit ownership by section and introduce a separate publication snapshot so readers still see a coherent chapter.

## Interview questions

### Why not embed the author profile too?

The profile may be shared and updated independently. A reference avoids propagating mutable data to many chapters. A historical byline snapshot can still be appropriate for published versions.

### How can older documents survive a schema change?

Attach a schema version, support older shapes during rollout and upgrade them through a validated adapter. Guard migration writes by the record revision so an edit cannot be overwritten.

### When is whole-document concurrency too coarse?

Two users editing unrelated sections can repeatedly conflict on one revision. Measure conflict frequency and consider section-level revisions or a collaborative editing protocol. Revisit how cross-section invariants will be checked.

## Revision

Embed bounded data that shares a lifecycle. Separate growing relationships, validate the stored shape and condition writes on the revision actually read.
