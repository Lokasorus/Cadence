{"id": "hld-reliability", "p": "system", "g": "Fundamentals", "title": "Reliability", "level": "Intermediate", "tags": ["Detect a successful response that lost the intended result", "Fundamentals"], "prerequisites": "Event identities, replay and basic probability", "related": ["hld-availability", "mc-pubsub"], "sources": {"Reliability - AWS Well-Architected Framework": "https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html", "Google SRE Workbook · Implementing SLOs": "https://sre.google/workbook/implementing-slos/", "Transactional outbox pattern - AWS Prescriptive Guidance": "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"}, "date": "2026-12-31"}

## Detect a successful response that lost the intended result

A quiz service responds immediately to every submission. Minutes later a student sees no score. Another student sees two scores for one attempt. Endpoint availability alone cannot tell whether the system performed its job correctly over time. Build a reliability measure around the entire journey from accepted attempt to one correct visible result.

Assume scores are deterministic for a fixed answer key and a submission must appear within sixty seconds. Define a good operation as one accepted attempt with exactly one matching result by its deadline. Track late, missing, duplicate and wrong results separately. Record the answer-key version with the submission so a later correction does not silently change the expected answer.

## Reconcile two sources of evidence

`POST /attempts` writes `attempt(id,student,quiz,key_version,accepted_at,answers)` and a grading obligation together. A worker computes the score, writes `result(attempt_id,score,completed_at)` under a unique attempt ID and acknowledges. `GET /attempts/{id}` returns pending or complete after an ownership check. Keep answer data out of monitoring labels.

```dot
"Student" -> "API returns accepted"
"API returns accepted" -> "Volatile work list"
"Volatile work list" -> "Lost on restart"
```

Add an independent reconciliation job to compare accepted attempts with visible results. Start the scan from attempts. A scan of results alone cannot detect a missing row. A unique index blocks new duplicates, while an audit of imported rows can still detect historical duplication. Recompute a sample independently to catch consistent grading bugs. Reusing the same faulty implementation for both paths gives weak evidence.

```dot
"Accepted attempts" -> "Durable work" -> "Graders"
"Graders" -> "Results"
"Accepted attempts" -> "Reconciler"
"Results" -> "Reconciler"
"Reconciler" -> "Repair queue"
```

## Worked example

At 80,000 attempts daily and 2 KB each, retain about 4.8 GB of input for thirty days. A burst of 300 attempts/s needs 600 KB/s of input payload. Six graders at 50 attempts/s exactly match arrivals and have no spare capacity to drain a backlog. Losing one grader for two minutes adds 6,000 attempts if arrivals stay constant.

At audit time 100 seconds, attempts accepted at time zero have matured. An attempt accepted at 80 seconds still has forty seconds left. The fixture includes one correct result at the deadline, one duplicate, one missing result, one wrong score and one late completion.

## Implementation

Save as `hld-reliability.py` and run `python hld-reliability.py` with Python 3.11 or newer.

```python
from collections import defaultdict, Counter

# id -> acceptance time, independently verified expected score
attempts = {1:(0,8), 2:(0,9), 3:(0,7), 4:(0,6), 5:(0,8), 6:(80,9)}
rows = [(1,8,60), (2,9,20), (2,9,21), (4,5,10), (5,8,64)]

def audit(now):
    by_attempt = defaultdict(list)
    for key, score, completed in rows:
        if completed <= now:
            by_attempt[key].append((score, completed))
    counts = Counter()
    for key, (start, expected) in attempts.items():
        if now < start + 60:
            continue
        results = by_attempt[key]
        if not results:
            state = "missing"
        elif len(results) > 1:
            state = "duplicate"
        else:
            score, end = results[0]
            state = "wrong" if score != expected else "late" if end > start+60 else "good"
        counts[state] += 1
    return counts

report = audit(100)
print(sorted(report.items()))
print("good / mature", report["good"], sum(report.values()))
assert audit(140)["missing"] == 2
```

```text
[('duplicate', 1), ('good', 1), ('late', 1), ('missing', 1), ('wrong', 1)]
good / mature 1 5
```

## Reading the result

The denominator is five, so the good fraction is one fifth. This is an intentionally faulty test set, not an estimate for a real portal. A result arriving after its deadline should clear a repair ticket without retroactively making the original deadline successful. The code gives duplicate status precedence over wrong or late. Keep independent flags if an incident needs all causes.

With a attempts and r result rows the hash grouping costs expected O(a+r) time and O(r) auxiliary space. At scale scan bounded time partitions with a lateness allowance and a durable watermark. Repeat scans around the boundary for delayed ingestion. Retry missing grading jobs with the original attempt ID. Route conflicting results to review before changing a published grade.

## Interview questions

### Why exclude the attempt accepted at time 80?

At time 100 its contract still allows completion. Including immature attempts penalizes a healthy service whenever a new burst arrives.

### How can the service meet its response target and fail reliability?

The acknowledgement may precede a crash that loses queued work. The response metric sees a fast success while the end-to-end check detects missing results.

### How do you avoid repairing a legitimate regrade as a duplicate?

Give grading revisions their own identities and record which revision supersedes which. Require one current result per attempt and revision policy while preserving history for audit.

## Revision

Measure the promised result over a defined interval. Start from accepted work, check correctness and timeliness, then repair with stable identities.
