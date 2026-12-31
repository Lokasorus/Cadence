{"id": "hld-coordination", "p": "system", "g": "Distributed systems", "title": "Coordination", "level": "Advanced", "tags": ["Avoid missed notifications and a rush of waiting clients", "Distributed systems"], "prerequisites": "Ordered keys, leases and change streams", "related": ["hld-locks", "hld-leader"], "sources": {"Apache ZooKeeper · Recipes and solutions": "https://zookeeper.apache.org/doc/r3.9.3/recipes.html", "etcd · API concepts": "https://etcd.io/docs/v3.6/learning/api/"}, "date": "2027-01-01"}

## Avoid missed notifications and a rush of waiting clients

A research cluster admits one maintenance operation at a time. Fifty tools poll a shared flag. When the owner clears it, every tool wakes and tries to take it. One wins while the others repeat the cycle. A service that provides ordered requests and change notifications can give the contenders a fair place in line while limiting the work triggered by each release.

Coordination stores small shared decisions such as membership, ownership and barriers. A session ties a client's ephemeral state to liveness. A sequential node receives an ordered suffix from the service. A watch asks for notification of a change. A watch notification tells the client to read again. The current state remains authoritative because several transitions may have happened before the client runs.

```dot
"Flag cleared" -> "Client A polls"
"Flag cleared" -> "Client B polls"
"Flag cleared" -> "Client C polls"
"Client A polls" -> "One winner"
"Client B polls" -> "Retry"
"Client C polls" -> "Retry"
```

## Watch only the request immediately ahead

A ZooKeeper-style recipe creates an ephemeral sequential request under `/maintenance`. List and order the children by sequence. The smallest live request may proceed. Every other client watches the existence of its immediate predecessor. If that predecessor vanished between listing and watch registration, the registration detects absence and the client lists again. Registering an unconditional wait after a separate check can sleep forever.

`POST /maintenance-requests` stores a unique request ID alongside a small owner reference. If creation times out, resolve any existing request with that ID before creating another. `GET /maintenance-requests/{id}` reports current ownership from the service. Delete the request on completion. Treat lost sessions as lost authority. Protect actual maintenance writes with a resource-side fencing check.

```dot
"Request 11 owns" -> "12 watches 11"
"12 watches 11" -> "13 watches 12"
"11 disappears" -> "Wake 12"
"Wake 12" -> "List again"
"List again" -> "12 now first"
```

## Worked example

A waiting set of 500 releasing 20 times/s could generate about 9,980 wakeups/s under broadcast. At 150 bytes per notification that approaches 1.5 MB/s. One predecessor notification per normal release requires around 3 KB/s, excluding list responses. Five hundred 200-byte node records require 100 KB. Reading all 500 names at 32 bytes each still transfers 16 KB per full list, so notification savings do not remove every cost.

The program implements an atomic existence-and-watch operation using one event loop. It forces deletion precisely between listing and registration. Session removal is modeled by deleting its node.

## Implementation

Save as `hld-coordination.py` and run `python hld-coordination.py` with Python 3.11 or newer.

```python
from collections import defaultdict

class Line:
    def __init__(self):
        self.live = set()
        self.waiters = defaultdict(set)
        self.next_id = 0

    def join(self):
        self.next_id += 1
        self.live.add(self.next_id)
        return self.next_id

    def leave(self, key):
        self.live.discard(key)
        return sorted(self.waiters.pop(key, set()) & self.live)

    def watch_if_present(self, predecessor, me):
        if predecessor not in self.live:
            return False
        self.waiters[predecessor].add(me)
        return True

    def check(self, me, before_watch=None):
        while me in self.live:
            earlier = [k for k in self.live if k < me]
            if not earlier:
                return "owner"
            prior = max(earlier)
            if before_watch:
                before_watch()
                before_watch = None
            if self.watch_if_present(prior, me):
                return f"waiting for {prior}"
        return "expired"

line = Line()
a, b, c = [line.join() for _ in range(3)]
print(line.check(c))
print(line.check(b, lambda: line.leave(a)))
assert line.check(a) == "expired"
wake = line.leave(b)
assert wake == [c]
print("wake", wake, line.check(c))
```

```text
waiting for 2
owner
wake [3] owner
```

## Reading the result

C first watches B. A disappears before B installs a watch. B sees registration fail, rereads and becomes owner. Its departure wakes C. Each list scan costs linear work and temporary space in live requests. Cleanup of abandoned watches, retries after reconnect and session expiry must be handled by the production client.

Keep the coordination ensemble separate from large application payloads. Protect parent paths with access controls and monitor pending count, watch resets, session loss and operation latency. A durable task queue can be simpler if the requirement is to distribute independent jobs without exclusive global ownership.

## Interview questions

### Why should clients reread after a notification?

A predecessor can disappear while another change removes the client's own session. Only a current check establishes whether the request is still eligible.

### Can watching the current owner alone be inefficient?

Every waiting client then receives the same release event. Watching adjacent requests narrows normal wakeups to the next contender.

### How can a successful create produce duplicate contenders?

A response can be lost after creation. Include an operation identifier, reconcile existing children on reconnect and remove duplicates only after confirming ownership.

## Revision

Order contenders at the service. Use an atomic check-and-watch, reread on changes and retire authority on session loss.
