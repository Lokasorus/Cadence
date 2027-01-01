{"id": "devops-worker-tests", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Queues workers and eventual consistency", "level": "Intermediate", "tags": ["Observe a background write without guessing a delay", "Integration testing"], "prerequisites": "Background tasks, Python threads and queues", "related": ["mern-jobs", "devops-fixtures"], "sources": {"queue — A synchronized queue class — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/queue.html", "threading — Thread-based parallelism — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/threading.html"}, "date": "2027-01-01"}

## Observe a background write without guessing a delay

A learner asks the planner to export an activity report. The API acknowledges the request immediately. A test sleeps for half a second and then checks the export. Sometimes a busy runner has yet to pick up the job. On a fast runner the report was ready almost immediately. The sleep makes a healthy run slower without proving the required order.

Separate acceptance from completion. A queue transfers a request to a worker. The worker changes the visible result later, which creates a period when the user can observe an accepted job and no report. A useful test should force that intermediate state, inspect it and then allow the write. Use synchronization events for known transitions and a finite time budget for unexpected stalls.

## Control the order

The worker signals when it has taken the first message. It then waits on a gate supplied by the test. Opening the gate releases the operation. Each message has its own completion signal so the test can distinguish the first processing attempt from a later repeat. A shared dictionary records the result for a stable job ID.

Follow the duplicate in the diagram. The worker acknowledges a repeat only after consulting the prior result. There should be exactly one published report after both attempts. The local store and single consumer deliberately keep the concurrency boundary small.

```dot
"Enqueue J7" -> "Worker took J7"
"Worker took J7" -> "No report yet" [label="gate closed"]
"No report yet" -> "Publish one" [label="gate open"]
"Repeat J7" -> "Check ID"
"Publish one" -> "Check ID"
"Check ID" -> "Reuse report"
```

## Worked example

Supply three messages. J7 contains three rows, its repeat carries the same payload and J8 contains an invalid negative count. With the gate closed, the first message has left the queue but no result exists. Open the gate and wait for acknowledgement. J7 now maps to three. The retry must leave the write count at one. J8 should produce a recorded error and no second report.

The timeouts are safety bounds. The test does not compare the worker's elapsed duration with an expected sleep. Every observation follows a specific signal.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from queue import Queue
from threading import Thread, Event

jobs = Queue()
started, release = Event(), Event()
reports, errors, writes = {}, {}, []

def work():
    while True:
        item = jobs.get()
        try:
            if item is None:
                return
            key, rows, done = item
            started.set()
            if not release.wait(8):
                errors[key] = "gate timeout"
            elif rows < 0:
                errors[key] = "invalid rows"
            elif key not in reports:
                reports[key] = rows
                writes.append(key)
            done.set()
        finally:
            jobs.task_done()

def submit(key, rows):
    ack = Event()
    jobs.put((key,rows,ack))
    return ack

thread = Thread(target=work,daemon=True)
thread.start()
try:
    first = submit("J7",3)
    assert started.wait(4)
    assert not first.is_set() and reports == {}
    print("accepted, still pending")
    release.set()
    assert first.wait(4) and reports == {"J7":3}
    assert submit("J7",3).wait(4)
    assert submit("J8",-1).wait(4)
    assert writes == ["J7"] and errors == {"J8":"invalid rows"}
    print("one write",reports["J7"],errors["J8"])
finally:
    release.set()
    jobs.put(None)
    thread.join(5)
    assert not thread.is_alive()
```

```text
accepted, still pending
one write 3 invalid rows
```

## Reading the result

The sentinel ends the worker after queued items. The finally block releases the gate even after a failed assertion. Without it a failure while inspecting the pending state could strand the worker. The queue's task accounting alone cannot distinguish a rejected job from a successful write. Check the business state too.

The lookup followed by assignment works here because one worker owns all mutations. For multiple workers use an atomic uniqueness constraint with a durable operation record. A repeated ID with a changed payload requires an explicit conflict policy. In a distributed system a test may have to poll a status endpoint with a deadline instead of controlling a gate.

## Interview questions

### Why can an empty queue coexist with missing results?

A worker may have fetched an item without finishing. Observe an acknowledgement after the write or read a terminal status.

### What if a test times out before the first signal?

Inspect worker startup and queue assignment. If the first signal arrives but the final one does not, investigate the gate and downstream operation separately.

### How would you test a crash just after publication?

Persist the effect, interrupt processing before acknowledgement and redeliver the same ID. Verify one durable effect and a successful final acknowledgement. Repeat against the actual store to validate atomicity.

## Revision

Control the intermediate state. Wait for meaningful signals with deadlines. Assert the effect count. Release blocked workers on failures.
