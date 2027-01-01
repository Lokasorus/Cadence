{"id": "devops-load", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Load tests and bottleneck analysis", "level": "Intermediate", "tags": ["Find the bottleneck behind rejected requests", "Operations and reliability"], "prerequisites": "Threads, HTTP and latency distributions", "related": ["devops-percentiles", "devops-worker-tests"], "sources": {"Google SRE: Load Balancing with Client Side Throttling": "https://sre.google/sre-book/handling-overload/", "concurrent.futures — Launching parallel tasks — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/concurrent.futures.html", "threading — Thread-based parallelism — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/threading.html", "http.server — HTTP servers — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.server.html"}, "date": "2027-01-01"}

## Find the bottleneck behind rejected requests

The planner API can serve one search quickly. Four simultaneous searches sometimes fail even when the processor looks idle. The handler acquires a slot from a small pool before accessing a dependency. If the pool is full, the handler rejects extra work. Measure admission, active work and completed results separately to identify the limiting resource.

A closed workload uses a fixed population of callers. When responses slow, those callers issue subsequent requests less frequently. An open workload schedules arrivals independently of response time. Choose the model that matches the question. The local exercise uses a single controlled burst. It is a concurrency experiment with a hard upper bound of four requests to its own loopback server.

## Isolate one bottleneck

Use a semaphore with two permits to represent the dependency pool. The first two requests acquire a permit and wait at a gate. Once both are active send two more. A nonblocking acquire fails and returns 503. The rejected requests should finish before the first pair is released. Remove the gate and verify that one more request succeeds.

Follow the separate outcomes in the diagram. The admitted count cannot exceed two regardless of how many HTTP handler threads exist. That is evidence about this configured bottleneck. It is not a measurement of the real planner's throughput.

```dot
"Four callers" -> "Pool of two"
"Pool of two" -> "Two admitted" [label="hold slots"]
"Pool of two" -> "Two 503" [label="no permit"]
"Two admitted" -> "Release slots"
"Release slots" -> "Next request 200"
```

## Worked example

A simultaneous burst of four produces two accepted and two rejected requests. The rejection fraction is two divided by four, or 50 percent for that burst. A later successful recovery request belongs to a separate phase. Including it would change the denominator and conceal the incident.

For a capacity thought experiment assume a slot is occupied for 40 milliseconds per request with no other overhead. A slot could complete roughly 25 operations per second and two could complete 50. Real waiting, processing variation and downstream limits reduce usable capacity. The synchronization gate below deliberately controls ordering, so its duration must never be used for that estimate.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from http.client import HTTPConnection
from threading import BoundedSemaphore, Event, Lock, Thread
from time import perf_counter

pool = BoundedSemaphore(2)
busy, release, lock = Event(), Event(), Lock()
active = peak = 0

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_GET(self):
        global active,peak
        if not pool.acquire(blocking=False):
            self.send_error(503)
            return
        try:
            with lock:
                active += 1
                peak = max(peak,active)
                if active == 2:
                    busy.set()
            self.send_response(200 if release.wait(10) else 504)
            self.end_headers()
        finally:
            with lock:
                active -= 1
            pool.release()

def query():
    start = perf_counter()
    c = HTTPConnection(*server.server_address,timeout=12)
    try:
        c.request("GET","/search")
        r = c.getresponse()
        r.read()
        return r.status,1000*(perf_counter()-start)
    finally:
        c.close()

with ThreadingHTTPServer(("127.0.0.1",0),Handler) as server:
    thread = Thread(target=server.serve_forever)
    thread.start()
    try:
        with ThreadPoolExecutor(max_workers=4) as workers:
            held = [workers.submit(query) for _ in range(2)]
            try:
                assert busy.wait(4)
                extra = [workers.submit(query) for _ in range(2)]
                rejected = [f.result(timeout=4) for f in extra]
                assert all(code == 503 for code,_ in rejected)
            finally:
                release.set()
            served = [f.result(timeout=4) for f in held]
            assert all(code == 200 for code,_ in served)
            assert all(ms >= 0 for _,ms in served+rejected)
        assert peak == 2 and query()[0] == 200
        print("peak",peak,"accepted",len(served),"rejected",len(rejected))
        print("recovered")
    finally:
        release.set()
        server.shutdown()
        thread.join()
```

```text
peak 2 accepted 2 rejected 2
recovered
```

## Reading the result

A monotonic clock measures each call. Inspect the returned durations locally when analyzing a run. The recorded output uses counts because exact timings vary by machine. No arbitrary delay determines when to send the second pair. An event reports that both slots are occupied.

For a service that queues instead of rejecting, measure queue depth and queue wait separately from active time. A larger pool can move saturation to the database. Compare successive controlled runs with one parameter changed, watch error rates and latency, and stop when the agreed safety bounds are reached.

## Interview questions

### Why can adding HTTP workers fail to improve throughput?

Every worker still depends on the same limited pool. Determine where time is spent and inspect downstream capacity first.

### What can a fixed client population hide?

Slow replies reduce how often clients can send their next request. An independent arrival stream can expose a growing queue under the same service time.

### How would you choose between waiting and rejecting?

Compare the request deadline with expected queue delay and the cost of retries. Bound waiting, propagate overload clearly and test recovery after pressure disappears.

## Revision

Define the workload model. Separate attempted, admitted and completed work. Control one bottleneck at a time. Check recovery after saturation.
