{"id": "hld-leader", "p": "system", "g": "Distributed systems", "title": "Leader election", "level": "Advanced", "tags": ["Elect a coordinator and retire stale authority", "Distributed systems"], "prerequisites": "Consensus, timeouts and replicated state", "related": ["hld-consensus", "hld-queues"], "sources": {"AWS Builders’ Library · Leader election": "https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/", "Ongaro and Ousterhout · In Search of an Understandable Consensus Algorithm": "https://raft.github.io/raft.pdf", "Kubernetes · Leases": "https://kubernetes.io/docs/concepts/architecture/leases/"}, "date": "2027-01-01"}

## Elect a coordinator and retire stale authority

A maintenance scheduler launches one nightly compaction per shard. A single scheduler is easy to reason about until its host disappears. Starting a standby after ten seconds sounds safe, yet a paused process can resume with its old local state and issue work alongside the replacement. Election picks a coordinator. Enforcement determines which requests a resource will honor.

An election term is a monotonically increasing logical epoch. A candidate starts a higher term and asks distinct voters for support. In a fixed membership, one durable vote per term and intersecting majorities prevent two different candidates from both winning that term. Different terms may have different winners. A node that has not heard the newer term can still believe it leads.

```dot
"Active scheduler pauses" -> "Standby times out"
"Standby times out" -> "New scheduler sends"
"Active scheduler pauses" -> "Old scheduler resumes"
"Old scheduler resumes" -> "Duplicate work"
"New scheduler sends" -> "Duplicate work"
```

## Keep election state separate from work state

Voters persist `currentTerm,votedFor` before replying to an authenticated vote request. A higher term clears the previous term's vote. A repeated request from the same candidate is safe to answer again. A lower term is rejected. Randomizing election timeouts reduces repeated split votes. A timeout triggers an attempt and gives no direct permission to launch work.

After winning, establish the new epoch at the resource before announcing readiness. `POST /runs` carries shard, date, operation ID and epoch. Compare the epoch and update job state atomically. A unique shard-date key absorbs a retry even from a newer coordinator. `GET /runs/{id}` reads the actual accepted job. A replicated log also needs a candidate freshness check to preserve committed entries. The program isolates voting with equal log histories.

```dot
"Term 7 split" -> "Random delay"
"Random delay" -> "Term 8 majority"
"Term 8 majority" -> "Register epoch 8"
"Register epoch 8" -> "Accept term 8"
"Term 7 request" -> "Reject stale epoch"
```

## Worked example

Consider four voters. In term 7, A and B support A while C and D support C. Two votes cannot reach the required three. When C times out first in term 8 it wins B, C and D. A delayed term 7 request must fail at B, even after B restarts.

With 200 independent groups and a leader contacting three followers twice per second, there are 1,200 heartbeat requests/s. At 120 bytes each that is 144 KB/s before replies. A budget of 256 bytes per voter per group reserves about 205 KB of election metadata across four voters. Repeated simultaneous elections add burst traffic and persistent writes.

## Implementation

Save as `hld-leader.py` and run `python hld-leader.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing
from tempfile import TemporaryDirectory
from pathlib import Path

def request(path, voter, term, who):
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        old, choice = db.execute("SELECT term,choice FROM votes WHERE id=?",
                                 (voter,)).fetchone()
        if term < old or (term == old and choice != who):
            return False
        db.execute("UPDATE votes SET term=?,choice=? WHERE id=?",
                   (term, who, voter))
        return True

with TemporaryDirectory() as temp:
    path = Path(temp) / "votes.db"
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE votes(id TEXT PRIMARY KEY, term INTEGER, choice TEXT)")
    db.executemany("INSERT INTO votes VALUES(?,0,NULL)", [(v,) for v in "ABCD"])
    db.commit()
    db.close()
    def tally(group, term, who):
        return sum(request(path, v, term, who) for v in set(group))
    print("term 7", tally("AB", 7, "A"), tally("CD", 7, "C"))
    assert tally("ABCD", 7, "A") == 2
    print("term 8", tally("BCDD", 8, "C"))
    assert not request(path, "B", 7, "A")
    assert not request(path, "B", 8, "A")
    print("late vote refused")
```

```text
term 7 2 2
term 8 3
late vote refused
```

## Reading the result

The election records survive closing and reopening the database on every vote. Counting unique IDs prevents D's repeated acknowledgement from creating a fourth vote. The file represents four logical stores on one machine and offers no host-level redundancy. A candidate uses linear messages and tally space in group size per election.

Investigate term growth alongside disk latency, scheduler pauses and network delay. Make election timeouts comfortably exceed normal heartbeat variation, then test failover duration. Where work partitions naturally, assigning independent owners per shard limits the consequences of a failed leader. A managed coordination service can remove the need to implement elections in application code.

## Interview questions

### Why does adding a fourth voter to three fail to improve crash tolerance?

The majority grows from two to three. Both groups can lose one voter and still make progress.

### Can a healthy leader lose its role?

Yes. Slow communication or a pause can trigger an election elsewhere. A leader that learns of a newer term must step down.

### What if the old scheduler sent work before the new term was registered?

Epoch checks cannot undo an already accepted operation. Reconcile durable run records and enforce a unique business key across terms.

## Revision

Timeouts initiate elections. Durable votes establish a winner within one term. Resource-side checks and stable job identity protect work during a change of leader.
