{"id": "mcp-implementation", "p": "ai", "g": "Agentic AI", "title": "Server implementation", "level": "Advanced", "tags": ["Expose a bounded catalogue query as a server tool", "MCP"], "prerequisites": "SQLite queries, typed outputs and MCP tools", "related": ["mcp-servers", "mcp-tools", "mcp-http"], "sources": {"MCP · Build a server": "https://modelcontextprotocol.io/docs/develop/build-server", "MCP Python SDK · Servers and clients": "https://modelcontextprotocol.github.io/python-sdk/", "MCP · Tools, July 2026": "https://modelcontextprotocol.io/specification/2026-07-28/server/tools", "MCP · Python SDK 2.4.1": "https://pypi.org/project/mcp/2.4.1/"}, "date": "2027-01-01", "module": "MCP"}

## Expose a bounded catalogue query as a server tool

A course catalogue can grow to thousands of titles while a tutor needs only the next few. Sending every row into the model consumes context and increases the chance that it quotes an unrelated title. Give the server a narrow operation that returns one page with an explicit continuation point. The tool owns ordering, limits and projection. The caller supplies a position.

Separate the public contract from the storage contract. The database can carry private notes and internal indexes. Only published identifiers and titles belong in the response model. A typed result lets the SDK describe the output and gives downstream clients a stable shape even when a migration adds columns.

## Keyset pagination

Choose an immutable unique key and specify ascending order. A request after 10 means strictly greater than 10. Fetch one extra record to answer whether another page exists. Return the last visible key as the continuation, keeping the extra row for the next request. This is application pagination inside a tool result. MCP also defines pagination for enumerating capabilities, which has a separate lifecycle.

An immutable snapshot makes page boundaries easy to reason about. On a changing catalogue a new row with an earlier key can be missed. If the user needs a consistent export, include a snapshot version in a server-validated cursor and expire it when the snapshot is released.

```dot
"after = 0" -> "ordered SQLite query"
"ordered SQLite query" -> "2, 5, 8"
"2, 5, 8" -> "return 2, 5"
"return 2, 5" -> "after = 5" -> "return 8 and end"
```

## Worked example

The first three IDs are 2, 5 and 8. A page holds two entries. The gap between keys rules out assuming that page two begins at key 3. Notice that a caller requesting an empty suffix still receives a valid page. The asynchronous handler runs on the same event loop thread as this small in-memory database.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1 pydantic==2.14.4`.

Save as `mcp-implementation.py` and run `python mcp-implementation.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1 pydantic==2.14.4
# environment mcp
import asyncio
import sqlite3
from mcp import Client
from mcp.server import MCPServer
from pydantic import BaseModel

server = MCPServer("Library")
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE books(id INTEGER PRIMARY KEY, title TEXT)")
db.executemany("INSERT INTO books VALUES (?,?)",
               [(5, "Trees"), (2, "Arrays"), (8, "Graphs")])
db.commit()

class Book(BaseModel):
    id: int
    title: str

class Page(BaseModel):
    books: list[Book]
    after: int | None

@server.tool()
async def catalogue(after: int = 0) -> Page:
    """Return up to two published books above the supplied ID."""
    if not 0 <= after < 2**63:
        raise ValueError("invalid position")
    rows = db.execute("SELECT id,title FROM books WHERE id > ? "
                      "ORDER BY id LIMIT 3", (after,)).fetchall()
    books = [Book(id=i, title=t) for i, t in rows[:2]]
    return Page(books=books, after=books[-1].id if len(rows)>2 else None)

async def main():
    async with Client(server) as c:
        for key, expected in [(0, [2,5]), (5, [8]), (8, [])]:
            reply = await c.call_tool("catalogue", {"after": key})
            assert not reply.is_error
            page = Page.model_validate(reply.structured_content)
            assert [b.id for b in page.books] == expected
            print([b.title for b in page.books], page.after)
        assert (await c.call_tool("catalogue", {"after": -1})).is_error

try:
    asyncio.run(main())
finally:
    db.close()
```

```text
['Arrays', 'Trees'] 5
['Graphs'] None
[] None
```

## Reading the result

The first page advertises 5. Returning 8 as its cursor would skip Graphs because the SQL predicate excludes the boundary. The last two probes distinguish successful exhaustion from an invalid position. The query binds the value separately and always selects the same two columns.

With an indexed key, locating the start takes logarithmic search and scanning the page costs work proportional to its size. The synchronous SQLite call still occupies the loop during that work. Use an asynchronous driver or a bounded executor with separately owned connections for slower storage. Apply the authenticated user's visibility filter inside the query, before the limit, to prevent leaking hidden rows through pagination metadata.

## Interview questions

### Why retrieve an extra row instead of counting all records?

The client only needs a continuation signal. An extra matching row answers that question while retaining a bounded scan of matching keys.

### How would you sort by a nonunique date?

Order by date and ID together and resume strictly after the last returned pair in the same lexicographic order. Index the pair and preserve date precision.

### Does validating the cursor authorize the read?

No. It only establishes a meaningful position. Every query must independently enforce the caller's current access.

## Revision

Keep projection, ordering and page size on the server. Advance from the last returned key and test the empty page separately from rejection.
