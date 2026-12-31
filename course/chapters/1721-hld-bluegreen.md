{"id": "hld-bluegreen", "p": "system", "g": "Production", "title": "Blue-green", "level": "Intermediate", "tags": ["Keep the previous application usable during a cutover", "Production"], "prerequisites": "Traffic routing, release versions and database migrations", "related": ["hld-cicd", "hld-discovery", "hld-backups"], "sources": {"AWS · Blue/green deployments": "https://docs.aws.amazon.com/whitepapers/latest/blue-green-deployments/welcome.html", "Google SRE Workbook · Canarying releases": "https://sre.google/workbook/canarying-releases/", "Kubernetes · Services": "https://kubernetes.io/docs/concepts/services-networking/service/"}, "date": "2027-01-01"}

## Keep the previous application usable during a cutover

A timetable service has a new release that changes the way classroom names are stored. The operations team wants to prepare the new version without interrupting the current one, move traffic in a single controlled decision and reverse that decision quickly if errors rise. Two environments solve the process replacement problem. They do not automatically solve shared data compatibility.

Blue denotes the currently serving environment and green the candidate in this example. They should have comparable capacity, configuration and dependency permissions. The color is a role that can swap on later releases. A router selects which environment receives new traffic. Existing connections, queued tasks and scheduled jobs can continue to operate under the previous version.

```dot
"Old version" -> "Replace in place"
"Replace in place" -> "Startup failure"
"Startup failure" -> "Rebuild old fleet"
```

## Expand the schema before switching applications

Suppose blue reads `rooms(id,name)`. Green will prefer `displayName`. Add the new nullable column first. During overlap ensure both writers maintain compatible values, or coordinate a single compatible write path. Backfill existing rows, verify equality and keep fallback reads while migration runs. Remove the old column only after the rollback window ends and no old application, queued worker or recovery procedure requires it.

Probe `GET /rooms/{id}` through an isolated candidate route. Verify release identity, schema access and representative reads. Switch the active route using a conditional generation change and drain old connections. `PUT /rooms/{id}` must remain safe when a delayed request reaches blue. Ensure only the authorized background worker owns each periodic job. Route rollback must not replay completed writes.

```dot
"Clients" -> "Versioned router"
"Versioned router" -> "Blue pool"
"Versioned router" -> "Green pool"
"Blue pool" -> "Compatible schema"
"Green pool" -> "Compatible schema"
"Checks" -> "Green pool"
```

## Worked example

At 1,200 requests/s peak and 150/s per instance under the latency target, each environment needs at least eight instances before margin. Two full fleets temporarily require sixteen. If each holds 20 database connections, the potential pool grows from 160 to 320 even before green receives users. At 2 KB per response, full traffic carries 2.4 MB/s. Ten million new 40-byte names add 400 MB of logical data before indexes.

The local exercise models a route generation and two application versions sharing a SQLite store. Both use a compatibility writer. A delayed switch request with the old generation fails. After a rollback, blue reads a change written by green.

## Implementation

Save as `hld-bluegreen.py` and run `python hld-bluegreen.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE rooms(id INTEGER PRIMARY KEY,name TEXT);
INSERT INTO rooms VALUES(1,'Lab A');
ALTER TABLE rooms ADD COLUMN displayName TEXT;
UPDATE rooms SET displayName=name;
CREATE TABLE route(color TEXT, generation INTEGER);
INSERT INTO route VALUES('blue',1);
""")

def read(color):
    expression = {"blue": "name", "green": "coalesce(displayName,name)"}[color]
    return db.execute(f"SELECT {expression} FROM rooms WHERE id=1").fetchone()[0]

def switch(expected, color):
    if color not in ("blue", "green"):
        raise ValueError("unknown environment")
    with db:
        return db.execute("""UPDATE route SET color=?,generation=generation+1
            WHERE generation=?""", (color, expected)).rowcount == 1

def update(name):
    with db:
        db.execute("UPDATE rooms SET name=?,displayName=? WHERE id=1", (name, name))

assert read("green") == read("blue")
assert switch(1, "green")
update("Lab B")
print("green", read("green"))
assert not switch(1, "blue")
assert switch(2, "blue")
print("rollback", read("blue"))
assert read("blue") == "Lab B"
print(db.execute("SELECT * FROM route").fetchone())
```

```text
green Lab B
rollback Lab B
('blue', 3)
```

## Reading the result

The route reaches generation three after two successful transitions. Reverting the traffic decision preserves the user's update because both representations remain readable. The switch is a constant-size control update. Backfilling n rows costs linear work and should be chunked to avoid exhausting write capacity. Real route propagation can take time despite one authoritative change.

Monitor errors by environment, connection drain, queue ownership and schema divergence. Keep inactive environments access-controlled and patched. Avoid irreversible changes until evidence supports retiring blue. A rolling deployment typically needs less spare compute, while a canary can reduce initial user exposure.

## Interview questions

### Why test green before routing real traffic?

It can fail to start, reach dependencies or interpret current data. Private readiness checks catch those failures while blue remains available.

### What makes rollback unsafe even with a healthy blue fleet?

Green may have written incompatible data or triggered irreversible external actions. Test cross-version reads and plan compensation separately.

### Can the traffic switch be instantaneous for every user?

Long-lived connections and distributed routing caches can outlast the decision. Support a period of overlap and explicitly drain old connections.

## Revision

Prepare a full candidate, preserve a shared data contract and version the routing decision. Retire old code and schema only after rollback is no longer required.
