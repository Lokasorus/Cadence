{"id": "case-gmail", "p": "system", "g": "Case studies", "title": "Gmail", "level": "Advanced", "tags": ["Synchronize a mailbox without skipping a committed change", "Case studies"], "prerequisites": "Change feeds, transactions and recovery cursors", "related": ["case-dropbox", "case-whatsapp", "hld-outbox"], "sources": {"Gmail API · Synchronizing clients": "https://developers.google.com/workspace/gmail/api/guides/sync", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.15.3 documentation": "https://docs.python.org/3/library/sqlite3.html"}, "date": "2027-01-01"}

## Synchronize a mailbox without skipping a committed change

A mobile client opens after a week offline. Three messages arrived, a filter archived two older messages and another device marked a thread read. Downloading the latest ten messages finds new arrivals but misses changes to older ones. A date-based query cannot reconstruct every deletion or label modification. The mobile app needs a durable history position and a recovery path when that history expires.

Gmail documents full and partial synchronization using history identifiers. This hypothetical Gmail-style design focuses on an authorized mailbox mirror. It assumes revisions are ordered and may have gaps. SMTP delivery, filtering and search ranking are independent systems. Never infer a missing change merely because two history numbers are not consecutive.

```dot
"New mail" -> "Fetch newest ten"
"Archived old mail" -> "Outside recent page"
"Deleted old mail" -> "Outside recent page"
"Fetch newest ten" -> "Incomplete mirror"
```

## Commit a page and its progress together

Store `mailbox(user,messageId,labels,revision)` and `sync(user,historyPosition,pageToken)`. A full import obtains a consistent starting boundary, copies authorized metadata in pages and reconciles changes since that boundary. Store large bodies and attachments separately and fetch them only as needed. Filter access by account on every list, detail and attachment request.

A notification prompts `GET /mailbox/changes?after=cursor`. Apply label replacements, arrivals and deletions to the local index. Use stable message IDs and change revisions to tolerate duplicate pages. Commit the corresponding resume token in the same transaction. If a provider uses intermediate page tokens, keep the prior full-sync boundary until the last page is safely installed. Persist enough state to restart after an interrupted page.

If history is no longer available, build a new snapshot separately and reconcile any unsent local changes before switching. A mailbox can have several labels on one message. Removing the inbox label must not delete the message from every other folder.

```dot
"Push hint" -> "Fetch history page"
"Fetch history page" -> "Apply records and cursor"
"Apply records and cursor" -> "Commit or retry page"
"Fetch history page" -> "Expired history"
"Expired history" -> "Rebuild isolated snapshot"
```

## Worked example

Assume a 100,000-message account and 300-byte metadata records. A full snapshot transfers 30 MB. A page of 80 changes at 200 bytes each transfers 16 KB. At 4,000 peak incremental syncs/s that is 64 MB/s. If 10,000 clients need full snapshots at once the system faces 300 GB of work, so spread rebuilds and enforce per-account limits.

The program starts with a known cursor and two messages. It applies an archive, a deletion and an arrival, then interrupts the transaction immediately before the cursor update. History numbers deliberately skip values. The fixture models pages with explicit start and end positions.

## Implementation

Save as `case-gmail.py` and run `python case-gmail.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE mail(id TEXT PRIMARY KEY, labels TEXT);
INSERT INTO mail VALUES('m1','inbox,study'),('m2','inbox');
CREATE TABLE sync(pos INTEGER);
INSERT INTO sync VALUES(70);
""")

def position():
    return db.execute("SELECT pos FROM sync").fetchone()[0]

def install(start, end, changes, interrupt=False):
    with db:
        db.execute("BEGIN IMMEDIATE")
        if end <= position():
            return "already applied"
        if position() != start:
            raise ValueError("wrong starting cursor")
        for key, labels in changes:
            if labels is None:
                db.execute("DELETE FROM mail WHERE id=?", (key,))
            else:
                db.execute("""INSERT INTO mail VALUES(?,?)
                    ON CONFLICT(id) DO UPDATE SET labels=excluded.labels""", (key, labels))
        if interrupt:
            raise RuntimeError("interrupted")
        db.execute("UPDATE sync SET pos=?", (end,))
        return "committed"

batch = [("m1", "study"), ("m2", None), ("m3", "inbox")]
try:
    install(70, 94, batch, True)
except RuntimeError:
    assert position() == 70
    assert db.execute("SELECT labels FROM mail WHERE id='m2'").fetchone() == ("inbox",)
print(install(70, 94, batch))
print(install(70, 94, batch))
print(position(), db.execute("SELECT * FROM mail ORDER BY id").fetchall())
```

```text
committed
already applied
94 [('m1', 'study'), ('m3', 'inbox')]
```

## Reading the result

The interrupted page leaves the deletion and cursor unchanged. The committed replay leaves m1 with its study label, removes m2 and adds m3. A repeated page is recognized without touching rows. This fixture assumes one ordered writer and complete change pages. Applying k changes uses about O(k log n) indexed operations for n local records.

Measure sync age, history expiration, full import cost and duplicate pages. Notifications can be delayed, so reconcile periodically. Protect local mail storage, restrict provider scopes and avoid logging message content. A small server-only web client can use a thinner metadata cache at the cost of weaker offline behavior.

## Interview questions

### Why store a resume cursor in the same transaction as the page?

A cursor committed first can permanently skip missing effects. Atomic installation makes the next restart point match the actual mailbox state.

### How does archiving differ from deleting?

Archiving can remove the inbox label while retaining the message and its other labels. Deletion removes the local record under this mirror contract.

### What if two devices change labels while offline?

Submit explicit label operations with a known base where supported, reconcile the authoritative result and surface conflicting intent rather than overwriting the entire remote label set.

## Revision

Synchronize changes, preserve label semantics and make progress atomic with installed data. Keep a full rebuild path for expired history.
