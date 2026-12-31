{"id": "workers", "p": "book", "g": "Operating systems", "title": "Processes and threads", "level": "Beginner", "tags": ["Choosing an isolation boundary", "Operating systems"], "prerequisites": "Variables, functions and stacks", "related": ["pcb", "races"], "sources": {"Process Control Block in OS - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/process-control-block-in-os/", "Copy on Write - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/copy-on-write/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html"}, "date": "2026-12-31"}

## Choosing an isolation boundary

A PDF reader needs a parser and a thumbnail renderer. Threads can pass an in-memory image reference cheaply because they share an address space. Processes offer stronger fault isolation. A parser crash in a separate worker can leave the reader responsive, although the parent must detect failure and replace the worker.

A process groups resources such as memory mappings and open handles. Each thread has a sequence of instructions, registers, stack and scheduling state. A stack is private by convention for normal local variables. Another thread can still reach an object on that stack if given a valid reference. Ownership discipline matters even when the language makes local names look isolated.

|Decision|Threads|Processes|
|---|---|---|
|Share a large image|Pass a reference with lifetime rules|Use shared memory or transfer bytes|
|Recover from failure|Account for shared state corruption|Restart worker and replay a request|
|Coordinate writes|Locks or ownership transfer|Messages or synchronized shared storage|

```dot
"Reader process" -> {"UI thread" "Rendering thread"}
{"UI thread" "Rendering thread"} -> "Shared cache"
"Reader process" -> "Request channel" -> "Parser process"
```

## Worked example

Give the same list first to a child process created with spawn and then to a thread. The child receives a serialized copy. Joining waits for completion but does not copy mutated objects back. The thread receives the original reference. Use a single writer at each stage so there is no ordering ambiguity.

## Implementation

Save as `workers.py` and run `python workers.py` with Python 3.11 or newer.

```python
from multiprocessing import get_context
from threading import Thread

def append_one(items):
    items.append(1)

if __name__ == "__main__":
    items = []
    child = get_context("spawn").Process(target=append_one, args=(items,))
    child.start()
    child.join()
    assert child.exitcode == 0 and items == []
    print("After process", items)
    thread = Thread(target=append_one, args=(items,))
    thread.start()
    thread.join()
    assert items == [1]
    print("After thread", items)
```

```text
After process []
After thread [1]
```

## Reading the result

The main guard prevents the spawned interpreter from creating a new child while importing the script. Serializing a list of n small elements takes O(n) work. Passing a reference costs O(1), excluding startup and any synchronization. A long-lived worker pool spreads startup cost over many requests.

## A second case · Fork, exec and copy-on-write

After fork, writable private mappings can initially point to the same physical frames with writes protected. On a write fault the kernel gives the writer a private copy if the frame is still shared. Successful exec loads another program under the existing process ID and discards the old mappings.

A child writes to 10 of 64 shared pages. There are now 54 shared frames plus 20 private frames. Rewriting one of those ten pages a thousand times creates no further copies in this example.

Forking before exec can still cost time because mappings must be managed. Shared writable mappings intentionally behave differently.

## Interview questions

### Does thread concurrency guarantee parallel CPU execution?

The runtime and workload decide. A standard GIL-enabled CPython interpreter generally serializes Python bytecode within one interpreter while allowing overlap during blocking I/O.

### Can separate processes share memory?

Yes. Explicit shared mappings can expose the same physical pages. The program must then arrange synchronization and lifetime management.

### When would a process pool be slower?

Tiny jobs with large serialized arguments can spend more time in transport and startup than computation. Measure end-to-end latency and test batching.

## Revision

Separate ownership of resources from execution state. Choose the boundary using transfer cost, failure recovery and synchronization obligations.
