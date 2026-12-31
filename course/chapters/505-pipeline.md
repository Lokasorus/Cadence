{"id": "pipeline", "p": "book", "g": "Computer architecture", "title": "Pipelining", "level": "Intermediate", "tags": ["Overlapping work without consuming stale data", "Computer architecture"], "prerequisites": "Instruction phases and cycle counts", "related": ["cycle", "cpu-cache"], "sources": {"Pipelining | Set 2 (Dependencies and Data Hazard) - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/computer-organization-and-architecture-pipelining-set-2-dependencies-and-data-hazard/", "Branch Prediction in Pentium - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/branch-prediction-in-pentium/"}, "date": "2026-12-31"}

## Overlapping work without consuming stale data

Consider a five-stage pipeline with instruction fetch, decode, execute, memory and writeback. While one instruction computes, a younger instruction can decode. After filling, an ideal single-issue machine can finish one instruction per cycle even though one instruction still traverses five stages.

A data hazard appears when a consumer needs a result before it is available. Forwarding can route an arithmetic result directly to a later execution stage. A load often obtains data only at the end of the memory stage. An immediately following consumer needing that value at the start of its execute stage must wait in this model.

A structural hazard comes from contention for a resource such as a single memory port. A control hazard comes from uncertainty about the next instruction. Extra ports, scheduling and branch prediction address different causes. They do not fix every stall interchangeably.

```dot
"Load · EX at 3" -> "Load · MEM at 4" -> "Data ready after 4"
"Dependent add · decode at 3" -> "Bubble at 4" -> "Add · EX at 5"
"Data ready after 4" -> "Add · EX at 5" [label="forward"]
```

## Worked example

Three operations load R1, add R1 into R2 and independently increment R4. In order, the execute stages occur in cycles 3, 5 and 6. Writeback finishes at cycle 8. Moving the independent instruction between the load and add fills the empty slot, allowing execute cycles 3, 4 and 5 and completion at 7.

## Implementation

Save as `pipeline.py` and run `python pipeline.py` with Python 3.11 or newer.

```python
def schedule(ops):
    ready, starts = {}, []
    free = 3
    for kind, dest, inputs in ops:
        start = max([free] + [ready.get(r, 0) for r in inputs])
        starts.append(start)
        ready[dest] = start + (2 if kind == "load" else 1)
        free = start + 1
    return starts, starts[-1] + 2 if starts else 0

load = ("load","R1",["base"])
add = ("alu","R2",["R1","R3"])
inc = ("alu","R4",["R4"])
original = schedule([load, add, inc])
moved = schedule([load, inc, add])
print(original)
print(moved)
assert original == ([3,5,6],8)
assert moved == ([3,4,5],7)
```

```text
([3, 5, 6], 8)
([3, 4, 5], 7)
```

## Reading the result

The ready table stores the earliest usable cycle per destination. The next instruction waits for the issue slot and every input. With bounded operands, scheduling n operations takes expected O(n) time and O(n) trace space. The model assumes forwarding, cache hits and no competing execution units. Reordering must preserve dependencies, memory ordering and observable exceptions. It is unsafe to move arbitrary operations solely to fill bubbles.

## A second case · Pipelining and hazards

Pipelining overlaps stages of different instructions. After filling a five-stage pipeline, an ideal processor can finish one instruction each cycle. A data hazard occurs when a later instruction needs a result still being produced. Forwarding can supply it directly, but some dependencies still require stalls.

Twenty instructions taking five stages each cost 100 cycles without overlap. The pipeline needs five cycles for the first completion and another 19 for the rest. Four groups of five each add two stall cycles, raising 24 cycles to 32.

Pipelining improves throughput more directly than individual instruction latency. Resource conflicts and control hazards can create additional bubbles absent from this example.

## Interview questions

### Why does a five-stage pipeline need n + 4 ideal cycles?

The first result appears after five cycles, then each of the remaining n − 1 adds one.

### Does a deeper pipeline always improve throughput?

Shorter stages can help frequency, but latch overhead, stage imbalance and branch recovery can offset that gain.

### How would a cache miss alter this trace?

The load's value would become available later. A blocking in-order design may stall the entire pipeline, while an out-of-order core can seek independent ready work.

## Revision

Calculate when each producer makes its value available and when each consumer needs it. A bubble covers a gap between those times.
