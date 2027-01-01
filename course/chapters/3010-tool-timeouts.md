{"id": "tool-timeouts", "p": "ai", "g": "Agentic AI", "title": "Timeouts", "level": "Intermediate", "tags": ["Propagate a deadline through several asynchronous calls", "Tools"], "prerequisites": "Coroutines, cancellation and elapsed time", "related": ["parallel-tools", "tool-retries", "tool-errors"], "sources": {"Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Python · Async synchronization primitives": "https://docs.python.org/3/library/asyncio-sync.html"}, "date": "2027-01-01", "module": "Tools"}

## Propagate a deadline through several asynchronous calls

A tutor has one second to answer. It spends 700 milliseconds retrieving the current lesson. If the note service receives a fresh one-second timeout, the user could wait nearly 1.7 seconds even though each operation individually stayed within its own limit. A chain needs a common deadline.

A timeout is a duration. A deadline is a point on a clock. At the start of a run, compute an absolute deadline using the event loop's monotonic clock. Before each call compare that point with the current time. A tool-specific cap can shorten the available interval further. Never start another operation when the remaining allowance is already exhausted.

## Cancellation is part of the contract

An asynchronous task usually observes cancellation at a suspension point. A context manager can arrange for an overdue task to be cancelled and translate its own cancellation into a timeout when leaving the context. Put resource release in a finally block. Suppressing cancellation inside the operation can prevent the caller from learning that the deadline expired.

Cleanup takes time. An event loop blocked by synchronous work also cannot deliver cancellation promptly. An application deadline is a control mechanism with implementation limits. Configure the underlying transport for connection and read timeouts, and isolate expensive computation when necessary.

```dot
"Overall deadline" -> "Lookup with local cap"
"Lookup with local cap" -> "Compute remaining time"
"Compute remaining time" -> "Read notes"
"Read notes" -> "Complete"
"Read notes" -> "Cancel and release"
"Compute remaining time" -> "Stop if expired"
```

## Worked example

Using Python 3.11 or newer, run one immediate operation and one blocked operation under the same overall deadline. Use an event that is never set to create a deterministic wait. Confirm that cleanup runs on both paths. A third operation receives an expired deadline and should never start.

## Implementation

Save as `tool-timeouts.py` and run `python tool-timeouts.py` with Python 3.11 or newer.

```python
import asyncio

async def invoke(name, action, deadline, cap, events):
    loop = asyncio.get_running_loop()
    end = min(deadline, loop.time() + cap)
    if end <= loop.time():
        return "expired"
    timer = asyncio.timeout_at(end)
    try:
        async with timer:
            events.append("open " + name)
            try:
                return await action()
            finally:
                events.append("close " + name)
    except TimeoutError:
        if timer.expired():
            return "deadline reached"
        raise

async def main():
    loop = asyncio.get_running_loop()
    deadline = loop.time() + 5
    events = []
    gate = asyncio.Event()

    async def lesson():
        return "graphs"

    print(await invoke("lesson", lesson, deadline, 1, events))
    print(await invoke("notes", gate.wait, deadline, 0.02, events))
    print(await invoke("extra", lesson, loop.time()-1, 1, events))
    print(events)
    assert events == ["open lesson", "close lesson", "open notes", "close notes"]

    async def provider_timeout():
        raise TimeoutError("provider deadline")

    try:
        await invoke("provider", provider_timeout, deadline, 1, events)
    except TimeoutError as error:
        print(error)

asyncio.run(main())
```

```text
graphs
deadline reached
expired
['open lesson', 'close lesson', 'open notes', 'close notes']
provider deadline
```

## Reading the result

The first coroutine returns immediately, so its cleanup runs on normal completion. Waiting on the unset event crosses the twenty-millisecond local cap. The timeout context cancels the wait and the finally block records closure. The expired call returns before opening a resource. A timeout raised directly by the provider is propagated because the enclosing timer has not expired.

The program checks event order instead of asserting an exact wall-clock duration. Scheduling delays vary between machines. The five-second overall allowance keeps the small local test independent of typical timer granularity. To compare deadlines across machines, propagate a remaining duration through a supported protocol. Monotonic clock origins in different processes or hosts may be unrelated.

## Decide what a timeout means

For an optional read, a clearly labeled partial answer may be useful. For a required prerequisite, the assistant may need to stop. Cancelling a local wait does not establish that a remote write was cancelled. Retain the operation identity and check its status before proposing another change.

## Interview questions

### Why pass an action function instead of a pre-created coroutine?

The expired path can return before constructing the coroutine. This avoids creating work that will never be awaited.

### What if several parallel tools share a deadline?

Each receives the same overall deadline with its own local cap. Decide whether one failure should cancel the group or allow partial results, then await cleanup.

### Can a timeout fix a blocking function inside the event loop?

Cancellation needs the loop to regain control. Use an appropriate asynchronous client or move blocking work to a controlled worker with its own limits.

## Revision

Use one monotonic deadline, shorten it with per-call caps, release resources on cancellation and distinguish a local expiry from an uncertain remote outcome.
