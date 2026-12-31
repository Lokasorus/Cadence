{"id": "case-uber", "p": "system", "g": "Case studies", "title": "Uber", "level": "Advanced", "tags": ["Find nearby drivers without promising the same car twice", "Case studies"], "prerequisites": "Geospatial indexes, leases and conditional writes", "related": ["hld-locks", "hld-transactions", "hld-gossip"], "sources": {"Uber Engineering · H3 spatial index": "https://www.uber.com/blog/h3/", "H3 · Introduction": "https://h3geo.org/docs/", "PostgreSQL · Explicit locking": "https://www.postgresql.org/docs/current/explicit-locking.html"}, "date": "2027-01-01"}

## Find nearby drivers without promising the same car twice

A rider requests pickup near a railway station. The nearest available driver is across a cell boundary. Another rider requests a car a moment later while the first offer is still waiting for a response. A spatial query can find the same driver for both riders. The system needs a fast discovery path and a separate authority for reserving the driver's time.

Uber has published an introduction to its H3 spatial indexing system. This hypothetical ride-dispatch design borrows the idea of grouping locations into cells. The program uses a small rectangular grid to make the boundaries visible. The offer protocol and numbers are illustrative. Pricing, safety workflows and payments are separate services.

```dot
"Rider A" -> "Nearby list"
"Rider B" -> "Nearby list"
"Nearby list" -> "Driver 7 appears twice"
"Driver 7 appears twice" -> "Conflicting promises"
```

## Split volatile position from durable assignment

An authenticated `PUT /drivers/me/position` includes a session generation, sequence, coordinates and observation time. Reject earlier sequences in the same generation. Keep `position(driver,cell,point,receivedAt)` in a short-lived index. Query adjacent cells, filter old observations, deduplicate moving drivers and use route time for a small shortlist. Geographic distance can be misleading when a river or one-way road separates the vehicles.

`POST /trips` stores `trip(id,rider,pickup,status)` under a stable operation ID. A dispatcher conditionally changes `driver(id,state,trip,epoch,until)` from available to offered. Return an offer carrying the epoch. Accept only if the driver, trip, active epoch and expiry still match. Update both driver and trip together and enforce one accepted driver per trip. `GET /trips/{id}` reads this decision. A notification is a hint to refetch.

Partition offers by service area and assign authority for drivers crossing areas. A stale spatial entry may produce extra failed claims. It must never authorize a second trip. Restrict location access to the active service purpose and keep precise histories only as required.

```dot
"Position stream" -> "Cell index"
"Pickup" -> "Nearby cells"
"Cell index" -> "Shortlist"
"Nearby cells" -> "Shortlist"
"Shortlist" -> "Conditional offer"
"Conditional offer" -> "Accept matching epoch"
```

## Worked example

With 100,000 online drivers reporting every four seconds, average input is 25,000 updates/s. A twofold peak of 50,000/s at 120 bytes is 6 MB/s. One 200-byte latest position per driver occupies 20 MB before index overhead. Retaining every update for one day would take about 259 GB at the average rate.

A pickup at x = 9.8 sits near the end of a ten-unit cell. Driver B at 10.1 is closer than A at 7, even though B is in the next cell. The executable case uses one driver row to test overlapping offers and a late acceptance.

## Implementation

Save as `case-uber.py` and run `python case-uber.py` with Python 3.11 or newer.

```python
from collections import defaultdict
from math import floor, dist
import sqlite3

def cell(point):
    return tuple(floor(x / 10) for x in point)

points = {"A": (7, 5), "B": (10.1, 5), "C": (60, 8)}
index = defaultdict(list)
for name, point in points.items():
    index[cell(point)].append(name)
pickup = (9.8, 5)
x, y = cell(pickup)
pool = [k for i in range(x-1, x+2) for j in range(y-1, y+2) for k in index[i, j]]
driver = min(pool, key=lambda k: (dist(points[k], pickup), k))
print("nearest candidate", driver)
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE car(id TEXT PRIMARY KEY, trip TEXT, epoch INT, expiry INT, busy INT)")
db.execute("INSERT INTO car VALUES(?,NULL,0,0,0)", (driver,))

def offer(trip, now):
    with db:
        return db.execute("""UPDATE car SET trip=?,epoch=epoch+1,expiry=?
           WHERE id=? AND busy=0 AND expiry<=? RETURNING epoch""",
           (trip, now+10, driver, now)).fetchone()

def accept(trip, epoch, now):
    with db:
        return db.execute("""UPDATE car SET busy=1 WHERE id=? AND trip=?
           AND epoch=? AND expiry>? AND busy=0""", (driver, trip, epoch, now)).rowcount

assert offer("T1", 0) == (1,) and offer("T2", 1) is None
assert offer("T2", 10) == (2,)
print("acceptances", accept("T1", 1, 11), accept("T2", 2, 11))
assert offer("T3", 30) is None
```

```text
nearest candidate B
acceptances 0 1
```

## Reading the result

The first offer blocks a second until time ten. The expired acceptance changes zero rows. The current acceptance marks the driver busy even after the offer deadline passes. Searching a fixed ring costs work proportional to nearby candidates, but it does not guarantee a globally nearest result. Expand the radius within a deadline when supply is sparse.

Monitor stale candidate rate, offer expiry, pickup-time error and unassigned trips by area. A dense station can require smaller cells or separate dispatch partitions. Batch matching can improve fleet-level travel time at the cost of waiting to form a batch.

## Interview questions

### Why use adjacent cells when the pickup cell has available cars?

A cell boundary is an indexing artifact. A driver just across it may be much closer than any inside.

### Can a delayed notification accept an expired trip?

Only the authoritative current offer can change state. The handler must verify its epoch and deadline in the same operation as acceptance.

### What happens if two drivers accept one trip concurrently?

Protect the trip's own assignment as well as the driver row. A transaction or coordinated reservation must choose one winner and release any losing holds.

## Revision

Use the index for candidates and a guarded state transition for commitments. Check cell boundaries, stale positions and both sides of the assignment.
