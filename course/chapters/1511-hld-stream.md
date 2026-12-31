{"id": "hld-stream", "p": "system", "g": "Messaging", "title": "Stream processing", "level": "Advanced", "tags": ["Close a window when events arrive out of order", "Messaging"], "prerequisites": "Event timestamps, partitions and incremental aggregation", "related": ["hld-kafka", "hld-backpressure"], "sources": {"Apache Flink · Timely stream processing": "https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/", "Apache Beam · Programming guide": "https://beam.apache.org/documentation/programming-guide/"}, "date": "2027-01-01"}

## Close a window when events arrive out of order

A fleet dashboard counts bus arrivals per minute. A bus reaches the stop at 09:00:58 but uploads at 09:01:06. Grouping by processing time assigns the arrival to the next minute. Grouping by event time preserves the travel record, but now the dashboard needs a rule for when an earlier minute is complete enough to display.

Event time comes from the observation. Processing time comes from the machine handling it. A tumbling window assigns each observation to exactly one fixed interval. A watermark represents progress in event time under a chosen lateness assumption. A watermark does not prove that a disconnected bus can never upload an older record. State retention and a correction policy determine what happens when it does.

```dot
"Arrival at 58" -> "Network delay"
"Network delay" -> "Processed at 66"
"Processed at 66" -> "Wrong minute by clock"
```

## Define a finalization contract

Publish `arrival(eventId,stop,observedSecond)` and key by stop. Store `window(stop,start,count,revision)`. For a minute starting at zero, include observations from second 0 through just before 60. The event at 60 belongs to the next minute. In this example, publish the result when the watermark reaches the exclusive end. Later records for a published interval go to a correction stream. `GET /stops/S/arrivals` returns the count, interval, revision and progress marker.

With multiple active inputs take the minimum upstream watermark so a fast partition cannot close windows for a slow one. Marking an idle partition requires a timeout and an explicit late policy when it resumes. Validate device timestamps against plausible bounds before letting one future clock advance progress. Deduplicate observations by stable event ID.

```dot
"Partition clocks" -> "Minimum watermark"
"Events" -> "Open windows"
"Minimum watermark" -> "Close ready windows"
"Open windows" -> "Close ready windows"
"Late record" -> "Correction stream"
```

## Worked example

At 5,000 events/s of 160 bytes, peak payload is 800 KB/s. Two live windows for 20,000 stops at 96 bytes per aggregate take 3.84 MB before keys and runtime overhead. Retaining 70 seconds of 24-byte event IDs at peak adds 8.4 MB. A stalled watermark can make both estimates too small.

The local processor uses a single stop and one input with ten seconds of permitted disorder. It retains IDs only for open windows. Late records must be deduplicated again by a correction worker. The explicit final flush represents the end of a finite test input.

## Implementation

Save as `hld-stream.py` and run `python hld-stream.py` with Python 3.11 or newer.

```python
from collections import defaultdict

buckets = defaultdict(set)
watermark = -1
closed, late = {}, []

def advance(mark):
    global watermark
    watermark = max(watermark, mark)
    for start in sorted(list(buckets)):
        if start + 60 <= watermark:
            closed[start] = len(buckets.pop(start))
            print("close", start, closed[start])

for key, second in [("a", 58), ("b", 60), ("c", 55), ("a", 58),
                    ("d", 70), ("e", 59), ("f", 121)]:
    start = (second // 60) * 60
    if start + 60 <= watermark:
        late.append(key)
    else:
        buckets[start].add(key)
    advance(second - 10)

advance(float("inf"))
assert closed == {0: 2, 60: 2, 120: 1}
assert late == ["e"] and not buckets
print("corrections", late)
```

```text
close 0 2
close 60 2
close 120 1
corrections ['e']
```

## Reading the result

At second 60 the watermark is only 50, so observation c at 55 still enters the first minute. The second copy of a adds nothing. Seeing 70 advances progress to 60 and closes the first interval. Event e arrives too late for that output. A correction can upsert revision two with count three if e is new.

The demonstration sorts w open windows per advance, costing O(w log w). Production timers or a heap can drain only ready windows. Checkpoint source positions and window state together, then use idempotent output keys to tolerate replay. Observe watermark delay, excluded records, state bytes and restore time. Restrict access to raw travel data. A nightly batch is simpler when immediate estimates have little value.

## Interview questions

### Why can a window close even with no event at its boundary?

A later observation or independent progress signal can advance the watermark past the end. The window is defined by times, irrespective of arrival order.

### Would a longer disorder allowance fix every late event?

It captures more delays at the cost of later output and more state. A disconnected device may exceed any finite allowance.

### How should a chart handle corrections?

Upsert each stop and interval only at a newer revision. Replacing the old count avoids adding the entire corrected total twice, and consumers can see when a result changed.

## Revision

Choose the clock and boundary first. Define watermark progress, late handling, state cleanup and the replacement rule for corrected results.
