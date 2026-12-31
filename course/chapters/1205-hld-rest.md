{"id": "hld-rest", "p": "system", "g": "Communication", "title": "REST", "level": "Intermediate", "tags": ["Keep a catalog page stable while new courses arrive", "Communication"], "prerequisites": "HTTP methods, resource identifiers and pagination", "related": ["hld-http", "hld-client"], "sources": {"Fielding Dissertation: CHAPTER 5: Representational State Transfer (REST)": "https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "IETF · RFC9111": "https://www.rfc-editor.org/rfc/rfc9111.html"}, "date": "2026-12-31"}

## Keep a catalog page stable while new courses arrive

A student opens the newest two courses, then requests page two. An editor has published another course in between. With offset pagination the formerly second course now occupies the first position on the second page. A duplicate is visible even though neither the database nor the network failed. Designing a resource includes defining how clients navigate its changing representations.

REST is an architectural style. Client and server responsibilities are separated. Each request supplies the context required for handling it. Responses indicate cacheability. A uniform interface identifies resources, exchanges representations, uses self-descriptive messages and exposes available transitions through links. Layers can mediate requests. Code on demand is an optional constraint. A JSON endpoint alone establishes very little about these properties.

## Give the collection a stable order

Store `course(id,published,title,visibility)`. For this case, publication times are immutable and larger IDs win ties. `GET /courses` returns items and a next link. `GET /courses/{id}` returns the selected public representation and an entity tag. An editor can submit a conditional PUT. Resource state is durable. No application process must remember a particular visitor's last page.

```dot
"First page A B" -> "Insert newer X"
"Insert newer X" -> "Offset two"
"Offset two" -> "Second page B C"
```

Use the final item's pair of publication time and ID as an exclusive boundary. Select visible rows whose pair is strictly less than the boundary, ordered by both fields descending. Limit the query to the page size plus one to detect whether another page exists. The response supplies the next URL, so the client need not generate its own continuation parameters. Reapply authorization and filters on every request.

```dot
"GET courses" -> "Replica A"
"Replica A" -> "Items and next link"
"Items and next link" -> "Replica B"
"Replica B" -> "Index below last pair"
"Index below last pair" -> "Next items"
```

## Worked example

Insert courses 4, 3, 2 and 1. Courses 3 and 2 share a publication time. The first page ends at (20,3). Insert course 5 above the old first page. An offset skips 5 and 4, returning 3 again. The pair boundary includes 2 at the same time and then 1. A boundary using only time would lose 2.

At 400 requests/s, 20 items and 500 bytes per summary, peak response payload is 4 MB/s. A million summaries occupy about 500 MB before indexes. Cache public pages according to their change rate. Private queries require a separate cache policy.

## Implementation

Save as `hld-rest.py` and run `python hld-rest.py` with Python 3.11 or newer.

```python
import sqlite3
from urllib.parse import urlencode, urlsplit, parse_qs

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE course(id INTEGER PRIMARY KEY,published INTEGER,title TEXT,visible INTEGER);
CREATE INDEX listing ON course(visible,published DESC,id DESC);
INSERT INTO course VALUES(4,30,'AI',1),(3,20,'OS',1),(2,20,'DB',1),
                         (1,10,'ML',1),(8,40,'Draft',0);
""")

def page(url):
    params = parse_qs(urlsplit(url).query)
    sql = "SELECT published,id FROM course WHERE visible=1"
    values = ()
    if "time" in params:
        values = (int(params["time"][0]), int(params["id"][0]))
        sql += " AND (published,id) < (?,?)"
    rows = db.execute(sql+" ORDER BY published DESC,id DESC LIMIT 3", values).fetchall()
    link = None
    if len(rows) > 2:
        t, key = rows[1]
        link = "/courses?" + urlencode({"time":t, "id":key})
    return [row[1] for row in rows[:2]], link

first, link = page("/courses")
db.execute("INSERT INTO course VALUES(5,50,'New',1)")
second, end = page(link)
print(first, link)
print(second, end)
assert first + second == [4,3,2,1] and end is None
```

```text
[4, 3] /courses?time=20&id=3
[2, 1] None
```

## Reading the result

The link alone carries the collection boundary. The code models a trusted link producer and consumer. A real endpoint validates parameter shape and numeric bounds, binds the cursor to its sort and filter rules, and never treats a cursor as an authorization grant. An appropriate ordered index permits a seek plus a page scan, roughly O(log n + k) for k matching rows. Large offsets may require walking all skipped entries.

This is a live view. Deletion, changed visibility or edits to the sort key can still change later pages. Use a versioned snapshot for an exact export. Monitor query plans, empty continuation pages and invalid cursors. Route retried GET requests to another healthy replica while preserving any required snapshot.

## Interview questions

### Does statelessness forbid storing courses?

The server stores resource state. Each incoming request must carry the interaction context it needs, such as identity, selection and continuation. A previous request to a particular worker should not be required.

### Why include the ID alongside publication time?

Timestamps can tie. The unique second field gives a total order and makes the exclusive comparison precise at a page boundary.

### When is offset pagination a reasonable choice?

Small stable collections or interfaces that need direct page jumps can benefit from its simplicity. Measure deep query cost and decide how much movement users tolerate during edits.

## Revision

Expose the collection order and continuation through the representation. Use a complete ordered key and distinguish a live page from a frozen snapshot.
