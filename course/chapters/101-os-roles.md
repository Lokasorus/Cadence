{"id": "os-roles", "p": "book", "g": "Operating systems", "title": "OS roles and types", "level": "Beginner", "tags": ["Who gets to use the machine?", "Operating systems"], "prerequisites": "Programs, files and elapsed time", "related": ["kernel", "scheduler"], "sources": {"Operating System Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/operating-systems/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/", "InterviewBit · Operating systems": "https://www.interviewbit.com/blog/web-stories/test-your-skills-with-these-operating-system-mcqs/"}, "date": "2026-12-31"}

## Who gets to use the machine?

A phone plays music while downloading a book and responding to touch. Even with one CPU core the music can continue, provided the decoder gets enough time before each audio buffer runs dry. The operating system owns the scheduling decision, allocates memory for buffers and gives the downloader a file interface that hides device details.

Three responsibilities interact. Virtualization gives each process a convenient view of CPUs and memory. Concurrency control makes updates to shared state consistent. Persistence lets files survive a restart. A file can be durable yet contain a wrong total if two writers overwrite each other, so solving one problem does not solve the others.

The word “type” often describes a workload goal. Batch systems emphasize completed work per unit time. Time-sharing systems rotate access to improve responsiveness. A real-time system needs a defensible bound on when work completes. Embedded describes deployment and can overlap any of these categories.

```dot
"Applications" -> "System calls"
"System calls" -> {"CPU scheduler" "Memory manager" "File system"}
"File system" -> "Device driver"
```

## Worked example

An audio refill needs two ticks before time 4. An export needs six before time 20. Both arrive together. Running the export first delays audio until time 8. Choosing the earlier deadline first meets both deadlines without shortening either job. That distinction explains why CPU utilization alone tells us little about audio glitches.

## Implementation

Save as `os-roles.py` and run `python os-roles.py` with Python 3.11 or newer.

```python
jobs = [("export", 6, 20), ("audio", 2, 4)]
def evaluate(order):
    clock, missed = 0, []
    for name, cost, deadline in order:
        clock += cost
        print(name, "finishes", clock)
        if clock > deadline:
            missed.append(name)
    return clock, missed

assert evaluate(jobs) == (8, ["audio"])
early = sorted(jobs, key=lambda job: job[2])
assert evaluate(early) == (8, [])
```

```text
export finishes 6
audio finishes 8
audio finishes 2
export finishes 8
```

## Reading the result

The clock moves by the service cost. Comparing completion against an absolute deadline counts late jobs even when they eventually finish. Sorting takes O(n log n) time and the scan O(n). This model omits arrivals, interrupts and blocking. An actual deadline guarantee must budget for them. One long uninterruptible driver operation can invalidate the schedule even when average CPU demand is low.

## A second case · Virtual machines and containers

A hypervisor presents virtual hardware on which a guest kernel manages its own processes. Containers isolate groups of ordinary processes using kernel facilities. Namespaces determine what a process can see, while resource controls determine how much CPU time or memory it can consume.

Five applications in separate guests use 5 × 400 = 2000 MiB in the model. Five containers share one 300 MiB kernel and use 500 MiB for applications, totaling 800 MiB. Sharing four kernel copies explains the difference.

Actual memory also depends on cached files and shared pages. A guest kernel may be necessary when workloads require incompatible kernel behavior.

## Interview questions

### What does a kernel do during an application read?

It interprets an already opened handle, checks the operation and arranges for bytes to reach the process. A cached read may finish without contacting hardware.

### Is a desktop OS a single category?

A desktop can time-share foreground apps and run batch jobs overnight. Classify the service promise being discussed before choosing a scheduling policy.

### Why can a faster machine still miss a deadline?

Averages omit rare delays. Measure the largest blocking interval and the work that can run ahead of the time-critical request, then compare that total with its time budget.

## Revision

Name the resource, the interface that hides it and the policy deciding who uses it. Test a real-time claim with completion deadlines.
