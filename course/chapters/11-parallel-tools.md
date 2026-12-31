{"id":"parallel-tools","p":"ai","g":"Agentic AI","title":"Parallel calls","level":"Intermediate","tags":["asyncio","tool calling","budgets","timeouts","concurrency"],"prerequisites":"Python coroutines, exceptions and JSON objects","related":["checkpoint","cosine"],"sources":{"Python · Tasks and cancellation":"https://docs.python.org/3/library/asyncio-task.html","LangGraph · Persistence":"https://docs.langchain.com/oss/python/langgraph/persistence"},"date":"2026-12-31"}

## When two calls can overlap

A study planner needs the user's available time and the list of due topics. Neither result depends on the other, so the planner can request both together. Choosing a task needs both results. Adding it to a calendar also needs explicit permission. Treating all four operations as one parallel batch would let the last step run before the plan existed.

A model may emit several tool requests in a single response. That response describes proposed work. The host decides which tools are permitted, which arguments are valid, how much capacity remains and whether calls can overlap. Two reads of unrelated resources are usually good candidates. Two writes to the same schedule need a stronger ordering contract.

```dot
"Validate proposed batch" -> {"Read availability" "Read due topics"}
{"Read availability" "Read due topics"} -> "Join by call ID"
"Join by call ID" -> {"Propose a plan" "Report missing evidence"}
"Propose a plan" -> "User approval before any write"
```

## Worked example

Suppose availability takes 120 ms and topic lookup takes 200 ms. The independent portion takes about 320 ms sequentially or 200 ms with sufficient concurrency. A 30 ms planning step follows either way, so the total falls from about 350 to 230 ms. These are illustrative service times. Actual scheduling, throttling and network setup add overhead.

Now add an optional 800 ms study-history lookup to a 300 ms request budget. Waiting for every tool without a deadline makes the optional feature control the latency of the whole request. Give the batch one deadline and keep the status of each call. If a required tool is unavailable, return a reason instead of asking the model to invent a time slot.

|Tool status|Interpretation|Planner behavior|
|---|---|---|
|Availability returns 0|No free minutes|Offer another day|
|Availability times out|Unknown free minutes|Request a retry|
|Due list is empty|Nothing due|No mandatory task|
|History times out|Optional detail missing|Use due dates alone|

## Implementation

Save as `batch.py` and run `python batch.py` with Python 3.11 or newer. The local async functions implement a deterministic test fixture. No network, provider account or calendar access is required. The dispatcher accepts only named read operations and empty argument objects. The calling service would supply the authenticated user context.

```python
import asyncio

async def available():
    await asyncio.sleep(0)
    return 25

async def due():
    await asyncio.sleep(0)
    return ["OS", "SQL"]

async def history():
    await asyncio.Event().wait()

tools = {"free": available, "due": due, "history": history}

async def batch(calls, seconds=0.25, limit=2):
    if not 1 <= limit <= 8 or len(calls) > 8 or seconds <= 0:
        raise ValueError("invalid budget")
    ids = set()
    for key, name, args in calls:
        if not isinstance(key, str) or not key or key in ids:
            raise ValueError("invalid call ID")
        if name not in tools or args != {}:
            raise ValueError("unsupported tool or arguments")
        ids.add(key)
    gate = asyncio.Semaphore(limit)
    deadline = asyncio.get_running_loop().time() + seconds

    async def run(key, name):
        try:
            async with asyncio.timeout_at(deadline):
                async with gate:
                    value = await tools[name]()
            return key, ("ok", value)
        except TimeoutError:
            return key, ("timeout", None)
        except OSError:
            return key, ("unavailable", None)

    async with asyncio.TaskGroup() as group:
        jobs = [group.create_task(run(key,name)) for key,name,_ in calls]
    return dict(job.result() for job in jobs)

async def main():
    calls = [("a","free",{}), ("b","due",{}), ("c","history",{})]
    values = await batch(calls)
    assert values["c"] == ("timeout", None)
    assert await batch([]) == {}
    for invalid in [[calls[0], calls[0]], [("d","write",{})]]:
        try:
            await batch(invalid)
        except ValueError:
            continue
        raise AssertionError("invalid batch accepted")
    if values["a"][0] == values["b"][0] == "ok":
        topics = values["b"][1]
        if topics and values["a"][1] > 0:
            print("Propose", topics[0], "for", values["a"][1], "minutes")
    print("History:", values["c"][0])

asyncio.run(main())
```

```text
Propose OS for 25 minutes
History: timeout
```

## Walkthrough

Validate the entire batch before scheduling. Otherwise a valid early request could start work before the host notices a duplicate ID later in the list. The dictionary of tool functions is an allowlist. A model-provided name can never select an arbitrary function outside that dictionary.

Each coroutine enters the timeout scope before acquiring the semaphore. Queueing therefore counts against the shared deadline. The first two calls yield control, resume with their results and release permits. History waits on an unset event until cancellation. The timeout context translates its own cancellation into a timeout result. The caller receives all three statuses under the original IDs regardless of completion order.

An unexpected programming error escapes the task group and cancels siblings. Converting every exception into missing data would conceal broken tool implementations. External cancellation should propagate too. A coroutine that blocks the event loop with synchronous work can delay timeout handling, so real tools need cooperative I/O and underlying service timeouts.

## Cost and reliability

With n requests this implementation uses O(n) task and result storage plus payloads. A semaphore bounds concurrent tool bodies but does not limit how many task objects are created. That is why the input length is capped separately. For thousands of requests use a bounded queue and a fixed worker pool. A per-batch semaphore alone also cannot enforce a shared provider quota across many users.

## Interview questions

### Why keep call IDs when the task list has an order?

A result may cross a process boundary, arrive after a retry or share a tool name with another request. A stable ID binds it to the right invocation. Reject duplicate IDs before dispatch to prevent silent overwrite.

### Does timeout mean the remote operation never happened?

No. Local cancellation can arrive after a remote system committed a write. For mutations, inspect a durable receipt or retry under a stable operation key. Keep reads and approved actions in separate stages.

### When can parallel reads still be inconsistent?

Both tools may observe different revisions of the same schedule. If a decision depends on one coherent view, request a shared snapshot or pass a version into the eventual conditional update. Concurrency changes latency without creating snapshot isolation.

## Revision

Draw dependencies first. Validate permissions, arguments and IDs before dispatch. Bound batch size and active concurrency independently. Include queueing in a shared deadline and preserve the difference between empty, failed and missing results.
