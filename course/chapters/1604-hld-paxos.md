{"id": "hld-paxos", "p": "system", "g": "Distributed systems", "title": "Paxos", "level": "Advanced", "tags": ["Recover a chosen value when the proposer disappears", "Distributed systems"], "prerequisites": "Intersecting quorums, crash recovery and ordered proposal numbers", "related": ["hld-consensus", "hld-raft"], "sources": {"Lamport · Paxos Made Simple": "https://lamport.azurewebsites.net/pubs/paxos-simple.pdf", "Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/"}, "date": "2027-01-01"}

## Recover a chosen value when the proposer disappears

A deployment controller must choose one artifact for release slot 42. A proposer receives enough responses to choose blue, then crashes before telling the deployment workers. A replacement prefers green. The workers have seen no announcement, yet choosing green now would violate agreement. Paxos separates the moment a value becomes chosen from the moment anyone learns it.

A proposer coordinates an attempt. Acceptors retain promises and accepted proposals. Learners discover what was chosen. One machine can play several roles. A ballot is a unique, totally ordered attempt identifier, often a durable counter paired with a proposer identity. A value becomes chosen when a majority accepts that proposal. One acceptor's acceptance alone does not establish the result.

```dot
"Ballot 1 blue" -> "A accepts"
"Ballot 1 blue" -> "B accepts"
"A accepts" -> "Chosen"
"B accepts" -> "Chosen"
"Chosen" -> "Announcement lost"
```

## Recover evidence before proposing again

Phase one sends `Prepare(ballot)`. An acceptor promises to reject smaller ballots and returns its highest accepted ballot and value, if any. Once a proposer has promises from a majority it must use the value associated with the largest accepted ballot it heard. Only when none report an acceptance may it freely choose its own valid value. Counting how many replies mention each color is unsafe.

Phase two sends `Accept(ballot,value)`. Acceptors honor their promises and persist their decision before replying. A higher prepare can interrupt a lower attempt. `PUT /release-slots/42` returns only after choice is established. `GET /release-slots/42` consults learned state or drives safe recovery. Learn through authenticated evidence and forbid a proposer from reusing a ballot for a different value.

```dot
"Prepare 2" -> "B reports 1 blue"
"Prepare 2" -> "C reports empty"
"B reports 1 blue" -> "Carry blue forward"
"C reports empty" -> "Carry blue forward"
"Carry blue forward" -> "B and C accept 2 blue"
```

## Worked example

With three acceptors, two suffice. A and B accept blue in ballot 1. B and C promise ballot 2. B is the only overlapping acceptor, and its report constrains the new proposer even though C knows nothing. At 500 slots/s peak, sending both phases to all three voters gives 3,000 outbound requests/s. With 100-byte prepares and 500-byte accepts that is 900 KB/s before replies. At 50 slots/s average and 500 bytes of retained state per slot, each voter adds 2.16 GB/day without compaction.

The program models one slot and a sequential proposer per unique integer ballot. Acceptor fields stand in for durable records. It includes a delayed lower ballot and an unsuccessful attempt to reuse a ballot.

## Implementation

Save as `hld-paxos.py` and run `python hld-paxos.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass
class Acceptor:
    promise: int = 0
    accepted: tuple | None = None

    def prepare(self, ballot):
        if ballot < self.promise:
            return False, None
        self.promise = ballot
        return True, self.accepted

    def accept(self, ballot, value):
        if ballot < self.promise:
            return False
        if self.accepted and self.accepted[0] == ballot:
            return self.accepted[1] == value
        self.promise = ballot
        self.accepted = ballot, value
        return True

nodes = {name: Acceptor() for name in "ABC"}

def propose(ballot, desired, reachable):
    voters = [nodes[k] for k in sorted(set(reachable))]
    answers = [a.prepare(ballot) for a in voters]
    if sum(ok for ok, _ in answers) < 2:
        return None
    past = [pair for ok, pair in answers if ok and pair]
    value = max(past)[1] if past else desired
    yes = sum(a.accept(ballot, value) for a in voters)
    return value if yes >= 2 else None

assert propose(1, "blue", "AB") == "blue"
print("recovered", propose(2, "green", "BC"))
assert not nodes["B"].accept(1, "blue")
assert not nodes["C"].accept(2, "green")
assert propose(3, "green", "A") is None
print([node.accepted for node in nodes.values()])
```

```text
recovered blue
[(1, 'blue'), (2, 'blue'), (2, 'blue')]
```

## Reading the result

The second proposal selects blue because B reports ballot 1. A's later promise for ballot 3 cannot establish a choice alone. The tally touches each contacted voter once per phase. A voter stores constant metadata and one value per slot. Real implementations persist promises across restarts and manage many slots.

Competing proposers can repeatedly preempt one another. A stable leader and randomized retry help progress. Multi-Paxos can amortize preparation across slots under suitable leadership. Track rejection rate, highest ballots and undecided slot age. A single database constraint is simpler for a decision confined to one transactional authority.

## Interview questions

### Can an accepted value be replaced?

A minority acceptance may be superseded if a later valid prepare quorum has no evidence requiring it. A chosen value must survive every later successful proposal.

### Why does a promise need stable storage?

Forgetting it after restart permits a delayed request from a smaller ballot to be accepted after the node promised otherwise.

### Why is one overlapping reply enough even after many rounds?

Every later successful prepare intersects a choosing quorum. The highest accepted evidence carries that value forward inductively because intervening proposals were themselves constrained by the same rule.

## Revision

Separate acceptance, majority choice and learning. Prepare a fresh ballot, preserve the highest accepted evidence and retry without weakening promises.
