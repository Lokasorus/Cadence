{"id": "privilege", "p": "book", "g": "Operating systems", "title": "User mode and kernel mode", "level": "Intermediate", "tags": ["Two execution modes, one running thread", "Operating systems"], "prerequisites": "System calls and CPU instructions", "related": ["kernel", "switching"], "sources": {"System Call - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/introduction-of-system-call/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Two execution modes, one running thread

An ordinary program can add two integers without asking anyone. Changing the active page table has consequences for every address used by the processor. Hardware restricts sensitive operations to privileged execution. The operating system supplies narrow entry points that perform checked work on behalf of callers.

A trap saves enough context to return and transfers to a handler selected through a controlled mechanism. A system call is intentional and synchronous. A page fault also occurs at an instruction but may be recoverable. A device interrupt can arrive between unrelated instructions. These events share entry machinery while demanding different return decisions.

A thread can enter the kernel and return to its own next instruction. If the requested work must wait, the scheduler may select a different thread while the first is blocked. Mode and thread identity are independent coordinates.

```dot
"User instruction" -> "Controlled kernel entry" -> "Validate operation"
"Validate operation" -> {"Return immediately" "Block caller"}
"Block caller" -> "Schedule another thread"
"Return immediately" -> "Same user thread"
```

## Worked example

Thread A makes a cached read, then requests unavailable input. Count changes of privilege separately from changes of running identity. The first request has two mode changes and no switch. In the second trace A enters the kernel, the scheduler selects B inside the kernel, and B returns to user mode.

## Implementation

Save as `privilege.py` and run `python privilege.py` with Python 3.11 or newer.

```python
def counts(trace):
    modes = switches = 0
    for (old, a), (new, b) in zip(trace, trace[1:]):
        modes += old != new
        switches += a != b
    return modes, switches

cached = [("user","A"), ("kernel","A"), ("user","A")]
blocked = cached[:2] + [("kernel","B"), ("user","B")]
print(counts(cached), counts(blocked))
assert counts(cached) == (2, 0)
assert counts(blocked) == (2, 1)
```

```text
(2, 0) (2, 1)
```

## Reading the result

The pairwise scan costs O(events). The slice creates a temporary list, which a streaming implementation can avoid by remembering only the previous state. The trace is an accounting model. Real processors can have more privilege levels and separate interrupt contexts. Counting only thread switches misses the cost of repeated kernel entries.

## A second case · Interrupts, DMA and buffering

A driver prepares a memory buffer and tells a direct memory access controller where to transfer data. The device can then transfer a block while the CPU handles other work. An interrupt can signal completion, allowing the driver to hand the completed buffer to a consumer.

For 150 bytes with a maximum block of 64, prepare transfers of 64, 64 and 22 bytes. Double buffering lets the device fill a second block while software processes the first, provided it finishes before reuse.

Descriptor count alone cannot predict speedup. Setup, bus contention and interrupt delivery take time, and software must respect buffer ownership until completion.

## Interview questions

### Does an application running as administrator execute in kernel mode?

Its ordinary instructions still run in user mode. Account permissions affect the decisions made when it asks for privileged services.

### Must every exception terminate the process?

A valid but absent page can be loaded and the instruction retried. An unauthorized memory reference may instead cause a signal or termination.

### Why must the kernel validate a user buffer even after entering privileged mode?

The hardware transition establishes where execution continues. The argument still names memory supplied by the caller, which could be invalid or change during access.

## Revision

Classify the entry cause, privilege transition and scheduling decision separately. A trap can return, retry or block.
