{"id": "analysis-accessible", "p": "analysis", "g": "Data analysis", "module": "Business intelligence", "title": "Dashboard layout accessibility and labels", "level": "Intermediate", "tags": ["Make a weekly decline understandable without color or hover", "Business intelligence"], "prerequisites": "Weekly measures and visual interactions", "related": ["analysis-drill", "analysis-chart"], "sources": {"Design Power BI Reports for Accessibility - Power BI | Microsoft Learn": "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-creating-reports", "Build Dashboards for Accessibility - Tableau": "https://help.tableau.com/current/pro/desktop/en-us/accessibility_dashboards.htm", "Understanding Success Criterion 1.4.1: Use of Color | WAI | W3C": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html", "Understanding Success Criterion 1.4.3: Contrast (Minimum) | WAI | W3C": "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"}, "date": "2027-01-01", "project": true}

## Make a weekly decline understandable without color or hover

A report shows a red arrow and a large two. The reader cannot tell whether two is the number of events, learners or percentage points lost. Someone using a keyboard cannot reach the tooltip that contains the definition. A useful dashboard must communicate the measure, time period, comparison and data quality in its visible layout and its accessible reading order.

Start with the decision. The viewer needs to know whether to investigate a decline, which week changed and how much evidence supports that conclusion. Introduce the period and current selection first, then the key count, trend, exact values and limitations. A small set of components with distinct purposes is easier to navigate than a grid of cards repeating similar numbers.

## Construct the reading order

Run the lab to get Activity, Learner and Dates. In Power BI Desktop import the files, connect the unique Dates[day] and Learner[uid] fields to their Activity counterparts and set date fields to Date. Use the following measure in a weekly chart and a table grouped by Dates[monday].

`Active learners = COALESCE(CALCULATE(DISTINCTCOUNT(Activity[uid]), KEEPFILTERS(Activity[seconds] >= 300)), 0)`

Place a visible title above the chart. Write Weekly active learners, May 4 to 24, 2026 UTC. Add a subtitle defining an active learner as someone with at least one accepted five-minute event that week. Show direct values and a text comparison beneath the trend. Set the chart's alternative text in its formatting properties and arrange tab order using the Selection pane. Exclude purely decorative elements from navigation.

The diagram is the proposed keyboard path. A compact phone layout stacks the same items vertically. Keep a table with date and count available even when the chart is displayed.

```dot
"Period and filters" -> "Weekly trend" [label="focus"]
"Weekly trend" -> "Exact values" [label="table"]
"Exact values" -> "Coverage note" [label="limitations"]
```

## Worked example

The final week has two active learners compared with four in the previous week. Write “Two fewer active learners than the week starting May 11, down 50 percent.” A downward arrow may reinforce the text. The result must remain clear if all colors are removed.

For normal-sized text on white, compare a deep teal with a pale gray. The contrast calculation converts each sRGB channel to linear light, forms relative luminance, then divides the lighter luminance plus 0.05 by the darker plus 0.05. A ratio of at least 4.5 to one is the WCAG AA minimum for ordinary text in the applicable context.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-accessible` and add `study.py`, `clean.py`, `bi.py` from `course/examples/_shared`. No packages are needed. Run this in a fresh lab folder. It writes Activity.csv, Learner.csv and Dates.csv. The Python tests verify the data and expected results independently of the BI software. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
174665 10.0
AAAAAA 2.32
2 active learners, change -2, -50%
2 active learners, change +2, no percentage baseline
```

## Reading the result

The light gray fails for normal text. A passing color pair checks just one aspect of accessibility. Test the actual rendered background, keyboard reachability, reading order, high contrast settings, magnification and screen-reader output. In Tableau provide a clear dashboard title, meaningful sheet captions and accessible underlying data.

A static description of this snapshot becomes wrong after filters change. Bind changing descriptions to measures where supported or use stable alternative text describing the chart purpose plus an adjacent dynamic table. Do not rely on a hover-only explanation for the cutoff.

## Interview questions

### Why include absolute counts with the percentage?

Two people can produce a dramatic relative change on a small base. Counts expose that scale and make the statement interpretable.

### What happens when the previous period is zero?

A relative change is undefined. Show the new count, absolute difference and a clear explanation instead of a fabricated percentage.

### How would you verify the report without a mouse?

Move focus through the filters, chart, table and notes. Confirm the selected period, counts and data limitations can all be obtained. Repeat after changing the device filter and returning to the overview.

## Revision

Lead with the period and unit. Use direct labels and accessible tables. Check contrast, focus order and zero baselines independently.
