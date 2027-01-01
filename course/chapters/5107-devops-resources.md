{"id": "devops-resources", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Resource usage and logs", "level": "Intermediate", "tags": ["Tell a burst of work from retained memory", "Systems for developers"], "prerequisites": "Python lists and loops", "related": ["devops-processes", "mern-streams"], "sources": {"tracemalloc — Trace memory allocations — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/tracemalloc.html", "logging — Logging facility for Python — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/logging.html"}, "date": "2027-01-01"}

## Tell a burst of work from retained memory

The planner imports the same 48 study records every night. A memory graph spikes on each run. One engineer wants to double the machine size. Another suspects a leak. A peak alone cannot distinguish a temporary workspace from a list of records that survives every import. Measure both the busiest instant and what is still held after a batch.

Memory allocated for live objects has a different lifetime from pages the operating system charges to the process. Python's allocation tracer records traced blocks and their sizes. Resident set size counts resident pages and may include libraries, allocator arenas and native allocations beyond that tracer. CPU time describes work performed by the process, while elapsed time includes waiting. Compare these measurements for the same interval and the same completed work.

## Give a resource sample context

Emit one structured log line per experiment with the stage, row count and resource result. An operator can group by stage without parsing English sentences. Leave note text and account identifiers out. Excessive per-record logging can itself dominate an import.

The picture follows two consumers of identical records. The first holds all payloads through the end of the batch. The second extracts the byte count and lets each payload go. A final read of the counter checks that both handled the same input.

```dot
"48 payloads" -> "Append to list" [label="keep references"]
"48 payloads" -> "Accumulate size" [label="consume one"]
"Append to list" -> "Measure live bytes"
"Accumulate size" -> "Measure live bytes"
"Measure live bytes" -> "Compare equal work"
```

## Worked example

Each payload contains 32 KiB or 32,768 bytes. Sixteen records require 512 KiB for payload data alone. Holding all three groups of sixteen requires 1,572,864 bytes, excluding list and object overhead. A streaming consumer should retain far less when it reaches the measurement point. Measure the difference with a generous one MiB threshold to avoid depending on an exact allocator layout.

The empty case tests a job with no records. It should report zero bytes processed regardless of buffering. No input files or packages are required.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import json, logging, sys, tracemalloc

logging.basicConfig(stream=sys.stdout, format="%(message)s", level=logging.INFO)

def sample(rows, retain):
    saved = []
    total = 0
    tracemalloc.start()
    try:
        for _ in range(rows):
            payload = bytearray(32768)
            total += len(payload)
            if retain:
                saved.append(payload)
            del payload
        current, peak = tracemalloc.get_traced_memory()
        assert peak >= current
        assert len(saved) == (rows if retain else 0)
        return total, current, peak
    finally:
        tracemalloc.stop()

for n in (0, 48):
    held, streamed = sample(n, True), sample(n, False)
    assert held[0] == streamed[0] == n * 32768
    large = held[1] - streamed[1] > 1024 * 1024
    assert large == bool(n)
    logging.info(json.dumps(dict(stage="import", rows=n, bytes=held[0],
                                 excess_over_mib=large)))
```

```text
{"stage": "import", "rows": 0, "bytes": 0, "excess_over_mib": false}
{"stage": "import", "rows": 48, "bytes": 1572864, "excess_over_mib": true}
```

## Reading the result

The recorded boolean turns a noisy measurement into a testable property. The retained path deliberately holds references at the instant of sampling. Both paths release their local data on return. A larger live set here establishes a buffering cost. To diagnose a leak compare repeated, equivalent post-cleanup samples and inspect allocation snapshots for growing call sites.

Streaming bounds the payload working set when downstream consumers keep up. If the next stage queues every item, memory simply moves. Cap outstanding work, record the queue depth and compare elapsed time before setting a limit. Run the exercise as its own process so it owns the tracer.

## Interview questions

### Why can resident memory stay high after freeing objects?

An allocator may keep reusable pages. Compare traced live blocks and process measurements over repeated cycles. Investigate native allocations if the two diverge.

### What would an unexpectedly slow import with low CPU suggest?

It may be waiting on storage or a downstream queue. Measure time around those calls. If CPU time rises with elapsed time instead, profile the transformations.

### How do you pick a batch size with a memory limit?

Subtract baseline and safety margin, measure incremental peak cost under realistic concurrency, then test several batch sizes. Variable payloads require a byte limit as well as a row limit.

## Revision

Measure equivalent work. Record units and stage. Compare live, peak and post-cleanup memory. Check for buffering at every boundary.
