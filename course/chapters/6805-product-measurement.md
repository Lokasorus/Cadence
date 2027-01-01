{"id": "product-measurement", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Event instrumentation and measurement plans", "level": "Intermediate", "tags": ["Count a return once even after an offline retry", "Delivery and product decisions"], "prerequisites": "A metric contract and keyed records", "related": ["product-north-star", "product-requirements"], "sources": {"Amplitude · Create a tracking plan": "https://amplitude.com/docs/data/create-tracking-plan", "Privacy Principles": "https://www.w3.org/TR/privacy-principles/", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Getting informed consent for user research - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/getting-users-consent-for-research"}, "date": "2027-01-01"}

## Count a return once even after an offline retry

A moderator records a successful return on an offline device. At synchronization the receiver acknowledges the upload too late, so the same observation appears twice. A report that counts rows awards the learner two successes. An event is a record of something that happened. A tracking plan specifies when each record exists, what it means and how to reconcile it with other records.

Build a paper specification for a consented study and exercise it on invented rows. No event is emitted by Cadence. The research lead first fixes the task, obtains permission and issues one temporary study token per enrolled person. A separate eligibility register ensures one first eligible return. A token can still identify a participant when combined with that register, so restrict access and keep the linkage separate.

## Version one event dictionary

**Assigned.** The experiment coordinator creates one row before rendering the reader. Fields are a positive integer token and arm A for ordinary reading or B for the suggestion. Include all eligible assignments, even when the suggestion cannot render. Reconcile this register with enrollment before computing any result.

**Observed.** After 120 seconds or a witnessed early exit, the moderator closes the task once. Record the token, whole focused seconds at the intended section within the window and a Boolean for whether the first deliberate navigation landed elsewhere. No navigation gives false. A wrong first jump followed by recovery can yield both flags. Unknown observation stays missing. Keep the task content, names, journal and titles out of both tables.

**Delivery.** Use one isolated dataset per study and schema version. Within a table, the token identifies one logical event. An identical retry is harmless. A conflicting retry needs review. Reject extra fields at collection. Reconcile in batches so out-of-order arrival alone never drops an observation.

The diagram shows why the assignment register drives the join. A missing outcome should produce a visible gap even if the observation table looks tidy.

```dot
"Assignment" -> "One row per token" [label="retain all"]
"Observation" -> "Validate" [label="fields and types"]
"Validate" -> "One row per token" [label="collapse retries"]
"One row per token" -> "Review" [label="gaps or conflicts"]
"One row per token" -> "Report" [label="complete"]
```

## Worked example

Token 7 reaches exactly 60 focused seconds. Token 8 exits after 25 seconds following a wrong jump. Token 9 has no observation. With a retry for token 7, a naive count sees three rows for three assignments and two successes. The keyed join finds only two distinct outcomes, one known success and one missing record. Hold the report until the gap is resolved.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
def index(rows, fields):
    result = {}
    for row in rows:
        if set(row) != set(fields):
            raise ValueError("unexpected schema")
        key = row["token"]
        if type(key) is not int or key < 1:
            raise ValueError("invalid token")
        if "arm" in row:
            if row["arm"] not in ("A", "B"):
                raise ValueError("invalid arm")
        elif (type(row["seconds"]) is not int or not 0 <= row["seconds"] <= 120
              or type(row["wrong"]) is not bool):
            raise ValueError("invalid observation")
        if key in result and result[key] != row:
            raise ValueError("conflicting retry")
        result[key] = row
    return result

def reconcile(assignments, events):
    roster = index(assignments, ["token", "arm"])
    seen = index(events, ["token", "seconds", "wrong"])
    if seen.keys() - roster.keys():
        raise ValueError("unassigned observation")
    return len(roster), sum(x["seconds"] >= 60 for x in seen.values()), sorted(roster.keys() - seen.keys())

arms = [dict(token=k, arm=a) for k,a in [(7,"A"),(8,"B"),(9,"B")]]
x = dict(token=7, seconds=60, wrong=False)
rows = [x, dict(token=8, seconds=25, wrong=True), x.copy()]
print(reconcile(arms, rows))
assert reconcile(arms, rows) == (3,1,[9])
assert reconcile(arms, rows+[dict(x, token=9)]) == (3,2,[])
for bad in [dict(x, seconds=59), dict(x, title="private"),
            dict(x, seconds=121), dict(x, token=10)]:
    try:
        reconcile(arms, rows+[bad])
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("invalid record accepted")
```

```text
(3, 1, [9])
conflicting retry
unexpected schema
invalid observation
unassigned observation
```

## Reading the result

Use the returned totals to check coverage, then group complete outcomes by original arm for the experiment. The list of missing tokens is for restricted reconciliation only. A conflicting retry cannot be resolved by sorting device clocks. Verify the original observation with the moderator or mark the evidence incomplete.

Before recruitment specify withdrawal handling and a deletion deadline. For this exercise destroy row-level study files and linkage after the agreed review period, within seven days of study close. Keep only authorized aggregates after checking for small groups.

## Interview questions

### Why retain assignments separately?

An observation-only table loses people whose task never closes. The roster makes missingness measurable and keeps fallbacks in the comparison.

### What if an upload arrives before its assignment?

Reconcile after the agreed delivery window. Quarantine unmatched rows for investigation and never create assignments from outcomes.

### What changes for repeated sessions?

A token alone would merge distinct attempts. Introduce a study-scoped attempt key and specify which attempt enters the primary metric before collecting data.

## Revision

Define the trigger, grain and owner of each record. Minimize fields, validate before deduplication, preserve gaps and set a deletion date.
