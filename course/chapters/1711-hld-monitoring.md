{"id": "hld-monitoring", "p": "system", "g": "Production", "title": "Monitoring", "level": "Intermediate", "tags": ["Measure the requests users actually experience", "Production"], "prerequisites": "Rates, percentiles and service objectives", "related": ["hld-slo", "hld-metrics", "hld-logging"], "sources": {"Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/", "Prometheus · Python instrumentation": "https://prometheus.github.io/client_python/instrumenting/"}, "date": "2027-01-01"}

## Measure the requests users actually experience

A study dashboard appears healthy because its servers average forty percent CPU. Students still report slow saves. Storage requests are waiting on connections, so the CPUs spend much of their time idle. A useful monitor starts with the service promise and measures failures where users encounter them. Resource metrics then help explain a symptom.

Four useful signal families are traffic, errors, latency and saturation. A counter records cumulative work and is interpreted through changes over time. A gauge records a current quantity such as outstanding requests. A histogram counts observations within configured boundaries and supports aggregated latency analysis. A time series is identified by its metric and label values, so every new label combination consumes resources.

```dot
"CPU 40 percent" -> "Looks healthy"
"Connection wait" -> "Slow saves"
"Slow saves" -> "Student complaint"
```

## Choose the denominator before defining an alert

For `PUT /notes/{id}` define a good save as an eligible request returning success within 300 milliseconds. In this example every attempt reaching the handler counts, including service failures. Record `save_attempts_total(outcome)` and `save_seconds(outcome)`. A metric endpoint exposes aggregated values to an authorized scraper. Compute the ratio of successful observations at or below the boundary to all eligible attempts over a common interval.

A timeout that never reaches the handler will be invisible there. Compare with an edge counter or a synthetic probe for end-to-end visibility. A zero-request interval has no measured success ratio. Alert separately on missing traffic when traffic is expected. Keep individual request IDs in logs or traces. A label for every note would create an ever-growing time-series set.

```dot
"Edge attempts" -> "Count eligible saves"
"Service result" -> "Success latency histogram"
"Count eligible saves" -> "Good fraction"
"Success latency histogram" -> "Good fraction"
"Good fraction" -> "Budget alert"
"Pool saturation" -> "Investigation"
```

## Worked example

During one window, 95 of 100 requests succeed within 300 ms, three succeed slowly and two fail quickly. Reporting success alone gives 98%. Reporting fast responses alone gives 97% if the failures were fast. The joint objective is 95%. Against a 99% target, the 5% bad fraction consumes budget at five times the sustainable rate.

Assume 8,000 requests/s peak. Aggregating locally into 200 series sampled every 15 seconds yields about 13.3 samples/s. At 24 bytes per stored sample, that is roughly 320 bytes/s and 27.65 MB/day before metadata and compression. Request volume drives instrumentation work while label combinations drive much of the storage.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install prometheus-client==0.27.0`.

Save as `hld-monitoring.py` and run `python hld-monitoring.py` with Python 3.11 or newer.

```python
# dependency prometheus-client==0.27.0
from prometheus_client import CollectorRegistry, Counter, Histogram, Gauge

registry = CollectorRegistry()
requests = Counter("save_attempts", "Eligible saves", ["outcome"], registry=registry)
duration = Histogram("save_seconds", "Handler time", ["outcome"],
                     buckets=(0.1, 0.3, 1.0), registry=registry)
active = Gauge("save_active", "In flight", registry=registry)

def observe(outcome, seconds):
    with active.track_inprogress():
        requests.labels(outcome).inc()
        duration.labels(outcome).observe(seconds)

for result, value, count in [("ok", 0.2, 95), ("ok", 0.7, 3), ("error", 0.05, 2)]:
    for _ in range(count):
        observe(result, value)

good = registry.get_sample_value("save_seconds_bucket", {"outcome": "ok", "le": "0.3"})
total = sum(registry.get_sample_value("save_attempts_total", {"outcome": s})
            for s in ["ok", "error"])
assert (good, total) == (95, 100)
assert registry.get_sample_value("save_active") == 0
print("good", f"{good / total:.1%}")
print("burn", round((1 - good / total) / 0.01, 1))
```

```text
good 95.0%
burn 5.0
```

## Reading the result

The cumulative bucket includes all successful requests at or below 0.3 seconds. The fast failures are excluded from the numerator. The program uses a fresh registry for one window. For continuously scraped counters use increases or rates covering the same interval and account for resets. Never sum cumulative histogram buckets to find the total.

Instrumentation work depends on bucket count. Memory grows with buckets multiplied by label combinations. Restrict metric endpoint access and inspect scrape failures. Combine short and long alert windows to detect serious incidents quickly while filtering isolated noise. Logs and traces provide detail when an aggregate changes.

## Interview questions

### Why not average the 99th percentiles of ten servers?

Percentiles are order statistics. A lightly loaded node and a busy node have different contributions. Aggregate compatible histogram counts before estimating a fleet percentile.

### Can a good success ratio hide a severe incident?

An affected region or tenant class can be diluted by healthy traffic. Inspect bounded regional slices and track critical journeys separately.

### What makes a page actionable?

It describes an active or imminent user-impacting condition, identifies a responsible team and links to evidence and a mitigation the responder can perform.

## Revision

Define eligible and good events together. Separate symptoms from resource clues, aggregate compatible counters and keep labels bounded.
