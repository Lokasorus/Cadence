{"id": "analysis-outliers", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Outliers and measurement errors", "level": "Intermediate", "tags": ["Investigate a day-long session without deleting a diligent learner", "Analytical thinking"], "prerequisites": "Sorted lists, medians and measurement units", "related": ["analysis-missing", "analysis-schema"], "sources": {"1.3.5.17. Detection of Outliers": "https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm", "statistics — Mathematical statistics functions — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/statistics.html", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework"}, "date": "2027-01-01", "project": true}

## Investigate a day-long session without deleting a diligent learner

A usage report highlights an 86,400-second study event. That one number dwarfs the other observations. A hasty fix would remove the largest duration in every export. On the next healthy day this rule could discard a real study session simply for being the longest.

An outlier is unusual relative to a reference distribution. A measurement error violates what the recording process should have captured. We have two kinds of evidence. The client contract caps a single focused observation at two hours. An independent statistical screen can identify unusual observations that still meet that contract. Treat each signal according to what it establishes.

## Use a robust reference

Start with a reviewed set of accepted measurements. Compute its median, then find the median absolute deviation, or MAD, by taking the median of distances to that center. A single large value has limited influence on the middle rank. A modified score rescales the distance using a normal-reference constant. For this exercise an absolute score above 3.5 sends the record to review. This is a screening convention, with no guarantee about the rate of false alarms for a skewed study population.

```math
M_i=\frac{0.6745(x_i-\mathrm{median}(x))}{\mathrm{MAD}}
```

The diagram gives the hard contract priority. A reviewer sees both the original value and the reason. The statistical route keeps plausible events available pending investigation.

```dot
"Candidate seconds" -> "Quarantine" [label="outside 0 to 7200"]
"Candidate seconds" -> "Compare to median" [label="within contract"]
"Compare to median" -> "Review" [label="large score"]
"Compare to median" -> "Keep" [label="ordinary"]
```

## Worked example

The sixteen accepted durations have middle values 360 and 420, so their median is 390 seconds. Sort the distances from 390 and average the two middle distances to obtain 130 seconds. A 900-second observation sits 510 seconds from the center, giving a score of about 2.65. A proposed 1,800-second session scores about 7.32. Its half hour is entirely possible, so verify it using pause events or a second measurement before excluding it.

E16 lasts exactly one day. Adding it back would raise the total from 6,790 to 93,190 seconds. That round number suggests a timer or conversion defect worth reproducing. It cannot tell us which defect occurred.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-outliers` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
mean 424.375 5481.76
900 ('keep', 2.65)
1800 ('review', 7.32)
86400 contract
```

## Reading the result

The mean changes dramatically when E16 returns, even though only one observation was added. Preserve the original export and send the bad record to the telemetry owner. A capped replacement at 7,200 would make L2 appear active in week three without evidence of real study.

If all baseline values coincide, the deviation can be zero. Adding a tiny constant would generate arbitrary scores. Use the contract, inspect the measurement resolution and collect a broader reference before issuing relative alerts.

## Interview questions

### Should every high score be removed?

A rare long session may be the behavior under study. Check timer evidence and show sensitivity to its inclusion before changing the report.

### Why separate the reference from future candidates?

Fitting the rule on a faulty batch can normalize the defect. Monitor changes in the baseline too, especially after a new timer release.

### How would a new long-form course change the investigation?

Stratify by lesson format if justified and large enough. Reassess the expected spread and verify the cap with the owner before changing any historical classification.

## Revision

Distinguish unusual from impossible. Check units and bounds first. Guard zero dispersion, retain raw evidence and document exclusions.
