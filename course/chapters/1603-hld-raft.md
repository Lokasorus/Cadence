{"id": "hld-raft", "p": "system", "g": "Distributed systems", "title": "Raft", "level": "Advanced", "tags": ["Explain why a replicated entry can still be uncommitted", "Distributed systems"], "prerequisites": "Consensus, terms, log prefixes and majority voting", "related": ["hld-consensus", "hld-leader", "hld-wal"], "sources": {"Ongaro and Ousterhout · In Search of an Understandable Consensus Algorithm": "https://raft.github.io/raft.pdf", "Google SRE · Managing Critical State": "https://sre.google/sre-book/managing-critical-state/"}, "date": "2027-01-01"}

## Explain why a replicated entry can still be uncommitted

A configuration service replicates routing rules to five machines. The new leader discovers a rule from an earlier term and copies it to a third machine. Can it immediately tell clients the rule is permanent? Raft imposes an extra condition on how leaders advance the commit index by counting replicas. Ignoring that condition can expose a change that a later leader removes.

A log entry has a position called its index, the term in which the leader created it and a command. Leaders append new commands locally and replicate them with AppendEntries. Each request identifies the preceding index and term. A follower rejects an inconsistent prefix. Once a matching prefix is found, conflicting uncommitted entries can be replaced with the leader's suffix. A committed entry must survive every future legitimate election.

```dot
"Term 2 rule" -> "Copied in term 4"
"Copied in term 4" -> "Three replicas"
"Three replicas" -> "Unsafe early reply"
```

## Connect election freshness to commitment

A voter compares the candidate's last log term to its own, breaking ties with last index. A longer history ending in an older term can lose to a shorter history ending in a newer term. A term 3 conflicting suffix on another server can therefore threaten an old term 2 entry merely copied to a majority during term 4. The term 4 leader must first replicate an entry from its own term to a majority to commit by counting.

For `PUT /rules/R`, append `entry(index,term,requestId,rule)` and maintain each follower's confirmed matching index. Advance commit to an eligible current-term index, apply the whole committed prefix in order and return the stored result. A newly elected leader can append a no-op to establish this boundary. For a linearizable `GET /rules/R` also establish current leadership through an appropriate read protocol and wait for local application through the read index.

```dot
"Leader log" -> "Find matching prefix"
"Find matching prefix" -> "Repair follower suffix"
"Repair follower suffix" -> "Majority through term 4"
"Majority through term 4" -> "Commit prefix"
"Commit prefix" -> "Apply in order"
```

## Worked example

Let the leader log have terms 1, 2 and 4 at indexes 1, 2 and 3. Matching indexes 3, 2, 2, 1 and 1 prove only index 2 has three copies. Its term is 2, so the leader leaves commit at 1. Once two followers catch up to 3, the whole prefix commits.

At 1,000 200-byte changes/s peak, four outgoing copies need 800 KB/s before framing. At 100/s average the log grows 1.728 GB per replica daily. A snapshot must include its last included index and term so later replication can check the boundary. This code implements prefix repair and commit selection for a fixed leader, with index zero as a sentinel.

## Implementation

Save as `hld-raft.py` and run `python hld-raft.py` with Python 3.11 or newer.

```python
def replicate(log, committed, previous, term, incoming):
    if previous >= len(log) or log[previous][0] != term:
        return False
    for index, record in enumerate(incoming, previous + 1):
        if index < len(log) and log[index][0] != record[0]:
            if index <= committed:
                raise ValueError("would overwrite committed entry")
            del log[index:]
        if index == len(log):
            log.append(record)
    return True

def advance(log, term, matched, committed):
    majority = len(matched) // 2 + 1
    candidate = sorted(matched, reverse=True)[majority - 1]
    if candidate > committed and log[candidate][0] == term:
        return candidate
    return committed

leader = [(0, ""), (1, "base"), (2, "rule"), (4, "noop")]
follower = leader[:2] + [(3, "other")]
assert not replicate(follower, 1, 2, 2, leader[3:])
assert replicate(follower, 1, 1, 1, leader[2:])
assert follower == leader
old = advance(leader, 4, [3, 2, 2, 1, 1], 1)
new = advance(leader, 4, [3, 3, 3, 1, 1], old)
assert (old, new) == (1, 3)
print("commit", old, "then", new)
print([command for _, command in follower[old + 1:new + 1]])
```

```text
commit 1 then 3
['rule', 'noop']
```

## Reading the result

The example uses two independent traces. The follower first rejects a mismatched predecessor and accepts a replacement after the base. Separately, the middle matching index moves from 2 to 3. Log terms never decrease in a valid leader log, so checking the majority candidate suffices here. Sorting n indexes costs O(n log n). Repair costs work proportional to the replaced and incoming suffixes.

This omits durable RPC handling, elections, membership changes and snapshot transport. Authenticate peers and persist changes before acknowledging them. Monitor replication gaps, apply lag and term churn. For coordination in an application, an established replicated store is often safer than implementing Raft anew.

## Interview questions

### Why can a follower reject a heartbeat?

An empty AppendEntries still carries a predecessor check and a term. A missing prefix or stale leader invalidates that request.

### Can a committed operation be absent on two servers?

Yes. Three of five can establish commitment under the protocol while two lag. Those two need recovery before serving reads that require the entry.

### Why can a leader's local read be stale?

A partitioned leader may be unaware that another majority has elected a successor. Confirm leadership and wait for the state machine to catch up before answering a strong read.

## Revision

Verify the prefix, count confirmed matches and require the leader's term for direct commitment. Applying a committed prefix is another observable step.
