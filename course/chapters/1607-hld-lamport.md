{"id": "hld-lamport", "p": "system", "g": "Distributed systems", "title": "Logical clocks", "level": "Intermediate", "tags": ["Reconstruct a causal order when machine clocks disagree", "Distributed systems"], "prerequisites": "Message passing and partial orders", "related": ["hld-distributed", "hld-eda"], "sources": {"Lamport · Time, Clocks, and the Ordering of Events": "https://lamport.azurewebsites.net/pubs/time-clocks.pdf", "Amazon · Dynamo": "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf"}, "date": "2027-01-01"}

## Reconstruct a causal order when machine clocks disagree

A lab system issues a reservation, sends a confirmation and records a cancellation from the confirmation screen. The email host runs four seconds behind the booking server. Sorting timestamps appears to put the confirmation before the reservation. Fixing clock synchronization reduces apparent inversions, yet even small residual uncertainty matters when requests finish within milliseconds.

Lamport's happened-before relation captures known dependencies. Events in one sequential process follow program order. Sending a message precedes receipt of that message. These relations compose transitively. When neither direction follows from the recorded dependencies, events are concurrent in this model. Physical simultaneity is a separate question. A logical clock assigns increasing numbers consistent with the observed dependencies.

```dot
"Reserve at 12:00:03" -> "Send confirmation"
"Send confirmation" -> "Receive at 12:00:00"
"Receive at 12:00:00" -> "Wall order inverted"
```

## Carry a counter across every causal edge

Each process starts at zero. Before a local event or send, increment its counter and attach the number to any outgoing message. On receipt, take the larger of the local and incoming numbers and add one. The extra increment places the receive strictly after both the preceding local event and the send. By transitivity, if event a precedes b, the number for a is smaller.

`POST /trace-events` accepts `event(id,process,clock,parentId,summary)` from authenticated producers. A collector stores events in arrival order. `GET /traces/{id}` sorts by clock and stable process identity for deterministic display and draws explicit parent links. One can impose a total order this way, but a smaller timestamp alone cannot prove causal influence. Independent operations can receive any relative scalar order.

```dot
"Booking 1" -> "Send 2"
"Mail local 1" -> "Receive 3"
"Send 2" -> "Receive 3"
"Receive 3" -> "Reply 4"
"Reply 4" -> "Booking receives 5"
```

## Worked example

At 50,000 events/s peak an eight-byte clock adds 400 KB/s before serialization. At 10,000/s average retaining that field for a day takes 6.912 GB. Parent identifiers and search indexes may cost more. Capture all message paths needed by the analysis, including delayed jobs. Missing edges are invisible to this clock.

The program generates two independent events, delivers a message, and collects entries in reverse order. It checks every recorded dependency against the final sort and identifies two unrelated events whose scalar numbers differ.

## Implementation

Save as `hld-lamport.py` and run `python hld-lamport.py` with Python 3.11 or newer.

```python
from collections import defaultdict

clocks = defaultdict(int)
previous, events, edges = {}, {}, []

def tick(process, name, message=None):
    incoming = events[message][0] if message else 0
    clocks[process] = max(clocks[process], incoming) + 1
    if process in previous:
        edges.append((previous[process], name))
    if message:
        edges.append((message, name))
    previous[process] = name
    events[name] = clocks[process], process

tick("B", "reserve")
tick("M", "local")
tick("B", "send")
tick("M", "receive", "send")
tick("M", "reply")
tick("B", "done", "reply")
arrival = list(reversed(events))
ordered = sorted(arrival, key=events.get)
for parent, child in edges:
    assert events[parent][0] < events[child][0]
print([(name, events[name][0]) for name in ordered])
assert events["local"][0] < events["send"][0]
assert events["done"][0] == 5
```

```text
[('reserve', 1), ('local', 1), ('send', 2), ('receive', 3), ('reply', 4), ('done', 5)]
```

## Reading the result

The mail host advances from one to three when it sees two. Booking jumps from two to five. The mail-local operation has a smaller number than send even though no message connects it to that send. The tie between reserve and local is broken deterministically by process name. Each clock update needs constant work and state. Sorting n collected events costs O(n log n).

Persist the counter across restarts if the same process identity continues, or issue a new incarnation and carry forward required dependencies. Validate incoming metadata and detect implausible jumps or counter exhaustion. Monitor missing parents and duplicate identities. Keep physical timestamps for latency measurements and use explicit dependencies or vector clocks when concurrency itself matters.

## Interview questions

### Can subtracting two logical timestamps measure latency?

The difference counts logical advances and jumps caused by communication. Use elapsed time on a monotonic local clock for duration.

### Why include process identity in a total order?

Independent nodes can generate the same number. A stable tie-breaker gives every reader the same order without claiming a real dependency.

### Does sorting by logical time implement a consensus log?

A reader may later receive an earlier event and reorder its view. Finalizing one shared prefix despite failures requires additional coordination.

## Revision

Advance locally, merge with the received maximum and increment. Causality implies increasing clock values. The reverse implication fails.
