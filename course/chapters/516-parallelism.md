{"id": "parallelism", "p": "book", "g": "Computer architecture", "title": "Concurrency and parallelism", "level": "Intermediate", "tags": ["Splitting work and knowing when to stop", "Computer architecture"], "prerequisites": "Processes, contention and work queues", "related": ["workers", "races", "pipeline"], "sources": {"concurrent.futures — Launching parallel tasks — Python 3.15.3 documentation": "https://docs.python.org/3/library/concurrent.futures.html", "Cache Coherence - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/cache-coherence/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html"}, "date": "2026-12-31"}

## Splitting work and knowing when to stop

A reader imports four independent note collections. Concurrency allows several jobs to make progress over overlapping lifetimes. Parallelism means some work actually executes at the same instant. One core can interleave waiting jobs, while several cores can run independent CPU work together if the runtime and workload permit it.

A useful decomposition assigns each worker a private chunk. It computes a local result and returns it to a coordinator. The coordinator combines partial results using a well-defined reduction. This avoids a lock around every update to a shared counter. It also introduces scheduling, data transfer and merge costs.

An ideal speedup is bounded by the serial fraction. If one fifth of a job is serial and four workers divide the rest evenly, the elapsed fraction is 0.2 + 0.8 / 4 = 0.4. The ideal speedup is 2.5 before accounting for overhead. Even infinitely many workers could not exceed five on that fixed workload.

```dot
"Coordinator" -> {"Chunk A" "Chunk B" "Chunk C"}
"Chunk A" -> "Local count A"
"Chunk B" -> "Local count B"
"Chunk C" -> "Local count C"
{"Local count A" "Local count B" "Local count C"} -> "Merge counts"
```

## Worked example

Split six labels into three pairs. The first pair contains two OS labels, the next one DBMS and one AI, the last one AI and one OS. Local dictionaries never share a writable counter. Merge by adding counts for each key. The result must match one sequential pass regardless of which worker finishes first.

Save the program in a file and run it as a script. The entry-point guard lets spawned processes import the worker safely on Windows.

## Implementation

Save as `parallelism.py` and run `python parallelism.py` with Python 3.11 or newer.

```python
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

def count(chunk):
    return Counter(chunk)

def main():
    labels = ["OS","OS","DBMS","AI","AI","OS"]
    chunks = [labels[i:i+2] for i in range(0,len(labels),2)]
    total = Counter()
    with ProcessPoolExecutor(max_workers=2) as pool:
        for partial in pool.map(count, chunks):
            total.update(partial)
    print(sorted(total.items()))
    assert total == Counter(labels)
    print("ideal speedup", 1/(.2 + .8/4))

if __name__ == "__main__":
    main()
```

```text
[('AI', 2), ('DBMS', 1), ('OS', 3)]
ideal speedup 2.5
```

## Reading the result

The example requests at most two worker processes for three chunks. The speedup calculation is a separate four-worker assumption. Counting n labels takes expected O(n) aggregate work plus merging local keys. The example materializes all chunks, using O(n) additional references before serialization. For six labels process startup likely dominates. Measure throughput on representative inputs and tune chunk size before expecting acceleration.

## A second case · Coherence, atomics and false sharing

A coherent cache system coordinates ownership of memory lines among cores. To modify a line, a core generally needs exclusive write permission. If two cores update separate words inside the same line, each can invalidate the other’s copy despite touching a different variable. This is false sharing.

Two cores alternate 20 stores to their own counters. The first acquires the shared line and the next 19 stores each change ownership. Placing the counters on distinct lines eliminates those transfers after each core obtains its own line in this model.

Atomics establish specified access guarantees but do not remove contention over a cache line. Padding consumes memory, so profile the write-heavy data first.

## Interview questions

### Why are processes useful for CPU-bound Python code?

Separate processes can execute Python bytecode on different cores even when a conventional CPython interpreter limits concurrent bytecode execution within one process.

### Why can more workers hurt?

Serialization, scheduling, memory bandwidth and load imbalance can outweigh the saved compute time.

### How should a failed chunk be retried?

Give each chunk a stable identity, store its completed result once and merge only one result per identity. Blindly adding the same partial twice inflates counts.

## Revision

Distinguish overlapping activity from simultaneous execution. Partition work, specify the reduction, bound speedup and compare against a sequential reference.
