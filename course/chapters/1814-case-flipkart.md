{"id": "case-flipkart", "p": "system", "g": "Case studies", "title": "Flipkart", "level": "Advanced", "tags": ["Admit a flash sale at the speed inventory can sustain", "Case studies"], "prerequisites": "Rate limits, queues, order reservations and overload", "related": ["case-amazon", "hld-backpressure", "hld-rate"], "sources": {"Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/", "Redis · Rate limiting algorithms": "https://redis.io/learn/howtos/ratelimiting", "DynamoDB · Concurrent updates": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/BestPractices_ImplementingVersionControl.html"}, "date": "2027-01-01"}

## Admit a flash sale at the speed inventory can sustain

At noon a store releases a limited batch of phones. Thousands of shoppers refresh a product page at the same moment. The catalog can serve cached pages cheaply. The last inventory record is a different bottleneck. Adding application servers may increase contention at that record without increasing the number of phones available.

This is a hypothetical Flipkart-style flash sale. It focuses on fair eligibility, overload protection and a bounded reservation path for one sale and one SKU. The public sources discuss load shedding and concurrent updates. The numbers and architecture are design assumptions. Normal catalog browsing and the subsequent payment lifecycle have separate service budgets.

```dot
"Refresh spike" -> "Checkout replicas"
"Checkout replicas" -> "One stock row"
"One stock row" -> "Lock timeout"
"Lock timeout" -> "Immediate retries"
"Immediate retries" -> "Checkout replicas"
```

## Give waiting, admission and reservation distinct meanings

Serve product descriptions and images from an edge cache. `POST /sales/S/join` checks authenticated eligibility, deduplicates by sale and buyer, and assigns a durable arrival sequence. Store `entry(sale,buyer,sequence,state)`. A queue position is a promise about admission order under this design. It is not a purchase confirmation. `GET /sales/S/status` returns the caller's state and a recommended refresh interval.

An admission controller drains according to measured checkout capacity. Limit the number of active holds and enforce one successful purchase per buyer. The worker atomically consumes an available unit and creates `hold(sale,buyer,epoch,until)`. Only the authorized current holder can complete before the deadline. A late payment requires separate reconciliation. If demand exceeds the waiting room limit, return an explicit busy response before storing more work.

A single ordered log offers simple first-come semantics within a sale. Multiple independently ordered queues can serve more traffic but require an explicit fairness rule. If inventory is partitioned, allocate disjoint quotas and keep the total at or below real supply. Never initialize each shard with the full stock count.

```dot
"Static requests" -> "Edge cache"
"Eligible buyers" -> "Deduplicated waiting room"
"Deduplicated waiting room" -> "Bounded admission"
"Bounded admission" -> "Inventory authority"
"Inventory authority" -> "Timed hold"
"Timed hold" -> "Confirm or release"
```

## Worked example

Suppose 120,000 requests/s arrive for ten seconds and checkout sustains 2,000/s. Queueing every request leaves 1.18 million pending after ten seconds. At 220 bytes each that is nearly 260 MB before indexes. If 400,000 buyers poll every second, even a 250-byte response generates 100 MB/s. A ten-second randomized interval reduces average polling by a factor of ten. Duplicate requests must reuse a position.

The program uses a serialized dispatcher and a small stock ledger. It admits two buyers, confirms one, releases an expired hold and admits the next buyer. Event times are monotonic and a missed deadline forfeits that place under this example policy.

## Implementation

Save as `case-flipkart.py` and run `python case-flipkart.py` with Python 3.11 or newer.

```python
from collections import deque

class Sale:
    def __init__(self, quantity):
        self.quantity = quantity
        self.waiting, self.joined = deque(), set()
        self.held, self.sold = {}, set()
        self.epoch = 0

    def join(self, buyer):
        if buyer not in self.joined:
            self.waiting.append(buyer)
            self.joined.add(buyer)

    def dispatch(self, now, budget):
        self.held = {k: v for k, v in self.held.items() if v[1] > now}
        free = self.quantity - len(self.sold) - len(self.held)
        for _ in range(min(free, budget, len(self.waiting))):
            buyer = self.waiting.popleft()
            self.epoch += 1
            self.held[buyer] = (self.epoch, now + 5)
        assert len(self.held) + len(self.sold) <= self.quantity

    def confirm(self, buyer, epoch, now):
        if buyer not in self.held:
            return False
        current, until = self.held[buyer]
        if epoch != current or now >= until:
            return False
        del self.held[buyer]
        self.sold.add(buyer)
        return True

sale = Sale(2)
for buyer in ["A", "A", "B", "C", "D"]:
    sale.join(buyer)
sale.dispatch(0, 2)
print("first", sorted(sale.held))
assert sale.confirm("A", 1, 2)
sale.dispatch(5, 1)
print("next", sorted(sale.held))
assert not sale.confirm("B", 2, 5)
assert sale.confirm("C", 3, 6)
sale.dispatch(8, 2)
print("sold", sorted(sale.sold), "pending", list(sale.waiting))
```

```text
first ['A', 'B']
next ['C']
sold ['A', 'C'] pending ['D']
```

## Reading the result

A's duplicate join does nothing. B's expired unit goes to C. D remains queued and should receive a sold-out conclusion after all units settle. The scan costs O(h) per dispatch for h active holds. A deadline heap or indexed expiration queue avoids scanning every live hold. Durable deployment needs atomic updates and recovery of issued positions.

Observe unique join rate, wait percentiles, expired holds and stock reconciliation. Protect access to queue status, minimize buyer data and rate-limit repeated polling. A timed lottery can offer a different fairness policy when network latency makes arrival order undesirable.

## Interview questions

### Why not return an order number immediately on joining?

An accepted queue position may never receive stock. The UI must distinguish a position from a reserved unit and a completed purchase.

### What happens if admission workers restart?

Resume from durable entry and hold states, deduplicate issued operations and reconstruct remaining stock before draining the queue.

### How could the system release more stock safely across partitions?

Transfer unused quotas through an authoritative ledger that first removes the source's right to spend those units. Reconcile outstanding holds before reallocating them.

## Revision

Serve browsing separately, admit at a measured rate and conserve inventory through every transition. State the fairness and expiry rules before scaling the queue.
