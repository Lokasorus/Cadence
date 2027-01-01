{"id": "mcp-production", "p": "ai", "g": "Agentic AI", "title": "Production", "level": "Advanced", "tags": ["Bound concurrent reads and account for every outcome", "MCP"], "prerequisites": "Async tasks, resource limits and timeouts", "related": ["mcp-http", "tool-timeouts", "ai-observability"], "sources": {"MCP Python SDK · Building a client": "https://modelcontextprotocol.github.io/python-sdk/client/", "Python · Coroutines and tasks": "https://docs.python.org/3/library/asyncio-task.html", "Python · Async synchronization primitives": "https://docs.python.org/3/library/asyncio-sync.html", "AWS · Timeouts, retries, and backoff with jitter": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}, "date": "2027-01-01", "module": "MCP"}

## Bound concurrent reads and account for every outcome

A notebook integration receives a burst of lookups during revision week. Each request appears cheap when measured alone. Under load, waiting for a client slot can dominate the time the learner experiences. Starting a fresh timeout after obtaining the slot hides that queue delay.

Use one monotonic deadline spanning admission and service. A semaphore bounds operations in flight. A separate bound on the waiting population prevents a flood of suspended tasks consuming memory. A production gateway can reject excess requests immediately with a retry hint or admit them to a finite queue.

## Cancellation is cooperative

A caller that stops waiting cannot infer the state of a remote operation. Local cancellation releases resources as context managers unwind. A remote handler may continue. For reads this can waste capacity. For writes it creates an ambiguous outcome that requires reconciliation or idempotency before retry.

Measure admitted calls, completed calls, expirations and upstream errors separately. Combine queue and execution timing for the user-facing latency distribution while keeping both components available for diagnosis. Avoid labels drawn from user input because they can leak content and create unbounded metric cardinality.

```dot
"batch of reads" -> "admission limit"
"admission limit" -> "reject excess"
"admission limit" -> "slot under deadline"
"slot under deadline" -> "MCP read" -> "record result"
"slot under deadline" -> "expired" -> "record result"
```

## Worked example

Four jobs arrive. The local batch permits three and has one active slot. The first job waits behind a gate until its deadline expires. The other two accepted jobs then share that slot. A gate lets us test a blocked dependency without relying on how long a normal request takes on this machine.

## Implementation

Install the required packages in a virtual environment with `python -m pip install mcp==2.4.1`.

Save as `mcp-production.py` and run `python mcp-production.py` with Python 3.11 or newer.

```python
# dependency mcp==2.4.1
# environment mcp
import asyncio
from collections import Counter
from mcp import Client
from mcp.server import MCPServer

server = MCPServer("Capacity")

@server.tool()
def size(word: str) -> int:
    """Count characters in a word."""
    return len(word)

async def main():
    slots = asyncio.Semaphore(1)
    gate = asyncio.Event()
    jobs = ["blocked", "cat", "book", "extra"]
    async with Client(server) as client:
        async def run(word):
            try:
                async with asyncio.timeout(0.05 if word == "blocked" else 5):
                    async with slots:
                        if word == "blocked":
                            await gate.wait()
                        r = await client.call_tool("size", {"word": word})
                        if r.is_error:
                            return "error", None
                        return "ok", r.structured_content["result"]
            except TimeoutError:
                return "expired", None

        results = await asyncio.gather(*(run(x) for x in jobs[:3]))
        results.extend([("rejected", None)] * len(jobs[3:]))
        counts = Counter(status for status, value in results)
        assert results == [("expired", None), ("ok", 3),
                           ("ok", 4), ("rejected", None)]
        assert not slots.locked() and sum(counts.values()) == len(jobs)
        print(sorted(counts.items()))
        print([v for s, v in results if s == "ok"])

asyncio.run(main())
```

```text
[('expired', 1), ('ok', 2), ('rejected', 1)]
[3, 4]
```

## Reading the result

Only the two ordinary reads reach MCP. The first timeout cancels a local wait inside the acquired slot. The slot becomes available even on this exceptional path, a property that would be easy to lose with manual acquire and release. The rejected request never receives a task.

This finite fixture bounds one batch. A service needs a shared limiter across batches, per-tenant fairness and a shutdown policy for admitted work. Handle transport exceptions separately from tool errors and allow external cancellation to propagate. Under prolonged failure, reduce admission and probe recovery with a limited number of calls. Repeated immediate attempts can multiply pressure at the worst time.

## Interview questions

### Why count rejections in a separate category?

They reveal demand beyond admission capacity. A dashboard limited to accepted requests can show healthy latency during a severe outage.

### Does a single slot bound remote work after timeout?

Only if the remote side has also stopped. Track deadlines at the server, bound its own concurrency and observe outstanding work there.

### How would you size the limiter?

Estimate concurrency from arrival rate and service time, then load test across a range of limits. Watch queue growth, tail latency and downstream saturation.

## Revision

Start the deadline before waiting. Bound waiting and active work separately, make cleanup automatic and reconcile the outcome counts.
