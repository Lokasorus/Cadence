{"id": "case-exchange", "p": "system", "g": "Case studies", "title": "Stock exchange", "level": "Advanced", "tags": ["Match a limit order by price and arrival sequence", "Case studies"], "prerequisites": "Ordered logs, heaps, queues and deterministic replay", "related": ["hld-event-source", "hld-kafka", "hld-raft"], "sources": {"Coinbase Exchange · Matching engine": "https://docs.cdp.coinbase.com/exchange/concepts/matching-engine", "Azure · Event sourcing": "https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing"}, "date": "2027-01-01"}

## Match a limit order by price and arrival sequence

A teaching exchange receives two sell orders at the same price and a third at a better price. A buyer asks for more units than the best seller offers. If parallel workers independently read the same available quantity, they can both allocate it. A matching engine needs an authoritative command order and a precise policy for allocating every remaining unit.

This hypothetical exercise uses fictional quantities and integer price ticks. The public Coinbase matching documentation illustrates price-time priority. The simplified engine handles one instrument, resting sell orders and incoming buy limits. It returns unfilled demand to the caller. It omits actual trading, accounts, fees, settlement and market-specific protections. No external order is transmitted.

```dot
"Buyer A" -> "Sees quantity 3"
"Buyer B" -> "Sees quantity 3"
"Sees quantity 3" -> "Independent allocations"
"Independent allocations" -> "Quantity overcommitted"
```

## Serialize mutations and publish sequenced results

An ingress service verifies account authority and applicable limits before admitting `POST /orders`. Give each accepted command an idempotency key and a durable sequence within its instrument partition. The matching engine owns `order(id,side,limitTicks,remaining,sequence)`. A price level groups orders at one price. For a buy limit, choose the lowest ask no higher than the buyer's limit, then the oldest remaining order at that price. Execute the smaller remaining quantity and repeat.

A partial fill retains the resting order at the front. Remove an exhausted order and delete an empty level. Emit `fill(sequence,index,buyId,sellId,price,quantity)` with a stable identity for downstream processing. `GET /book` reads a published snapshot with its sequence. A market-data client detecting a gap requests a new snapshot and applies later contiguous events. Publishing data and matching orders have different latency and consistency requirements.

Partition unrelated instruments independently and use a fenced single writer per book. Keep a durable input log and reproducible snapshots. A standby replays the same ordered commands and must not publish overlapping effects when it takes over.

```dot
"Validated commands" -> "Instrument sequencer"
"Instrument sequencer" -> "Ordered log"
"Ordered log" -> "Single book owner"
"Single book owner" -> "Price levels and FIFO"
"Price levels and FIFO" -> "Unique fills"
"Unique fills" -> "Read projections"
```

## Worked example

Sell S1 offers three units at 101, S2 offers two at 101 and S3 offers one at 99. A buy limit of 101 for five units takes one from S3, three from S1 and one from S2. The remaining unit of S2 is ineligible for a buy limit of 100.

At 40,000 peak commands/s of 160 bytes the log ingests 6.4 MB/s. At 5,000/s average a day requires 69.12 GB before replicas and fills. Ten thousand subscribers each receiving 20 compact 300-byte updates/s would consume 60 MB/s. Batching market data can reduce overhead without changing the command order.

## Implementation

Save as `case-exchange.py` and run `python case-exchange.py` with Python 3.11 or newer.

```python
from collections import deque
from heapq import heappush, heappop

class Book:
    def __init__(self):
        self.prices, self.levels, self.ids = [], {}, set()

    def sell(self, name, price, count):
        if name in self.ids or min(price, count) <= 0:
            raise ValueError("invalid order")
        self.ids.add(name)
        if price not in self.levels:
            self.levels[price] = deque()
            heappush(self.prices, price)
        self.levels[price].append([name, count])

    def buy(self, limit, count):
        if min(limit, count) <= 0:
            raise ValueError("invalid order")
        fills = []
        while count and self.prices and self.prices[0] <= limit:
            price = self.prices[0]
            level = self.levels[price]
            order = level[0]
            take = min(order[1], count)
            fills.append((order[0], price, take))
            order[1] -= take
            count -= take
            if not order[1]:
                level.popleft()
            if not level:
                del self.levels[heappop(self.prices)]
        return fills, count

book = Book()
for row in [("S1", 101, 3), ("S2", 101, 2), ("S3", 99, 1)]:
    book.sell(*row)
fills, remaining = book.buy(101, 5)
print(fills, remaining)
assert fills == [("S3", 99, 1), ("S1", 101, 3), ("S2", 101, 1)]
print(book.buy(100, 2))
assert book.buy(101, 2) == ([("S2", 101, 1)], 1)
```

```text
[('S3', 99, 1), ('S1', 101, 3), ('S2', 101, 1)] 0
([], 2)
```

## Reading the result

The later S3 wins on price. At the same price, S1 precedes S2. A heap provides the best price and a deque preserves FIFO order. Matching f fills and emptying l levels costs O(f + l log p) for p active price levels. The fixture assumes unique sequenced buy commands and does not implement ingress replay protection.

Monitor sequence gaps, processing delay, negative quantity invariants and replica divergence. Keep order entry and public market data access separate. For a small bounded tick range an indexed array can replace a heap at the cost of empty slots.

## Interview questions

### Why use integer ticks?

The matching policy operates on discrete valid prices. Integer comparison avoids accidental differences from binary fractional representation.

### Why can a newer order execute first?

Price priority precedes time priority. Time resolves competition among orders at the same eligible price.

### How can replay avoid sending fills twice?

Assign output IDs from the durable command sequence and fill ordinal. Deduplicate downstream and fence publishing authority across failover.

## Revision

Order mutations per book, enforce price before time and preserve partial quantities. Keep matching, durable recovery and market-data distribution separate.
