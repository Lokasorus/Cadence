{"id": "hld-consensus", "p": "system", "g": "Distributed systems", "title": "Consensus", "level": "Advanced", "tags": ["Decide one owner despite delayed messages", "Distributed systems"], "prerequisites": "Replication, network partitions and state machines", "related": ["hld-consistency", "hld-cap", "hld-distributed"], "sources": {"Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/", "Ongaro and Ousterhout · In Search of an Understandable Consensus Algorithm": "https://raft.github.io/raft.pdf", "Lamport · Paxos Made Simple": "https://lamport.azurewebsites.net/pubs/paxos-simple.pdf"}, "date": "2027-01-01"}

## Decide one owner despite delayed messages

Two schedulers receive a request to assign the same room to different tutorials. Each can update its local copy, but confirming both allocations breaks the service promise. Waiting for every replica preserves a simple rule until one machine fails. Consensus gives a group a way to choose one proposed value even if some participants stop responding, under explicit assumptions about failures and eventual communication.

In a single decision, agreement means correct participants never decide different values. Validity restricts the decision to an admissible proposal. Termination says participants eventually decide under the protocol's progress conditions. The first two concern what must never go wrong. The last concerns what eventually happens. A majority separated by persistent delays may keep starting elections. Silence alone cannot distinguish a failed node from a late response.

```dot
"Request X" -> "Replica A accepts"
"Request Y" -> "Replica B accepts"
"Replica A accepts" -> "Double booking"
"Replica B accepts" -> "Double booking"
```

## Build a replicated decision log

Use a fixed group of five crash-recovering servers with durable storage, authenticated peer identities and no malicious voters. A majority is three. Any two groups of three intersect in at least one voter because six memberships cannot fit in five distinct servers. Intersection gives a later decision a place to learn about earlier work. The voter must retain its state and follow rules that preserve earlier choices across rounds.

`POST /allocations` supplies a unique operation ID and a proposed room change. The leader orders commands as `entry(index,term,operation,change)`. A replicated state machine applies committed entries in order. A deterministic availability check can accept X and reject Y even when both commands appear in the log. `GET /allocations/{id}` must consult an adequately synchronized reader when the caller requires the latest committed result.

```dot
"Proposal" -> "A"
"Proposal" -> "B"
"Proposal" -> "C"
"A" -> "Majority records X"
"B" -> "Majority records X"
"C" -> "Majority records X"
"C" -> "Later quorum C D E"
```

## Worked example

At 250 commands/s peak of 400 bytes the leader receives 100 KB/s. Sending one copy to each of four followers adds 400 KB/s outbound, ignoring replies and retries. At 50 commands/s average each uncompacted log grows 1.728 GB/day. Five copies consume 8.64 GB/day. Keep large attachments outside the decision log.

The executable checker enumerates all pairs of candidate voting sets. It then tests a deliberately limited single-round voter that can approve one value per slot. A restart that erases the shared voter's record gives a concrete counterexample. Full multi-round protocols need stronger rules for recovering unchosen proposals.

## Implementation

Save as `hld-consensus.py` and run `python hld-consensus.py` with Python 3.11 or newer.

```python
from itertools import combinations, product

nodes = "ABCDE"

def minimum_overlap(size):
    groups = list(map(set, combinations(nodes, size)))
    return min(len(a & b) for a, b in product(groups, repeat=2))

def vote(records, group, value):
    granted = set()
    for node in set(group):
        if records.setdefault(node, value) == value:
            granted.add(node)
    return len(granted) >= 3

print("overlap", [minimum_overlap(k) for k in (2, 3, 4)])
assert minimum_overlap(3) == 1
records = {}
assert vote(records, "ABC", "X")
assert not vote(records, "CDE", "Y")
print("durable", sorted(records.items()))
del records["C"]
assert vote(records, "CDE", "Y")
print("lost C allowed conflicting majority")
assert not vote({}, "AAA", "X")
```

```text
overlap [0, 1, 3]
durable [('A', 'X'), ('B', 'X'), ('C', 'X'), ('D', 'Y'), ('E', 'Y')]
lost C allowed conflicting majority
```

## Reading the result

C originally remembers X and refuses Y. D and E can still record Y, leaving its proposer short. After C loses its record, the same retry appears to succeed. A correct implementation must persist voting state before acknowledging and recover lost members safely. Exhaustive enumeration checks the square of the number of possible groups. A real vote tally tracks at most one reply per member and takes linear space.

Observe majority availability, durable write latency, election churn and commit-to-apply delay. If rooms rarely conflict and a single reliable database suffices, use a unique transactional constraint. Cross-group membership changes require a safe transition protocol. Independently replacing all voters can destroy the overlap argument.

## Interview questions

### Why can five voters tolerate two unavailable nodes?

Three still form a majority if they can communicate and satisfy the protocol. A third loss leaves only two, so new decisions must wait.

### Can one-vote-per-slot stall permanently?

Yes. Votes can split across proposals without a majority. Real protocols introduce ordered rounds and recovery rules that permit progress without undoing an earlier decision.

### Does consensus prevent duplicate client requests?

Retries may occupy different log entries. Include the operation ID and prior result in the replicated state so replaying a command preserves its original outcome.

## Revision

Specify safety, progress and failure assumptions separately. Count distinct voters, persist the evidence that overlaps carry and apply chosen commands deterministically.
