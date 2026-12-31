{"id": "hld-detector", "p": "system", "g": "Distributed systems", "title": "Failure detection", "level": "Advanced", "tags": ["Turn a long silence into a graded suspicion score", "Distributed systems"], "prerequisites": "Heartbeat intervals, probabilities and timeouts", "related": ["hld-heartbeats", "hld-gossip"], "sources": {"Akka · Phi accrual failure detector": "https://doc.akka.io/libraries/akka-core/current/typed/failure-detector.html", "Das, Gupta and Motivala · SWIM": "https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf"}, "date": "2027-01-01"}

## Turn a long silence into a graded suspicion score

Two workers send heartbeats every second on average. One normally varies by a few milliseconds. The other occasionally pauses for half a second. A single 1.4-second timeout produces frequent false alarms for the second worker while detecting the first more slowly than necessary. A failure detector turns observations into a suspicion level. A separate policy decides what action that level warrants.

A fixed timeout gives a yes or no answer. An accrual detector instead estimates how surprising the current silence would be under recent healthy behavior. In a phi detector the score is the negative base-ten logarithm of the modeled probability that a healthy interval exceeds the observed gap. A tail probability of one in a thousand corresponds to phi 3. This is a probability about observations under a model, not the posterior probability that a worker has died.

```dot
"Stable worker" -> "Fixed 1.4 seconds"
"Jittery worker" -> "Fixed 1.4 seconds"
"Fixed 1.4 seconds" -> "Same decision"
```

## Separate measurement from action

Accept a heartbeat only from an authenticated current member. Keep `peer(id,lastReceipt,intervalWindow,incarnation)`. Estimate the interval distribution from a bounded recent history. Apply a variance floor so unusually regular traffic does not classify tiny deviations as exceptional. Begin with a conservative startup policy until enough intervals exist. A provider might include an extra pause allowance or use a different distribution when tails are heavy.

`GET /health/peers` exposes the gap, sample size and score. A moderate score can reduce new assignments. A larger score can request an independent probe through another network path. A membership decision may still require a lease transition or quorum. Add recovery hysteresis, such as several normal samples before full traffic, to avoid oscillation.

```dot
"Arrival intervals" -> "Estimate distribution"
"Current gap" -> "Tail probability"
"Estimate distribution" -> "Tail probability"
"Tail probability" -> "Suspicion score"
"Suspicion score" -> "Route less"
"Suspicion score" -> "Probe independently"
```

## Worked example

For a normal approximation with mean 1 second and standard deviation 0.1 second, a 1.4-second gap is four standard deviations above the mean. The one-sided tail is about 0.0000317 and phi is about 4.5. With standard deviation 0.4 the same gap is only one deviation above the mean and phi is about 0.8.

At 8,000 peers and one 160-byte heartbeat each second, average input is 1.28 MB/s. If half arrive in a tenth of a second, peak rate over that interval reaches 40,000/s. Keeping 100 eight-byte intervals per peer requires 6.4 MB plus metadata. The code uses population standard deviation and an explicit numerical floor for extremely small tails.

## Implementation

Save as `hld-detector.py` and run `python hld-detector.py` with Python 3.11 or newer.

```python
from math import erfc, log10, sqrt
from statistics import fmean, pstdev

def phi(intervals, gap):
    if len(intervals) < 4:
        return None
    if gap < 0 or min(intervals) <= 0:
        raise ValueError("invalid elapsed time")
    sigma = max(0.05, pstdev(intervals))
    z = (gap - fmean(intervals)) / sigma
    tail = 0.5 * erfc(z / sqrt(2))
    return -log10(max(tail, 1e-15))

def action(score):
    if score is None:
        return "warming"
    if score >= 4:
        return "probe"
    return "reduce" if score >= 2 else "normal"

stable = [0.9, 1.1] * 5
jittery = [0.6, 1.4] * 5
for samples in (stable, jittery):
    score = phi(samples, 1.4)
    print(round(score, 2), action(score))
assert action(phi([1], 10)) == "warming"
assert phi(stable, 1.4) > phi(jittery, 1.4)
assert phi([1] * 10, 100) == 15
```

```text
4.5 probe
0.8 normal
```

## Reading the result

The stable worker triggers a probe. The jittery worker stays within its learned range. The cap at 15 avoids a logarithm of zero and should not be interpreted as measured certainty. This implementation scans k intervals for each evaluation. Rolling sums and a bounded deque can reduce update cost, with care for numerical stability.

Evaluate detection delay and false suspicions against labeled outages and healthy pauses. Track observer CPU stalls separately. Samples collected during outages can distort the next baseline. Heavy tails or rapidly changing workloads may favor empirical quantiles and explicit probe retries. Never let one statistical threshold grant a second writer exclusive rights.

## Interview questions

### Why does phi rise as silence continues?

For a fixed distribution the chance of a healthy interval exceeding a longer delay falls. Taking the negative logarithm turns that smaller tail into a larger score.

### Why use a variance floor?

Perfectly regular samples can yield zero estimated deviation. The floor prevents division by zero and represents a minimum tolerance for timer noise.

### How would you select an operating threshold?

Replay real arrival sequences with known failure windows. Compare time to detect with unnecessary traffic removals, then choose thresholds separately for reversible routing and expensive recovery.

## Revision

Estimate healthy gaps, quantify surprise and choose a response proportional to risk. Validate assumptions with observed behavior and retain an independent authority for ownership.
