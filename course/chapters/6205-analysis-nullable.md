{"id": "analysis-nullable", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Missing data and nullable columns", "level": "Intermediate", "tags": ["Preserve unknown outcomes through a threshold test", "Python for analysts"], "prerequisites": "Boolean masks and duration validation", "related": ["analysis-indexing", "analysis-missing"], "sources": {"Working with missing data — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/missing_data.html", "Nullable integer data type — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/integer_na.html", "Indexing and selecting data — pandas 3.1.2 documentation": "https://pandas.pydata.org/docs/user_guide/indexing.html"}, "date": "2027-01-01", "project": true}

## Preserve unknown outcomes through a threshold test

A support analyst asks how many timers failed the five-minute rule. A spreadsheet marks a blank as short. A Python script drops the row. A third report treats it as a technical failure. Those decisions produce different denominators even though the same source arrived. The first step is to keep the uncertainty visible long enough to apply an explicit rule.

A nullable integer column stores whole-number observations with a missing state. Pandas names the extension dtype Int64 with a capital I. Comparing a missing value in this dtype with a threshold produces an unknown Boolean result. Use isna to detect that state. Equality with a missing marker is unsuitable because an unknown value cannot establish equality.

## Separate quality from eligibility

Start from one row per logical study event with a known session. Exclude the opening and orphan and collapse the identical retry. E10 has no measurement. E16 has a measurement outside the client range. Keep the two causes distinguishable before masking invalid values. For this calculation neither provides evidence of eligibility.

The diagram follows three states into a nullable Boolean series. A final Boolean filter can drop unknown rows by design. Count them before filtering and explain the population of any mean computed afterward.

```dot
"18 linked events" -> "16 valid" [label="timer range"]
"18 linked events" -> "2 unknown outcomes" [label="null or invalid"]
"16 valid" -> "12 true" [label="at least 300"]
"16 valid" -> "4 false" [label="short"]
```

## Worked example

For E10 the raw duration is missing. It stays missing after the range check. E16 holds 86,400 seconds, which would pass a lower-bound-only test. The range rule masks it first. E18 holds 299 and contributes a known false.

Among measured observations the fraction qualifying is twelve divided by sixteen, or 75 percent. If the objective is to measure the share of all linked attempts with verified success, use twelve divided by eighteen, about 66.67 percent. Assuming both unknowns actually qualify would give fourteen divided by eighteen, about 77.78 percent. Those limits describe incomplete observations under the stated contract.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-nullable` and add `study.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
missing ['E10'] range ['E16']
true 12 false 4 unknown 2
measured 75.00% verified 66.67% upper 77.78%
```

## Reading the result

The measured mean skips missing values. The filled scenarios intentionally change the interpretation. Preserve the original nullable series for other consumers. For a sum over a completely missing group, min_count equal to one requires at least one known measurement before returning a numeric result. That protects a report from silently displaying zero for an unobserved group.

Within the fixture each linked study event has its own opening. If several attempts can occur in one session, decide whether the requested unit is attempts or openings before using these counts.

## Interview questions

### Why use Int64 for a timer?

It preserves whole seconds while representing missing data explicitly. If the instrument captures fractions, choose a suitable numeric type and define the rounding stage instead.

### Why can an invalid timer raise a success rate?

A huge value passes the minimum. Enforce the full measurement domain before deciding eligibility and retain invalid counts.

### Can filling every unknown with false ever be meaningful?

It measures verified success among all eligible attempts under an explicit definition. It is misleading as a claim that every missing attempt actually failed. Report both coverage and the chosen rate.

## Revision

Retain nullable outcomes. Distinguish invalid and missing inputs. Audit the three Boolean states and state which rows enter each denominator.
