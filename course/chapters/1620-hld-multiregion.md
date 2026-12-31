{"id": "hld-multiregion", "p": "system", "g": "Distributed systems", "title": "Multi-region systems", "level": "Advanced", "tags": ["Move traffic without creating a second writer", "Distributed systems"], "prerequisites": "Replication, fencing, quorum and failover objectives", "related": ["hld-replication", "hld-quorum", "hld-locks"], "sources": {"Google Cloud · Multi-regional deployment archetype": "https://cloud.google.com/architecture/deployment-archetypes/multiregional", "Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/", "PostgreSQL · Log shipping standby servers": "https://www.postgresql.org/docs/current/warm-standby.html"}, "date": "2027-01-01"}

## Move traffic without creating a second writer

A classroom platform serves students near two regions. Lecture pages tolerate a few seconds of staleness. Seat assignments cannot be confirmed twice. A regional outage should preserve browsing and recover enrollment within minutes. Routing everyone to a second region moves requests. It does not transfer authority over the last seat or guarantee the second region has recorded every confirmed enrollment.

Define a recovery time objective for restoring useful service and a recovery point objective for the maximum tolerable lost history. Separate them by operation. A cached public catalog can tolerate older results. Confirmed claims may require zero loss under a stated single-region failure model. Meeting that stronger objective can increase write latency and reduce availability when the surviving regions cannot coordinate.

```dot
"Old region A" -> "Confirms last seat"
"Traffic switch" -> "Region B behind"
"Region B behind" -> "Confirms same seat"
```

## Make promotion conditional on evidence

Serve `GET /catalog` from nearby replicated caches. Route `POST /claims` to one writer per course. Store `claim(operation,student,course,position)` plus an authority record `owner(course,epoch,region,committedThrough)`. For this design assume confirmed claim data is durably replicated across regions before acknowledgement and that a separate strongly consistent control plane serializes ownership. A metadata-only witness cannot supply missing user data.

During failover, quiesce old writes through an enforceable fence, determine the committed recovery boundary and make the candidate apply through that point. Atomically grant a newer epoch, then update routing. Every writer must check current authority at the protected commit point even if clients still use old connections. Reconcile ambiguous operations by ID. If the control plane cannot establish safe ownership, continue catalog reads and report enrollment temporarily unavailable.

```dot
"Clients" -> "Regional catalog reads"
"Claims" -> "Authority gate"
"Authority gate" -> "A fenced"
"Authority gate" -> "B caught up"
"B caught up" -> "Grant epoch 12"
"Grant epoch 12" -> "Resume claims"
```

## Worked example

Assume peak claims of 1,500/s at 800 bytes. Shipping one remote copy consumes 1.2 MB/s before framing. At 300/s average the remote log adds 20.736 GB/day before compaction. If cross-region round trips take 70 ms, a synchronous remote confirmation typically adds a network round to the critical path. A hypothetical incident spends 20 seconds detecting failure, 15 fencing, 30 applying history and 10 changing routes, totaling 75 seconds if sequential. Include reconnect and error recovery in measured drills.

This single-process authority makes the fence and position checks explicit. Local positions represent applied contiguous history. Consensus, actual transport and durable cross-region acknowledgement are assumed inputs to the model.

## Implementation

Save as `hld-multiregion.py` and run `python hld-multiregion.py` with Python 3.11 or newer.

```python
class Authority:
    def __init__(self):
        self.owner, self.epoch, self.committed = "A", 11, 105
        self.applied = {"A": 105, "B": 102}
        self.results = {}

    def fence(self, expected):
        if expected != self.epoch or self.owner is None:
            return False
        self.owner = None
        return True

    def promote(self, region, expected):
        if self.owner is not None or self.epoch != expected:
            return False
        if self.applied[region] < self.committed:
            return False
        self.epoch += 1
        self.owner = region
        return True

    def record_confirmed(self, region, epoch, operation):
        if (region, epoch) != (self.owner, self.epoch) or region is None:
            return "fenced"
        if operation not in self.results:
            self.committed += 1
            self.applied[region] = self.committed
            self.results[operation] = self.committed
        return self.results[operation]

gate = Authority()
assert not gate.promote("B", 11)
assert gate.fence(11)
print("behind", gate.promote("B", 11))
gate.applied["B"] = 105
assert gate.promote("B", 11)
print("old route", gate.record_confirmed("A", 11, "r8"))
print("new route", gate.record_confirmed("B", 12, "r8"))
assert gate.record_confirmed("B", 12, "r8") == 106
assert not gate.fence(11)
```

```text
behind False
old route fenced
new route 106
```

## Reading the result

The first promotion lacks a fence. After fencing, B still lacks three applied entries. Reaching 105 permits epoch 12. A delayed request to A fails, while the same operation on B records position 106 once. Authority checks take constant local work here. Real cost comes from durable coordination and transferring missing history, proportional to the missing bytes.

Monitor per-region commit and apply positions, client error duration, stale-route attempts and capacity after losing a region. Validate regional data placement rules, permissions and recovery credentials before a drill. Active-active handling is practical for independent partitions or mergeable changes. One home region per key is easier to reason about for scarce capacity.

## Interview questions

### Can lowering DNS TTL solve split brain?

Cached routes and long-lived connections may survive the change. Only enforced ownership at the write boundary can reject obsolete writers.

### What if the latest acknowledged claim exists only in the failed region?

Immediate promotion may lose a confirmed claim. Either recover that data before reopening or explicitly accept and reconcile loss under a weaker recovery objective.

### How do you test failback?

Rebuild the original region as a follower, verify catch-up and capacity, perform a new fenced handover and send delayed old requests to confirm they fail safely.

## Revision

Separate routing, replicated data and authority. State recovery objectives per operation, verify promotion conditions and measure the full interruption during a drill.
