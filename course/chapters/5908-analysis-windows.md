{"id": "analysis-windows", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Time zones and reporting windows", "level": "Intermediate", "tags": ["Assign a Sunday session to the right reporting week", "Analytical thinking"], "prerequisites": "ISO timestamps and calendar arithmetic", "related": ["analysis-denominators", "analysis-schema"], "sources": {"zoneinfo — IANA time zone support — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/zoneinfo.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework"}, "date": "2027-01-01", "project": true}

## Assign a Sunday session to the right reporting week

A learner studies late on Sunday by the server clock. The local dashboard attributes the session to Monday morning. The support team finds the same session ID in both extracts. There was only one opening. Its instant, a unique point in time, can have different calendar labels in different zones.

The exercise defines a reporting week as Monday at local midnight through the next Monday at local midnight, with the end excluded. Specify the zone before grouping. UTC is the base report and Asia/Kolkata is a separate calendar. A date alone loses the offset needed to move a session between them. Parse the full instant, convert to the requested zone, then derive the date and week label.

## Keep adjacent windows disjoint

An interval closed on the left and open on the right assigns a session at exactly midnight to the new week once. Using an end time of 23:59:59 can lose fractional seconds. Using inclusive endpoints in both weeks double counts the boundary. Build calendar boundaries in the reporting zone. In regions with daylight saving changes, elapsed hours between local midnights can vary.

The diagram follows S12 along both calendars. Convert before reducing a timestamp to a date. An offset attached after truncation cannot recover the four hours between the true instant and UTC midnight.

```dot
"S12 May 17 20:00Z" -> "Sunday May 17" [label="UTC"]
"S12 May 17 20:00Z" -> "Monday May 18" [label="Kolkata 01:30"]
"Sunday May 17" -> "Week 2" [label="L2"]
"Monday May 18" -> "Week 3" [label="L2"]
```

## Worked example

S12 records 301 seconds. In UTC it contributes L2 to week two. Add five hours and thirty minutes for this instant in Kolkata. The date advances to May 18. L2 leaves week two and enters week three. Distinct counts change from 3, 4, 2 to 3, 3, 3 for the observed rows.

Check the right edge too. S18 starts May 24 at 20:00 UTC. Locally this is May 25 at 01:30, outside all three local windows. Its 299 seconds would not have changed the active count anyway. A test that inspects only active totals could miss a faulty duration summary.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-windows` and add `study.py`, `clean.py` from `course/examples/_shared`. For portable time zone data run `python -m pip install tzdata==2026.6`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
UTC [['L1', 'L2', 'L4'], ['L1', 'L2', 'L3', 'L5'], ['L1', 'L6']]
Asia/Kolkata [['L1', 'L2', 'L4'], ['L1', 'L3', 'L5'], ['L1', 'L2', 'L6']]
offset required
```

## Reading the result

There is a coverage problem at the left edge. Local May 4 begins at May 3 18:30 UTC. The fixture starts five and a half hours later. Label the first local week partial. For a complete local report request data from the earlier boundary and adjust the eligibility window in the cleaning stage too. Filtering the original UTC extract again cannot restore absent rows.

Keep signup eligibility on a compatible clock. The supplied signup dates have day precision in UTC. To rebuild exact local registration denominators, request the original signup instants.

## Interview questions

### Why store a UTC instant as well as a displayed date?

The instant supports regrouping. A displayed date works for a fixed report, but loses the information needed when a business changes its calendar.

### How would you test the midnight rule?

Evaluate one microsecond before, at and after the boundary in the reporting zone. Verify counts across adjacent periods and repeat around an offset transition where applicable.

### Why might two local reports disagree even with correct conversion?

They may extract different UTC windows or date a session by completion. Compare source coverage and attribution clocks before comparing totals.

## Revision

Declare the clock and time zone. Convert before truncating. Use half-open boundaries and check coverage at both ends.
