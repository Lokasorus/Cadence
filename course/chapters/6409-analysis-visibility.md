{"id": "analysis-visibility", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Refresh checks and row-level visibility", "level": "Advanced", "tags": ["Check freshness and row visibility as separate release conditions", "Business intelligence"], "prerequisites": "Dimension filters, aggregation and refresh rules", "related": ["analysis-star", "analysis-power-query"], "sources": {"Row-level security (RLS) with Power BI - Microsoft Fabric | Microsoft Learn": "https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security", "Data refresh in Power BI - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/connect-data/refresh-data", "Model relationships in Power BI Desktop - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand"}, "date": "2027-01-01", "project": true}

## Check freshness and row visibility as separate release conditions

A desktop author refreshes a report successfully and assumes every reader will see the expected data. A successful import establishes that a data source was read. It says little about the newest covered period or which rows belong in each viewer's result. Treat freshness and visibility as separate acceptance tests.

Freshness describes whether the report covers the latest required observation interval. A file's modification time or the last moment a refresh ran can be recent even when the underlying extract is old. Row-level security restricts the records available to a viewer according to a model role. A slicer is a reporting convenience. Clearing a slicer should never broaden the data beyond the viewer's authorized population.

## Configure a synthetic viewer role

Run the lab first. In Power BI Desktop use Get data, Text/CSV to import Activity, Learner and Dates from the generated files. Use those exact table names. Set all day, monday and joined fields to Date, seconds to Whole number and the remaining fields to Text. Create active one-to-many relationships from Learner[uid] to Activity[uid] and Dates[day] to Activity[day], filtering toward Activity only. Remove unintended automatic relationships.

In Manage roles create a role named MobileStudy. On Learner define the filter `[device] = "mobile"` using the DAX editor. The exercise treats device as a toy access partition. Real access policies should come from approved ownership data. Create cards with `Visible events = COALESCE(COUNTROWS(Activity),0)` and `Visible seconds = SUM(Activity[seconds])`. Add a table of learner IDs and events.

Use View as to select MobileStudy. Verify that only L1, L3, L4 and L6 appear. Clear report slicers and confirm the restricted totals remain unchanged. Test the unrestricted author view separately. For an authorized deployment, review role assignment and effective viewer permissions in the service. Do not infer access from a desktop author account.

The diagram gives each condition its own evidence. Publishing requires both checks to succeed. A fresh but wrongly scoped result must remain on hold.

```dot
"Source interval" -> "Freshness" [label="complete through May 24"]
"Role policy" -> "Visibility" [label="expected IDs"]
"Freshness" -> "Release review" [label="current"]
"Visibility" -> "Release review" [label="authorized"]
```

## Worked example

The unfiltered model contains sixteen accepted events totaling 6,790 seconds. The mobile role has ten events. The desktop registrations account for 480 plus 1,321 plus 299 seconds, or 2,100. Subtracting them gives the mobile control of 4,690 seconds. The role's weekly active counts are two, two and two.

The required exclusive coverage boundary is May 25 at midnight UTC. A load that finished May 25 but certified data only through the start of May 24 is stale. A missing final-day observation alone cannot establish that condition. Require a producer-supplied coverage marker.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-visibility` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
all (16, 6790, 12, 6) mobile (10, 4690, 8, 4)
release True
release False
release False
```

## Reading the result

The script compares the filtered fixture against a known entitlement list and rejects stale coverage. This tests the expected rows. It cannot establish that a native role, workspace assignment or refresh gateway is configured correctly. For an actual service, review refresh history, source accessibility and the roles under which the report is consumed.

Multiple model roles may combine additively. Verify the effective permission set for representative viewers. A viewer with extra editing privileges can have different access from a report consumer. Keep sensitive content out of a teaching file even when a role exists.

## Interview questions

### Why avoid using the latest event date as a watermark?

A fully loaded period can have no events. A producer completion marker addresses coverage directly. Compare both signals when diagnosing a late feed.

### What if a role displays the correct number of rows but the wrong owners?

Counts cannot prove membership. Compare stable identifiers and expected ownership for the test population as well as totals.

### How would you handle a failed scheduled refresh?

Preserve the last trusted snapshot, expose its coverage cutoff and investigate the source or gateway. Repeat freshness and visibility checks after recovery before marking the report current.

## Revision

Separate source coverage from refresh time. Test roles with known IDs and cleared filters. Distinguish an expected aggregate from a verified native permission.
