{"id": "hld-dr", "p": "system", "g": "Production", "title": "Disaster recovery", "level": "Advanced", "tags": ["Choose a recovery plan that meets both business limits", "Production"], "prerequisites": "Replication, recovery boundaries and backups", "related": ["hld-multiregion", "hld-replication"], "sources": {"AWS · Disaster recovery options in the cloud": "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html", "Google Cloud · Multi-regional deployment archetype": "https://cloud.google.com/architecture/deployment-archetypes/multiregional", "PostgreSQL · Log shipping standby servers": "https://www.postgresql.org/docs/current/warm-standby.html"}, "date": "2027-01-01"}

## Choose a recovery plan that meets both business limits

A digital library can tolerate losing the last fifteen minutes of anonymized reading analytics. It cannot lose the borrowing record for a rare book that has already left the desk. A regional outage, an accidental deletion and an incompatible release have different recovery paths. One generic recovery plan gives a misleading sense of preparedness.

The recovery point objective, RPO, bounds the acceptable amount of lost history measured in time. The recovery time objective, RTO, bounds how long service can remain disrupted under the agreed definition of recovery. Actual recovery point and elapsed time are observations from an incident or drill. The newest backup file is useful only if it can be restored, interpreted and reconciled.

```dot
"Bad deletion" -> "Primary"
"Primary" -> "Replica also deletes"
"Replica also deletes" -> "Failover repeats error"
```

## Recover a consistent service rather than an isolated table

For each service record `plan(failureClass,dataSet,dependency,owner,rpo,rto)`. Select protected backups and replay logs for logical damage. A pilot-light design keeps core resources ready, a warm standby runs a smaller working deployment and a fully active second region can handle ongoing traffic. Faster infrastructure recovery usually increases standing cost and coordination. An active replica can still faithfully replicate a mistaken deletion.

A recovery controller accepts an authorized `POST /drills` with a source snapshot and an isolated destination. Restore data, apply contiguous changes to a safe boundary and check business invariants. Validate identity, configuration, routing, object references and worker queues. `GET /drills/{id}` reports the latest verified point and the timing of each phase. For a real cutover prevent conflicting writes and reconcile the requests that were active during the interruption.

```dot
"Detect and contain" -> "Restore database"
"Detect and contain" -> "Prepare compute"
"Restore database" -> "Replay verified changes"
"Replay verified changes" -> "Validate service"
"Prepare compute" -> "Validate service"
"Validate service" -> "Reopen traffic"
```

## Worked example

A failure occurs at second 3,600. The latest verified snapshot represents second 3,000. Continuous logs reach 3,480 before a gap. The recovered data is 120 seconds behind even if another later file exists. Restoring 48 GB at a sustained 200 MB/s takes 240 seconds before log replay. At peak 2,000 changes/s of 500 bytes the log stream adds 1 MB/s. A ten-minute buffer needs at least 600 MB at that rate.

Detection and containment take 60 seconds. Compute preparation takes 180 seconds in parallel with restore and a further 90 seconds of replay. Validation takes 70 and routing takes 30. The program computes the longest dependency chain and checks a stricter recovery point target separately.

## Implementation

Save as `hld-dr.py` and run `python hld-dr.py` with Python 3.11 or newer.

```python
def recoverable(snapshot, segments):
    point = snapshot
    for start, end in sorted(segments):
        if start > point:
            break
        point = max(point, end)
    return point

def completion(stages):
    ends = {}
    for name, seconds, parents in stages:
        ends[name] = seconds + max((ends[p] for p in parents), default=0)
    return ends

point = recoverable(3000, [(3300, 3480), (3000, 3300), (3520, 3600)])
stages = [
    ("contain", 60, []),
    ("compute", 180, ["contain"]),
    ("restore", 240, ["contain"]),
    ("replay", 90, ["restore"]),
    ("validate", 70, ["compute", "replay"]),
    ("route", 30, ["validate"])]
elapsed = completion(stages)["route"]
loss = 3600 - point
print("loss seconds", loss, "elapsed", elapsed)
assert (loss, elapsed) == (120, 490)
for rpo, rto in [(180, 600), (60, 600), (180, 480)]:
    print(rpo, rto, loss <= rpo and elapsed <= rto)
```

```text
loss seconds 120 elapsed 490
180 600 True
60 600 False
180 480 False
```

## Reading the result

The gap after 3,480 prevents claiming the final segment. Parallel work contributes the longer path, so 490 seconds includes compute preparation only to the extent it delays validation. The first target passes, the next fails on data loss and the third fails on restoration time. Sorting n segments costs O(n log n). A dependency-ordered stage list takes linear work in stages and links.

The example uses known durations and trusted compatible segments. Drills must measure actual transfer rate and verify lineage, integrity and application semantics in an isolated environment. Protect recovery privileges independently, monitor recovery-point freshness and regularly exercise restoration when ordinary control systems are unavailable.

## Interview questions

### Can hourly backups support a five-minute recovery point?

Only with additional recoverable changes or another mechanism that closes the gap. Snapshot frequency alone leaves up to an hour at risk.

### Why can a database restore finish before recovery is complete?

The application may still lack object data, permissions, routing, capacity or a consistent queue position. Measure the first verified user operation.

### How would you recover after an erroneous batch write?

Contain further changes, restore to an isolated point before the error, identify valid later operations and reconcile them deliberately before switching or repairing live data.

## Revision

Set time and loss limits per failure class. Verify contiguous history, compute the critical path and measure recovery through a real user operation.
