{"id": "analysis-queue", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Model a support queue and staffing demand", "level": "Intermediate", "tags": ["Estimate staffing pressure during a burst of support tickets", "Analytics portfolio"], "prerequisites": "Averages, elapsed minutes and a priority queue", "related": ["analysis-spread", "analysis-forecast"], "sources": {"heapq — Heap queue algorithm — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/heapq.html", "Shared Resources — SimPy 4.1.2.dev16+gf43816490 documentation": "https://simpy.readthedocs.io/en/latest/topical_guides/resources.html", "Capacity planning in Connect Customer - Amazon Connect Customer": "https://docs.aws.amazon.com/connect/latest/adminguide/capacity-planning.html"}, "date": "2027-01-01", "project": true}

## Estimate staffing pressure during a burst of support tickets

A support lead sees five completed tickets with an average handling time of thirteen minutes. They ask whether one agent can handle five tickets during the next hour. Multiplying volume by the mean estimates workload. It cannot predict how long the fifth customer will wait if all requests arrive together.

Separate three clocks. Arrival is the time a ticket enters the queue. Waiting time ends when service starts. Handling time covers the work until the agent becomes available again. The synthetic support table has opening dates and elapsed minutes. It lacks the intraday arrival sequence, so the exercise supplies a hypothetical burst explicitly. This is a scenario, not a reconstruction of the observed queue.

## Turn demand into an event simulation

K1 through K5 have handling times of 8, 12, 15, 20 and 10 minutes. K6 is unfinished and has null timing values. Use the five completed examples for the scenario and report the exclusion. A completed-only average could underestimate typical demand if longer tickets remain open.

Assume identical agents, a single first-come queue, uninterrupted service and no abandonment. Maintain a min-heap of next available times. For each arrival take the earliest available agent. Service begins at the later of arrival and availability. Return the finish time to the heap. The diagram follows the first three calls with two agents.

```dot
"K1 at 0" -> "Agent free at 8" [label="8 min"]
"K2 at 2" -> "Agent free at 14" [label="12 min"]
"Agent free at 8" -> "K3 starts at 8" [label="arrived at 4"]
"K3 starts at 8" -> "Free at 23" [label="15 min"]
```

## Worked example

Assume tickets arrive at minutes 0, 2, 4, 6 and 8. One agent begins work at 0, 8, 20, 35 and 55. Waits are 0, 6, 16, 29 and 47 minutes. The last ticket finishes at minute 65. The observed five jobs require more work than one agent can complete within a sixty-minute shift.

With two agents K3 waits until minute eight. K4 starts at fourteen and K5 starts at twenty-three. Their waits are four, eight and fifteen minutes. Four out of five customers begin service within ten minutes. Check a three-agent alternative before recommending a target.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-queue` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 [0, 6, 16, 29, 47] 65 2
2 [0, 0, 4, 8, 15] 34 4
3 [0, 0, 0, 2, 6] 28 5
invalid queue
```

## Reading the result

Three agents meet the ten-minute threshold for the full burst in this scenario. That is a useful operational comparison. It cannot establish a reliable hiring level from five historical durations. Request actual arrival timestamps, handling-time distributions, breaks, skill groups and unfinished-ticket ages.

A heap keeps the next assignment efficient as agent count grows. A simple minimum over a list is easier to inspect for two agents. Whichever implementation is chosen, test a simultaneous arrival and an empty queue before using the result in a planning discussion.

## Interview questions

### Why exclude K6 instead of filling handling time with zero?

It is unfinished. A zero would understate work. Track it separately and stress-test plausible remaining durations.

### Why can low average utilization coexist with long waits?

Work may arrive in a burst followed by idle time. Daily averages conceal queues within the shift. Model arrivals at the decision's time resolution.

### What would justify adding a third agent?

Compare the service target, overtime, demand variability and alternatives such as staggered coverage over many realistic days. A single burst identifies sensitivity and the data needed for a decision.

## Revision

Keep arrival, wait and work separate. Document the simulated schedule. Compare staffing against both delay and completion targets and disclose unfinished tickets.
