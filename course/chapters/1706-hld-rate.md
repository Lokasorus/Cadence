{"id": "hld-rate", "p": "system", "g": "Production", "title": "Rate limits", "level": "Intermediate", "tags": ["Allow short bursts while limiting sustained use", "Production"], "prerequisites": "API gateways, elapsed time and atomic updates", "related": ["hld-gateway", "hld-backpressure"], "sources": {"Redis · Rate limiting algorithms": "https://redis.io/learn/howtos/ratelimiting", "IETF · RFC6585": "https://www.rfc-editor.org/rfc/rfc6585.html", "Google SRE · Addressing cascading failures": "https://sre.google/sre-book/addressing-cascading-failures/"}, "date": "2027-01-01"}

## Allow short bursts while limiting sustained use

A flashcard app syncs several decks as soon as a phone reconnects. A rule of one request per second delays a legitimate burst. Unlimited bursts let one busy tenant consume the entire transformation fleet. The desired rule has two numbers, the long-run work rate and the amount of unused capacity a client can spend immediately.

A fixed window counts requests in named intervals. Five requests just before a boundary and five just after it can pass a five-per-window rule in a very short interval. A sliding log counts exact timestamps at the cost of retaining recent history. A token bucket instead accumulates credit continuously up to a cap. Admitting work subtracts its cost. A full bucket permits a brief burst and an empty one forces callers to wait.

```dot
"Five at 59.99 s" -> "Window A accepts"
"Five at 60.01 s" -> "Window B accepts"
"Window A accepts" -> "Ten close together"
"Window B accepts" -> "Ten close together"
```

## Put refill and spend in one critical section

For `POST /sync` resolve the tenant from trusted identity and select a configured operation cost. Store `bucket(tenant,operation,balance,updated)`. On each request add elapsed time multiplied by the refill rate, cap the result, and subtract cost only when sufficient credit exists. A request costing more than the entire bucket cannot succeed through waiting. Classify it separately from a temporary lack of credit.

A throttled request can receive HTTP 429 and a Retry-After delay rounded up to whole seconds. A delay is guidance because another request can consume future credit. For a shared quota, route a key to one atomic authority or use an atomic datastore operation. Ten independent gateways each enforcing the whole allowance can collectively admit ten times the intended sustained rate.

```dot
"Tenant and cost" -> "Atomic refill"
"Atomic refill" -> "Enough credit"
"Enough credit" -> "Spend and forward" [label="yes"]
"Enough credit" -> "429 and delay" [label="no"]
```

## Worked example

Set a maximum of five work units and refill two per second. Spending four immediately leaves one. Another four requires three more, or 1.5 seconds. A standard HTTP delay in whole seconds rounds that to two. After one second there are only three units. At 1.5 seconds four are available. This policy bounds accepted cost over t seconds by the starting credit plus two times t.

At 15,000 checks/s peak a 200-byte shared-store exchange uses about 3 MB/s. A million 96-byte records need 96 MB before overhead. The program stores thousandths of a unit so integer milliseconds produce exact credits at an integral rate. A local lock protects concurrent spending.

## Implementation

Save as `hld-rate.py` and run `python hld-rate.py` with Python 3.11 or newer.

```python
from threading import Lock
from concurrent.futures import ThreadPoolExecutor

class Bucket:
    def __init__(self, capacity, rate):
        if rate <= 0 or capacity <= 0:
            raise ValueError("positive limits required")
        self.maximum = self.credit = capacity * 1000
        self.rate, self.last = rate, 0
        self.lock = Lock()

    def admit(self, now_ms, units):
        cost = units * 1000
        if cost <= 0 or cost > self.maximum:
            raise ValueError("unsupported cost")
        with self.lock:
            now_ms = max(self.last, now_ms)
            self.credit = min(self.maximum,
                              self.credit + (now_ms - self.last) * self.rate)
            self.last = now_ms
            if self.credit >= cost:
                self.credit -= cost
                return True, 0
            per_second = self.rate * 1000
            return False, (cost - self.credit + per_second - 1) // per_second

bucket = Bucket(5, 2)
for t in [0, 0, 1000, 1500]:
    print(t, bucket.admit(t, 4))
burst = Bucket(5, 2)
with ThreadPoolExecutor(max_workers=8) as pool:
    accepted = sum(pool.map(lambda _: burst.admit(0, 1)[0], range(30)))
assert accepted == 5
print("concurrent approvals", accepted)
```

```text
0 (True, 0)
0 (False, 2)
1000 (False, 1)
1500 (True, 0)
concurrent approvals 5
```

## Reading the result

Denied attempts preserve earned credit. The concurrent test makes thirty calls at the same logical time and admits exactly five. The lock covers reading, refilling and spending. Work and state are constant per bucket, while memory grows with active keys. Only expire an idle bucket when recreating it full agrees with the refill policy.

Monitor admitted cost, throttled calls and downstream saturation. Avoid high-cardinality personal identifiers in metrics. A separate concurrency cap still matters because a small number of very slow requests can exhaust workers. A paced dispatcher is preferable when downstream capacity cannot absorb any burst.

## Interview questions

### Why round a retry delay upward?

Rounding down directs the client to return before the deficit can be repaid, creating extra refusals even without competing traffic.

### Can a bucket serve both cheap and expensive operations?

Charge calibrated work units when the costs are comparable. Isolate resource classes when cost depends on different bottlenecks such as CPU and storage.

### How should a gateway behave when its quota store fails?

Choose by operation. A bounded local emergency allowance can preserve low-impact reads. Expensive operations may need to pause until the shared limit is enforceable.

## Revision

Specify sustained rate, burst credit, cost and authority. Spend atomically and distinguish traffic rate from outstanding concurrency.
