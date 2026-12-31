{"id": "hld-gateway", "p": "system", "g": "Communication", "title": "API gateways", "level": "Intermediate", "tags": ["Assemble a mobile dashboard with explicit partial results", "Communication"], "prerequisites": "API contracts, identity and timeouts", "related": ["hld-reverse", "hld-faults", "hld-grpc"], "sources": {"API gateways - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway", "Timeouts, retries, and backoff with jitter | AWS Builder Center": "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/"}, "date": "2026-12-31"}

## Assemble a mobile dashboard with explicit partial results

A phone opens the campus app and needs its enrollment status, today's classes and a suggested course. Three independent mobile round trips amplify poor connectivity. A gateway can expose a single mobile-facing contract while coordinating those backend requests on a lower-latency network. The work still exists. Its location, deadlines and failure semantics change.

Separate the gateway's job from each service's job. The gateway validates the incoming identity, applies admission limits, translates public errors and assembles fields. The enrollment service checks which student record the principal can access. The timetable owns schedule changes. A recommendation service may fail without invalidating the underlying enrollment. Encoding enrollment rules in the gateway would duplicate a business decision across callers.

```dot
"Mobile client" -> {"Enrollment" "Schedule" "Suggestions"}
```

## Define the failure contract before parallelizing

`GET /mobile/today` returns an enrollment snapshot and class list. These are required. Suggestions can be absent with a machine-readable reason. An authorized `PUT /schedule/{slot}` goes to its owning service with the original request identity. Store `slot(owner,id,start,revision)` there. Keep gateway configuration limited to `route(method,path,service,deadline,required)` or an equivalent release-controlled contract.

Read the two required resources and optional suggestions concurrently. A successful response can include a partial flag when the optional call fails. If a required service fails, return a controlled error instead of fabricating an empty schedule. Distinguish permission failures from temporary unavailability. Avoid forwarding personal data to a dependency that does not need it.

```dot
"Mobile" -> "Gateway"
"Gateway" -> {"Enrollment" "Schedule" "Optional suggestions"}
"Enrollment" -> "Compose"
"Schedule" -> "Compose"
"Optional suggestions" -> "Compose" [label="bounded"]
"Compose" -> "One response"
```

## Worked example

A 300 ms mobile budget allocates 90 ms to transit, 30 ms to gateway work and at most 180 ms to concurrent dependencies. Cap suggestions at 80 ms so they cannot dominate the tail. At 400 dashboards/s, three backend calls per dashboard create up to 1,200 calls/s before retries. A 12 KB response produces 4.8 MB/s. Reserving 32 KB for each of 500 in-flight aggregations requires 16 MB plus transport overhead.

The program exercises asynchronous composition with local services. One optional call never responds until cancelled. A different case fails the required schedule immediately. Both outcomes are intentionally distinguishable.

## Implementation

Save as `hld-gateway.py` and run `python hld-gateway.py` with Python 3.11 or newer.

```python
import asyncio

async def fetch(name, fault):
    if fault == name:
        if name == "suggestions":
            await asyncio.Event().wait()
        raise ConnectionError(name)
    return {"enrollment":"active", "schedule":["OS"], "suggestions":["DB"]}[name]

async def dashboard(fault=None):
    async def bounded(name):
        timeout = 0.08 if name == "suggestions" else 0.18
        try:
            return await asyncio.wait_for(fetch(name, fault), timeout)
        except (TimeoutError, ConnectionError):
            return None

    names = ["enrollment", "schedule", "suggestions"]
    values = await asyncio.gather(*(bounded(name) for name in names))
    data = dict(zip(names, values))
    if any(data[key] is None for key in names[:2]):
        return 503, {"error":"required service unavailable"}
    data["partial"] = data["suggestions"] is None
    if data["partial"]:
        data["reason"] = "suggestions unavailable"
    return 200, data

async def main():
    for failure in (None, "suggestions", "schedule"):
        status, body = await dashboard(failure)
        print(status, body)
        if failure == "schedule":
            assert status == 503 and "schedule" not in body
        else:
            assert body["partial"] == (failure == "suggestions")

asyncio.run(main())
```

```text
200 {'enrollment': 'active', 'schedule': ['OS'], 'suggestions': ['DB'], 'partial': False}
200 {'enrollment': 'active', 'schedule': ['OS'], 'suggestions': None, 'partial': True, 'reason': 'suggestions unavailable'}
503 {'error': 'required service unavailable'}
```

## Reading the result

The first response has three populated fields. The second preserves the class list and marks its missing recommendation. The third exposes an error. Using None as an absence marker is safe only because valid responses in this fixture are never null. A typed result can preserve distinct timeout and upstream error categories.

Running k branches requires O(k) task state plus response bytes. Elapsed time is governed by the slowest branch and cancellation cleanup. In production propagate the caller's remaining deadline and bound concurrency per dependency. Trace each call with a shared correlation ID. Monitor partial responses separately so users can retain essential functionality without hiding a prolonged dependency outage.

## Interview questions

### How does aggregation differ from simple routing?

Routing selects an upstream for a request. Aggregation combines several results and must specify ordering, timing and what an incomplete response means. One gateway product can support both functions.

### When is one dashboard endpoint a bad fit?

If clients change independently and rarely need the same fields, a universal endpoint can grow into an expensive bundle. Separate client-specific contracts or a constrained query interface may better match the workloads.

### How would you prevent a gateway outage from affecting every service?

Run multiple stateless instances across failure domains, validate configuration before rollout and retain a known working version. Bound each dependency's queue so a single slow backend cannot consume the whole fleet.

## Revision

A gateway reduces client coordination by assuming explicit responsibility for deadlines, routing and partial-result semantics. Keep domain authority in the owning service.
