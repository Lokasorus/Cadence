{"id": "hld-client", "p": "system", "g": "Fundamentals", "title": "Client-server", "level": "Beginner", "tags": ["Decide which side owns the current version", "Fundamentals"], "prerequisites": "HTTP methods, resources and status codes", "related": ["http", "hld-design"], "sources": {"Client-server overview - Learn web development | MDN": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Client-Server_overview", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2026-12-31"}

## Decide which side owns the current version

A student edits the same title on a laptop and a phone. Each device believes it has the latest copy. If both simply send new text, the last packet to arrive silently overwrites the other edit. A client–server design needs a shared rule for deciding which state is authoritative.

The client owns presentation, drafts and pending requests. The server authenticates the caller, checks access to the requested note and owns the committed version. Roles describe an interaction. The notes server is itself a client when it asks a storage service to persist a change. An HTTP request can fail before reaching either service, during a write or while the response is travelling back.

## Conditional replacement

Store `note(owner, id, body, version)` with a unique owner and ID pair. A GET returns a representation and a strong entity tag for that representation. Each client saves the validator alongside its base copy. A PUT supplies the replacement and an If-Match condition. If the stored validator has changed, the server rejects the stale condition with 412 and the client can present a merge. Require conditional writes on every editing route.

```dot
"Laptop draft" -> "One notes server"
"Phone draft" -> "One notes server"
"One notes server" -> "Note at version 7"
```

A validator is useful only if the comparison and write happen atomically. Checking a cached version in each server process opens a race. Use a database update constrained by owner, ID and expected version. Increment the version on every representation change. Different representations may require different strong tags. Here each note has one fixed representation.

```dot
"Devices" -> "Authenticated API"
"Authenticated API" -> {"Replica A" "Replica B"}
"Replica A" -> "Conditional update"
"Replica B" -> "Conditional update"
"Conditional update" -> "Shared note row"
```

## Worked example

Both clients fetch version 7. The laptop changes the title and receives version 8. The phone submits its old condition. The server leaves the laptop title intact. The phone fetches version 8, shows both edits and submits a user-approved combination against that new version.

Assume 40,000 active devices make 25 reads and five replacements daily. With a tenfold peak over the daily mean, design for about 116 reads and 24 writes per second when rounded up. At 4 KB per representation the peak outbound read payload is about 464 KB/s. Keeping just the latest 500,000 notes consumes about 2 GB before metadata. Keeping every edit adds about 800 MB per day.

## Implementation

Save as `hld-client.py` and run `python hld-client.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE note(owner TEXT,id INTEGER,body TEXT,version INTEGER,
                  PRIMARY KEY(owner,id));
INSERT INTO note VALUES('sam',3,'Draft',7);
""")

def read(owner):
    return db.execute("SELECT body,version FROM note WHERE owner=? AND id=3",
                      (owner,)).fetchone()

def put(owner, expected, text):
    with db:
        changed = db.execute("""UPDATE note SET body=?,version=version+1
                                WHERE owner=? AND id=3 AND version=?""",
                             (text, owner, expected))
        if changed.rowcount:
            return 204
        return 412 if read(owner) else 404

laptop = read("sam")
phone = read("sam")
print(put("sam", laptop[1], "Exam plan"))
print(put("sam", phone[1], "Friday"))
assert read("sam") == ("Exam plan", 8)
assert put("guest", 8, "wrong owner") == 404
print(put("sam", read("sam")[1], "Friday exam plan"))
print(read("sam"))
```

```text
204
412
204
('Friday exam plan', 9)
```

## Reading the result

The functions implement the storage contract behind the endpoints. The owner argument stands for an authenticated principal and the integer models the parsed validator. A real HTTP adapter handles the quoted entity tag, conditional header syntax and transport. A non-owner sees the same result as a missing note. Clients must never supply trusted ownership through an editable field.

The composite index supports O(log n) row selection plus payload copying. Stateless replicas can share this write path. A lagging read replica can still show version 7 after success. Route the next read to the writer or require a minimum version. Measure conflict rate separately from service errors and track abandoned merges. If a reply is lost, refetch to compare the stored result before choosing how to recover. An operation receipt provides stronger evidence when multiple later edits are possible.

## Interview questions

### Why keep local drafts if the server is authoritative?

A draft lets the user edit offline and survive a failed upload. Keep its base version so reconnect can detect a concurrent change.

### Can two replicas both accept version 7?

They can if each compares only its own cached copy. With one authoritative conditional row update, the first commit changes the version and the second predicate fails.

### Would automatic retries solve conflicts?

Repeating the same stale condition cannot merge edits. Blindly fetching a new tag and resending the old body discards the other edit. Use a three-way merge against the base and involve the user when both sides changed the same field.

## Revision

Keep draft state near the user and commit authority in a shared store. Carry the version read by the client through to the atomic write.
