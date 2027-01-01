{"id": "devops-parallel", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Flaky tests and parallel execution", "level": "Intermediate", "tags": ["Turn an intermittent test collision into a repeatable failure", "Integration testing"], "prerequisites": "Filesystem paths and concurrent workers", "related": ["devops-fixtures", "devops-worker-tests"], "sources": {"threading — Thread-based parallelism — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/threading.html", "pathlib — Object-oriented filesystem paths — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/pathlib.html"}, "date": "2027-01-01"}

## Turn an intermittent test collision into a repeatable failure

Two CI workers download a planner export to the same file name. Both pass when run separately. In parallel one sometimes sees another learner's title. Retrying the losing test on an empty runner makes the build green and destroys the evidence. A flaky test produces different results under conditions that appear equivalent. Look for an input that the test never declared.

Inspect shared paths, fixed ports, mutable global clocks, database namespaces, environment changes and cached accounts. Begin with a single hypothesis. Here both workers write report.txt and then read it as if they owned it. An ordinary stress loop might miss the problem for many runs. Force an order in which the second write must occur before the first read.

## Preserve concurrency while removing interference

A synchronization event lets one worker announce a milestone and another wait for it. Worker A publishes a file and waits. B overwrites that path, then signals completion. A now observes B. Repeat the same schedule with a separate directory per worker. This keeps the timing pressure identical and changes only the resource boundary.

The diagram marks the order that matters. There is no requirement that A starts first as a thread. B can start first and wait for the first event. A bounded wait reports a failed precondition instead of hanging the runner indefinitely.

```dot
"A writes Grid" -> "Signal written"
"Signal written" -> "B writes Flex"
"B writes Flex" -> "Release A"
"Release A" -> "A reads Flex" [label="shared path"]
"Release A" -> "A reads Grid" [label="own path"]
```

## Worked example

Take a temporary root R. In shared mode A and B both address R/report.txt. A writes Grid. B replaces it with Flex, reads it and signals A. Both observations are Flex. Capture this known bad outcome as a negative control.

Now choose R/A/report.txt and R/B/report.txt. The writes still happen in the same order. A should read Grid and B Flex. Repeat five times, alternating which worker gets submitted first. The output is checked by owner, independent of future completion order.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event

def trial(isolated, reverse):
    written, replaced = Event(), Event()
    with TemporaryDirectory() as tmp:
        def work(worker):
            root = Path(tmp,worker) if isolated else Path(tmp)
            root.mkdir(exist_ok=True)
            path = root / "report.txt"
            if worker == "A":
                path.write_text("Grid")
                written.set()
                if not replaced.wait(5):
                    raise TimeoutError("B did not publish")
                return path.read_text()
            if not written.wait(5):
                raise TimeoutError("A did not publish")
            path.write_text("Flex")
            value = path.read_text()
            replaced.set()
            return value

        with ThreadPoolExecutor(max_workers=2) as pool:
            order = "BA" if reverse else "AB"
            futures = {key:pool.submit(work,key) for key in order}
            return tuple(futures[k].result(timeout=8) for k in "AB")

bad = trial(False,False)
assert bad == ("Flex","Flex")
print("shared", *bad)
for i in range(5):
    good = trial(True,i%2 == 1)
    assert good == ("Grid","Flex")
print("isolated", *good, "five schedules checked")
```

```text
shared Flex Flex
isolated Grid Flex five schedules checked
```

## Reading the result

The events force one harmful interleaving. Reversing submission order still exercises that same dependency. Five successful repetitions provide a regression check for this schedule only. Other sources of nondeterminism need different controls. Thread pools finish before temporary directories are removed.

A lock around each individual file write cannot preserve ownership until the later read. A lock spanning the entire write and read would serialize a larger critical section and reduce parallelism. A unique per-test directory expresses the ownership rule directly. If the system is supposed to share a real file, test that shared behavior with the correct synchronization instead.

## Interview questions

### Why might adding debug logging hide a failure?

Extra I/O changes scheduling. Record meaningful milestones or construct a deterministic schedule. If ordering is unrelated, inspect random seeds and environment differences.

### Is a worker ID always enough for a unique path?

One worker can run multiple cases and retry attempts. Include a run and case scope or allocate a fresh temporary directory for each test.

### When should a flaky test be quarantined?

Only with a documented failure, owner, reproduction evidence and a bounded repair plan. Maintain separate coverage for critical behavior. Preserve first-attempt failures so retries do not conceal a growing reliability problem.

## Revision

Identify the shared input. Force one failing order. Change ownership and replay it. Keep first-failure evidence and report genuine coverage limits.
