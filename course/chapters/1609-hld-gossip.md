{"id": "hld-gossip", "p": "system", "g": "Distributed systems", "title": "Gossip", "level": "Advanced", "tags": ["Spread membership changes without a broadcast bottleneck", "Distributed systems"], "prerequisites": "Membership, message loss and versioned updates", "related": ["hld-vector", "hld-consensus"], "sources": {"Das, Gupta and Motivala · SWIM": "https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf", "Amazon · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf"}, "date": "2027-01-01"}

## Spread membership changes without a broadcast bottleneck

A media cluster has 2,000 workers. Each wants to avoid sending new tasks to a draining peer. Requiring every worker to contact every other worker once a second creates nearly four million messages per second before replies. Sending all updates through one coordinator reduces the number of senders but makes the coordinator responsible for handling every join and departure at once.

Gossip distributes information through repeated exchanges between a small number of peers. A node receiving a new fact can forward it during later rounds. A push sends updates, a pull asks a peer for missing information and a push-pull exchange does both. Knowledge spreads gradually. Two healthy dispatchers can legitimately disagree while a change travels.

```dot
"Maintenance event" -> "Central broadcaster"
"Central broadcaster" -> "Rack 1"
"Central broadcaster" -> "Rack 2"
"Central broadcaster" -> "Slow rack"
"Slow rack" -> "Queued updates"
```

## Give every update a version and a repair path

Let each worker own `record(node,incarnation,sequence,status)`. The incarnation increases durably on restart. Sequence increases within that lifetime. A recipient compares the pair lexicographically and retains the newer record. This works for a single authoritative writer per node. Independent failure suspicions from observers require additional rules. SWIM separates detecting failures from disseminating membership changes and uses suspicion to allow refutation.

An authenticated `POST /membership/exchange` can carry a summary plus bounded recent changes. Periodic repair compares summaries and transfers missed records. `GET /workers/available` returns the local view. A destination still checks whether it can accept work. Retain leave markers long enough to keep a delayed record from reviving a retired identity. A current owner check remains necessary for exclusive work.

```dot
"Worker A" -> "B learns drain"
"Worker A" -> "C learns drain"
"B learns drain" -> "D learns drain"
"C learns drain" -> "E learns drain"
"E learns drain" -> "Repair D after loss"
```

## Worked example

With fan-out three, 2,000 nodes contact 6,000 peers in total each second. At 400 bytes per message the one-way payload is 2.4 MB/s cluster-wide. A 96-byte entry per member occupies 192 KB per node before map overhead. Sending the entire table to three peers each second would instead cost 1.152 GB/s across the cluster. The smaller budget assumes bounded deltas.

The example exchanges one worker's record on a fixed schedule so the loss and repair are reproducible. Production chooses diverse peers and repeats independently. An out-of-date record arrives with a high sequence from an older incarnation.

## Implementation

Save as `hld-gossip.py` and run `python hld-gossip.py` with Python 3.11 or newer.

```python
def merge(local, incoming):
    for node, record in incoming.items():
        prior = local.get(node)
        if prior is None or record[:2] > prior[:2]:
            local[node] = record
        elif record[:2] == prior[:2] and record != prior:
            raise ValueError("version collision")

views = {key: {} for key in "ABCDE"}
views["A"]["A"] = (3, 1, "draining")
views["D"]["A"] = (2, 99, "ready")
rounds = [[("A", "B"), ("A", "C")],
          [("B", "D"), ("C", "E")],
          [("E", "D")]]
for number, pairs in enumerate(rounds, 1):
    before = {k: v.copy() for k, v in views.items()}
    for sender, receiver in pairs:
        if number == 2 and receiver == "D":
            continue
        merge(views[receiver], before[sender])
    print(number, [k for k, v in views.items() if v == views["A"]])

merge(views["D"], {"A": (2, 100, "ready")})
assert all(view == views["A"] for view in views.values())
print("D sees", views["D"]["A"])
```

```text
1 ['A', 'B', 'C']
2 ['A', 'B', 'C', 'E']
3 ['A', 'B', 'C', 'D', 'E']
D sees (3, 1, 'draining')
```

## Reading the result

A spreads the record to B and C. The planned delivery to D is lost. E repairs D in round three. The delayed sequence 100 cannot outweigh incarnation 3. Applying a delta of k records costs expected O(k) local work. The round snapshots impose extra copying solely to make the teaching trace synchronous.

Random mixing can spread a fact quickly in a well-connected population, but a partition can prevent convergence indefinitely. Monitor sampled version gaps, repair traffic and peer diversity. Verify identity on changes and cap exchange size. For billing decisions or exclusive shard grants, use an authoritative decision service. Gossip is useful when stale hints can be corrected at the destination.

## Interview questions

### Why can increasing fan-out slow convergence?

Added traffic can saturate links, delay probes and cause retransmission. Measure spread time and packet loss together.

### How does a returning node avoid replaying an obsolete state?

Use a fresh durable incarnation, fetch a current snapshot from healthy peers and reject records from previous lifetimes.

### Why separate suspicion from a self-reported drain?

A drain is a decision by the owner. Suspicion is an observer's uncertain inference about connectivity. Letting a single observer overwrite owner state can evict healthy machines during a local outage.

## Revision

Bound the exchange, version the facts and repair missed changes. Use local membership to guide routing and verify consequential decisions separately.
