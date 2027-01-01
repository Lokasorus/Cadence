{"id": "devops-processes", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Processes signals and exit status", "level": "Beginner", "tags": ["What a supervisor can learn from a worker", "Systems for developers"], "prerequisites": "Terminal commands and Python functions", "related": ["mern-workers", "mern-shutdown"], "sources": {"subprocess — Subprocess management — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/subprocess.html", "signal — Set handlers for asynchronous events — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/signal.html", "signal(7) - Linux manual page": "https://man7.org/linux/man-pages/man7/signal.7.html"}, "date": "2027-01-01"}

## What a supervisor can learn from a worker

A planner export prints “started” and disappears. The scheduler marks every invocation successful because it only checks whether it could launch Python. A learner opens an empty download. Three events have been conflated here. The operating system created a process, the worker began its job and only later could the worker decide whether the export was complete.

A process is a running instance of a program with a process identifier, memory and open resources. The scheduler is its parent in this exercise. It can read standard output for the result, standard error for diagnostics and an exit status for a machine-readable decision. A zero status conventionally signals success. Other values require a contract with this particular command. Define two to mean a bad input and three to mean cancellation after cleanup.

## Coordinate a stop

On Unix a signal is a notification the system delivers to a process. A supervisor can request termination with SIGTERM. Without a handler the default action usually ends the worker immediately. Here a handler sets a flag. The main loop can then finish a bounded unit of work and release its resources. SIGKILL gives no such opportunity. Keep the durable result separate from any unfinished file so another worker can recover after abrupt loss.

Follow the two branches below. The parent waits for a ready message before requesting cancellation. That handshake ensures the child has installed its handler. The separate result path checks the status even when a message looks convincing.

```dot
"Parent" -> "Worker" [label="spawn"]
"Worker" -> "Validate input"
"Validate input" -> "Exit 2" [label="bad"]
"Validate input" -> "Ready" [label="long job"]
"Ready" -> "Stop flag" [label="cancel"]
"Stop flag" -> "Cleanup then exit 3"
"Validate input" -> "Exit 0" [label="complete"]
```

## Worked example

Schedule exports of two rows and minus one row. The first prints 2 and exits zero. The second rejects the count before writing anything, reports an input error on the diagnostic channel and exits two. A zero-row export is a valid empty result.

For the final job the parent reads READY and sends a stop request. On POSIX the request is a real signal. Windows uses an explicit control line because terminating a process there has different semantics. Both paths run the cleanup clause. The parent waits for the final status before reporting cancellation.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import os, signal, subprocess as sp, sys

worker = """
import os, signal, sys, time
count = sys.argv[1]
if count != "wait":
    if int(count) < 0:
        print("negative count", file=sys.stderr)
        sys.exit(2)
    print(count)
    sys.exit(0)

stop = False
def request(signum, frame):
    global stop
    stop = True

if os.name == "posix":
    signal.signal(signal.SIGTERM, request)
try:
    print("READY", flush=True)
    if os.name == "posix":
        while not stop:
            time.sleep(0.01)
    else:
        assert input() == "stop"
finally:
    print("closed")
sys.exit(3)
"""
args = [sys.executable, "-c", worker]
for n, expected in [("2", 0), ("0", 0), ("-1", 2)]:
    job = sp.run(args + [n], capture_output=True,
                 text=True, timeout=5)
    assert job.returncode == expected
    print(job.returncode, (job.stdout or job.stderr).strip())

with sp.Popen(args + ["wait"], stdin=sp.PIPE,
              stdout=sp.PIPE, text=True) as child:
    try:
        assert child.stdout.readline().strip() == "READY"
        line = "stop\n"
        if os.name == "posix":
            child.send_signal(signal.SIGTERM)
            line = None
        out, _ = child.communicate(line, timeout=5)
        assert child.returncode == 3 and out.strip() == "closed"
        print(child.returncode, out.strip())
    finally:
        if child.poll() is None:
            child.kill()
            child.wait()
```

```text
0 2
0 0
2 negative count
3 closed
```

## Reading the result

The negative count deserves correction at the caller. Retrying it unchanged consumes capacity. The final line proves cooperative cleanup for the chosen platform. A forced kill might leave partial work and a different status. Python on POSIX represents death by signal N as a negative return code. A shell may report a different number for that same event.

The program leaves no files. The readiness read assumes a known small worker. In a general supervisor give startup its own deadline, drain both pipes concurrently and bound the final grace period. The five-second timeout here starts at communication after READY. It cannot rescue a hung startup.

## Interview questions

### Why flush READY?

A pipe can buffer a short message while both sides wait. Flushing makes the handshake visible. A dedicated control socket can carry the same event for a network worker.

### Does a nonempty error stream mean failure?

Many commands send progress there. Inspect the documented status and verify the output contract. If the status is zero but the file is incomplete, fix the publisher.

### How would you stop a long export during an upgrade?

Stop admitting jobs, request cancellation and wait a bounded time for the current checkpoint. If work cannot resume, use a temporary destination and publish only completed output. After a hard kill reconcile abandoned work before retrying.

## Revision

Separate creation, readiness and completion. Reserve distinct statuses. Plan a cooperative stop and test recovery from an abrupt one.
