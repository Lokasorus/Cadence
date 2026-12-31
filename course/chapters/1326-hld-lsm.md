{"id": "hld-lsm", "p": "system", "g": "Databases", "title": "LSM", "level": "Advanced", "tags": ["Read the newest value across immutable sorted runs", "Databases"], "prerequisites": "Sorted runs, binary search and write-ahead logs", "related": ["hld-wal", "hld-btrees", "hld-wide"], "sources": {"Storage Engine | Apache Cassandra Documentation": "https://cassandra.apache.org/doc/latest/cassandra/architecture/storage-engine.html", "PostgreSQL: Documentation: 19: 65.1. B-Tree Indexes": "https://www.postgresql.org/docs/current/btree.html"}, "date": "2026-12-31"}

## Read the newest value across immutable sorted runs

A sensor store ingests frequent corrections to the same device records. Updating a disk page for every random key can scatter writes across the dataset. A log-structured merge tree buffers updates in memory and periodically writes sorted immutable files. A later background process merges files. This turns many small updates into larger writes, but moves work into reads and compaction.

A typical durable write first records sufficient recovery information in a commit log and updates a memory table. A flush creates an immutable sorted run, often called an SSTable. Multiple runs can contain different versions of the same key. A point lookup must select the latest applicable version. A deletion can also be a record. A tombstone marks the absence of a value at a newer version than older copies.

```dot
"Old run: A = 10" -> "Search for A"
"New run: delete A" -> "Search for A"
"Search for A" -> "Newest record wins"
```

## Make compaction preserve visible results

`PUT /devices/{id}/latest` checks device identity and validates an update sequence. `DELETE` records a tombstone and `GET` returns the newest visible record or absence. For this model use `entry(key,sequence,value_or_tombstone)` with a single increasing sequence and no historical snapshots. Real engines can have more complex timestamp, merge and visibility rules.

The storage engine merges runs and publishes the new file set atomically after durable output is ready. Keep old files until existing readers release them. A partial merge that drops a tombstone can reveal an older value in an unmerged file. With replicas, an offline copy may also return an old value. Reclaim tombstones only under the engine's rules for covered data, snapshots and replica repair.

```dot
"Commit log" -> "Memory table" -> "Sorted flush"
"Sorted flush" -> "Merge selected runs"
"Earlier run" -> "Merge selected runs"
"Merge selected runs" -> "New immutable run"
"New immutable run" -> "Publish file set"
```

## Worked example

Flush A=10 and B=20. Then delete A and flush again. The latest lookup for A must report missing. Compact only the last run and deliberately compare with a version that discards its deletion. The broken version reveals 10. A full merge in this single-copy, snapshot-free model can remove both the old value and the tombstone together.

At 25,000 updates/s and 200 bytes each, logical ingress is 5 MB/s. If observed device write amplification is six, physical writes average 30 MB/s under that workload. A day of distinct new payload at the logical rate is 432 GB. Overwrites can reduce live data while temporary compaction files still require free space.

## Implementation

Save as `hld-lsm.py` and run `python hld-lsm.py` with Python 3.11 or newer.

```python
from bisect import bisect_left

def lookup(runs, key):
    best = (-1, None)
    for run in runs:
        i = bisect_left(run, (key,))
        if i < len(run) and run[i][0] == key:
            _, seq, value = run[i]
            if seq > best[0]:
                best = (seq, value)
    return best[1]

def compact(runs, drop_deletes=False):
    latest = {}
    for run in runs:
        for key, seq, value in run:
            if key not in latest or seq > latest[key][0]:
                latest[key] = (seq, value)
    return [(key,seq,value) for key,(seq,value) in sorted(latest.items())
            if not drop_deletes or value is not None]

old = [("A",1,10), ("B",2,20)]
new = [("A",3,None), ("B",4,25)]
safe = [old, compact([new])]
broken = [old, compact([new], True)]
full = [compact([old,new], True)]
print("partial", lookup(safe,"A"), lookup(safe,"B"))
print("unsafe", lookup(broken,"A"))
print("full", full)
for key in ("A","B","C"):
    assert lookup(safe,key) == lookup(full,key)
```

```text
partial None 25
unsafe 10
full [[('B', 4, 25)]]
```

## Reading the result

The partial merge retains the deletion. The unsafe version returns an obsolete value. The full merge keeps only B=25. Each input run here contains at most one record per key. The lookup searches r sorted runs of at most m entries in O(r log(m+1)) time. Real engines use file bounds, indexes and probabilistic membership filters to skip many unnecessary reads.

This illustrative merge uses O(u) memory for u distinct keys and sorts them in O(u log u) after scanning the input. A production merge can stream ordered inputs through a heap. Monitor pending compaction bytes, file counts, read amplification, write stalls and disk headroom. A failed merge should leave the previous durable file set readable.

## Interview questions

### Why retain a separate log when files are immutable?

Recent accepted writes may still live only in a memory table. Recovery can replay the durable log to reconstruct them until a safe flush makes those records unnecessary.

### How does a membership filter help?

A correctly maintained filter can rule out a key in a file and save an I/O. A possible match still needs verification. It cannot decide which of several matching versions is authoritative.

### When might a B-tree be preferable?

A workload dominated by predictable point reads or ordered scans with limited background I/O may benefit from fewer overlapping structures. Benchmark read tails and sustained write maintenance on the target hardware.

## Revision

Buffer writes and flush sorted runs. Preserve the newest visible record during compaction and account for deletion history before reclaiming space.
