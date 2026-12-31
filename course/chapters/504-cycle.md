{"id": "cycle", "p": "book", "g": "Computer architecture", "title": "Instruction cycle", "level": "Intermediate", "tags": ["Tracing the program counter through a loop", "Computer architecture"], "prerequisites": "Registers and basic arithmetic", "related": ["cpu", "pipeline"], "sources": {"Primary Instruction Cycles - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/different-instruction-cycles/", "Addressing Modes - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-organization-architecture/addressing-modes-1/"}, "date": "2026-12-31"}

## Tracing the program counter through a loop

A processor must know which instruction to execute next even when a loop changes direction. In a simple sequential model the program counter supplies the instruction address. Fetch reads the instruction. Decode identifies the operation and operands. Execution calculates a value or address. Memory operations access data, and writeback updates architectural state.

These are conceptual responsibilities. Many implementations overlap them, break instructions into smaller operations or retire several instructions per cycle. The observable effect must still follow the architecture's rules. A conditional branch selects a target or the sequential successor based on the current condition.

Use a precise next-counter rule for tracing. Here each instruction occupies one list slot, targets are absolute indices and a branch tests the accumulator directly. Real machines often use byte addresses, relative displacements and flags or explicit register comparisons.

```dot
"PC 0 · load 3" -> "PC 1 · subtract 1"
"PC 1 · subtract 1" -> "PC 2 · test"
"PC 2 · test" -> "PC 1 · subtract 1" [label="nonzero"]
"PC 2 · test" -> "PC 3 · halt" [label="zero"]
```

## Worked example

Starting at zero, LOAD sets the accumulator to 3. Three trips through SUB and JNZ reduce it to 2, 1 and 0. The first two branches return to slot 1. The final one falls through to HALT. There are four static instruction slots but eight executed instructions counting HALT.

## Implementation

Save as `cycle.py` and run `python cycle.py` with Python 3.11 or newer.

```python
program = [("LOAD",3), ("SUB",1), ("JNZ",1), ("HALT",0)]
pc = acc = 0
visited = []
for step in range(20):
    if not 0 <= pc < len(program):
        raise ValueError("bad PC")
    op, arg = program[pc]
    visited.append(pc)
    pc += 1
    if op == "LOAD":
        acc = arg
    elif op == "SUB":
        acc -= arg
    elif op == "JNZ":
        if acc:
            pc = arg
    elif op == "HALT":
        break
    else:
        raise ValueError(op)
else:
    raise RuntimeError("step limit")
print(visited)
print("acc", acc, "instructions", len(visited))
assert visited == [0,1,2,1,2,1,2,3] and acc == 0
```

```text
[0, 1, 2, 1, 2, 1, 2, 3]
acc 0 instructions 8
```

## Reading the result

Recording the current slot before incrementing avoids an off-by-one trace. The branch overwrites the proposed successor only when taken. The guard prevents a malformed program from running indefinitely and rejects Python's negative indices. For k executed instructions the interpreter takes O(k) time and stores O(k) trace entries. Without logging it needs constant machine state for this example.

## A second case · Instruction cycles and CPI

Fetching, decoding and executing instructions consumes processor cycles. Average cycles per instruction, or CPI, weights each instruction class by how often it runs and includes delays such as stalls in a measured workload. Multiply the dynamic instruction count by CPI to obtain cycles, then divide by cycles per second.

One billion instructions at CPI two need two billion cycles. At 2 GHz that takes one second. A 3 GHz CPU breaks even at CPI three. Raising its CPI to four makes it take about 1.33 seconds.

Different compilers or instruction sets can change the instruction count. Compare elapsed time for the same work before declaring one processor faster.

## Interview questions

### Why count eight instructions for a four-slot program?

Static size counts encoded instructions. Dynamic count includes repeated visits along the execution path.

### Is every instruction exactly one cycle?

The instruction set defines effects. Implementation, data dependencies and memory delays determine timing.

### Why might the fetched instruction never retire?

A speculative control prediction can be wrong. The processor discards younger work from the incorrect path before it commits architectural changes.

## Revision

Record the old PC, operand values, result and chosen successor. Count dynamic instructions before applying cycles per instruction.
