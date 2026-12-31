{"id": "hld-observability", "p": "system", "g": "Production", "title": "Observability", "level": "Intermediate", "tags": ["Explain a regression that a fleet average hides", "Production"], "prerequisites": "Metrics, logs, traces and controlled releases", "related": ["hld-monitoring", "hld-logging", "hld-tracing"], "sources": {"OpenTelemetry · Observability primer": "https://opentelemetry.io/docs/concepts/observability-primer/", "Google SRE · Monitoring distributed systems": "https://sre.google/sre-book/monitoring-distributed-systems/", "OpenTelemetry · Traces": "https://opentelemetry.io/docs/concepts/signals/traces/"}, "date": "2027-01-01"}

## Explain a regression that a fleet average hides

After a search deployment the global success rate falls slightly. One small region is nearly unusable on the new version. The on-call engineer needs to distinguish a regional capacity problem from a version problem and find the failing dependency. A single overall dashboard cannot answer all three questions.

Observability describes how well externally available evidence lets an operator infer internal behavior. Metrics describe the size and distribution of a symptom. Traces show how a request traveled through components. Structured events explain particular decisions or failures. Useful investigation depends on consistent dimensions across these sources and on knowing which observations are missing.

```dot
"Healthy large region" -> "Fleet success rate"
"Small region failures" -> "Fleet success rate"
"Fleet success rate" -> "Impact diluted"
```

## Start with a question and follow a small set of identifiers

Instrument `GET /search` at the edge with `attempts(region,release,result)` and elapsed time. Include bounded region and release attributes on server spans. Keep a restricted log containing `event(traceId,operation,category,time)` for relevant decisions. Use stable categories such as pool wait or deadline exceeded. A trace ID can connect one illustrative event to its downstream timeline without creating a metric series for every request.

First compare the same release across regions, then compare releases within each region over aligned windows. Check request mix and sample sizes. Inspect representative traces for the high-error group, then examine connection wait and dependency health. A time correlation with a deployment suggests a hypothesis. A controlled rollback or a repeated comparison under similar load provides stronger evidence.

```dot
"Edge error fraction" -> "Group by region and release"
"Group by region and release" -> "West v2"
"West v2" -> "Representative trace"
"Representative trace" -> "Pool wait event"
"Pool wait event" -> "Verify with capacity metrics"
```

## Worked example

During a 10,000-request window suppose only 100 requests hit west v2. Forty fail there while every other group succeeds. Fleet errors are 0.4%, but that group fails 40% of the time. A prior west release with 100 comparable requests and zero observed failures is a useful comparison, though still a small sample.

At a peak of 6,000 requests/s, one 240-byte structured summary per request contributes 1.44 MB/s or 124.4 GB/day if sustained. Four regions, three live releases and five outcome classes create 60 metric combinations per route before histograms. Adding user IDs would destroy this bound.

## Implementation

Save as `hld-observability.py` and run `python hld-observability.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE edge(id INTEGER PRIMARY KEY, region TEXT, release TEXT, failed INTEGER);
CREATE TABLE spans(id INTEGER, dependency TEXT, wait_ms INTEGER);
CREATE TABLE events(id INTEGER, category TEXT);
""")
for region, release, count, failures in [
    ("east", "v1", 4900, 0), ("east", "v2", 4900, 0),
    ("west", "v1", 100, 0), ("west", "v2", 100, 40)]:
    for i in range(count):
        failed = i < failures
        key = db.execute("INSERT INTO edge(region,release,failed) VALUES(?,?,?)",
                         (region, release, int(failed))).lastrowid
        if failed and i % 4 == 0:
            db.execute("INSERT INTO spans VALUES(?,?,?)", (key, "index", 480))
            db.execute("INSERT INTO events VALUES(?,?)", (key, "pool_timeout"))

fleet = db.execute("SELECT round(100*avg(failed),2) FROM edge").fetchone()[0]
worst = db.execute("""SELECT region,release,count(*),100*avg(failed)
 FROM edge GROUP BY region,release ORDER BY avg(failed) DESC LIMIT 1""").fetchone()
detail = db.execute("""SELECT dependency,category,count(*),avg(wait_ms)
 FROM spans JOIN events USING(id) JOIN edge USING(id)
 WHERE region=? AND release=? AND failed=1 GROUP BY dependency,category""",
                    worst[:2]).fetchall()
assert fleet == 0.4 and worst == ("west", "v2", 100, 40.0)
print("fleet percent", fleet)
print("slice", worst)
print("sample", detail)
```

```text
fleet percent 0.4
slice ('west', 'v2', 100, 40.0)
sample [('index', 'pool_timeout', 10, 480.0)]
```

## Reading the result

The edge table contains all attempts. The trace table intentionally contains only ten failed examples. An inner join before computing the global rate would report 100% failures. Compute the rate first, then use joined evidence to investigate the affected slice. All ten retained traces suggest pool timeouts. They do not establish why capacity was exhausted.

A full aggregation scans the request window. Time partitioning, indexes on correlation IDs and precomputed counters reduce query cost. Monitor collector delay and dropped evidence independently. Protect access to diagnostic records and expire unnecessary detail. A targeted temporary metric can answer a rare question more cheaply than permanently exporting every event.

## Interview questions

### Why compare both region and release?

A regional outage may affect both versions. A code regression can affect one version across regions. A combination points toward a version-specific dependency or configuration interaction.

### Can ten failed traces establish the error rate?

Their selection explicitly favors failures. The denominator must come from complete request accounting or a defensible sampling design.

### How would you test the pool hypothesis?

Compare wait histograms, pool occupancy, connection limits and downstream latency between comparable cohorts. Change one factor under controlled load and check whether both the wait and user error rates recover.

## Revision

Measure impact first, isolate affected cohorts and use correlated evidence to test a hypothesis. Preserve the original denominator throughout the investigation.
