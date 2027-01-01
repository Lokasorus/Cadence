{"id": "analysis-plot", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Plotting with Matplotlib and Seaborn", "level": "Intermediate", "tags": ["Plot distinct learners without averaging away their identities", "Python for analysts"], "prerequisites": "Grouped summaries, units and chart scales", "related": ["analysis-resample", "analysis-chart"], "sources": {"Quick start guide — Matplotlib 3.11.2 documentation": "https://matplotlib.org/stable/users/explain/quick_start.html", "matplotlib.figure.Figure.savefig — Matplotlib 3.11.2 documentation": "https://matplotlib.org/stable/api/_as_gen/matplotlib.figure.Figure.savefig.html", "seaborn.barplot — seaborn 0.13.2 documentation": "https://seaborn.pydata.org/generated/seaborn.barplot.html", "Data visualisation: charts – Government Analysis Function": "https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/"}, "date": "2027-01-01", "project": true}

## Plot distinct learners without averaging away their identities

A dashboard is supposed to show weekly active learners. A chart drawn from the event table shows fractional values between zero and one. The author gave a plotting function a Boolean qualification flag. The default mean answers what share of recorded events qualified. It cannot count distinct people without knowing their identities and the grouping rule.

Separate computation from presentation. Pandas computes the metric. Seaborn maps each weekly row to a bar and Matplotlib controls the surrounding figure, axis labels and export. A figure is the entire drawing surface. An axes object is a plot region with its own coordinate system. Keeping explicit references helps when several figures are produced in one script.

## Decide what a bar represents

Filter to durations of 300 seconds or more and count unique learner IDs inside each week. Complete the three-week calendar and assert uniqueness of the display rows. In Seaborn set estimator to sum and disable error bars for this already aggregated snapshot. This is a descriptive count of a synthetic extract. An uncertainty interval would require a meaningful sampling model.

The diagram shows the two possible transformations from the same events. Both may be useful. Only one answers how many different learners reached the threshold.

```dot
"Six week-one events" -> "Four qualify" [label="duration"]
"Four qualify" -> "Three learners" [label="unique uid"]
"Six week-one events" -> "66.7 percent" [label="mean flag"]
"Three learners" -> "Bar height 3" [label="count scale"]
```

## Worked example

The qualifying week-one IDs are L1, L1, L2 and L4. Deduplication gives three. Dividing the four qualifying records by six observations instead yields about 66.7 percent. Keep the count axis at zero and use integer ticks. Label each bar directly so someone can read the numbers without estimating grid positions.

The three plotted points should correspond to May 4, May 11 and May 18 in that order. Place dates in explicit calendar order. Sorting a text label alphabetically would put May 11 before May 4.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-plot` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install pandas==3.1.2 numpy==2.5.4 matplotlib==3.11.2 seaborn==0.13.2`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
event share 0.667
bars [3, 4, 2]
image (640, 960)
```

## Reading the result

![Weekly active learners in May 2026 UTC. May 4 had three, May 11 had four and May 18 had two.](result.png)

Compare your `weekly.png` with this saved example and the printed bar heights. The middle week peaks at four and the last week has two active learners. A suitable text description is “Weekly active learners rose from three to four, then fell to two in the final week.” Include the minimum duration and UTC boundaries in accompanying material.

The Agg backend saves the chart without a desktop window. Closing each figure avoids accumulating many open graphics in a recurring job. The pixel dimensions come from inches multiplied by dots per inch. Inspect the export for clipping as well as verifying the underlying numbers.

## Interview questions

### Why disable error bars?

The input contains a single exact count for each observed week. To display model uncertainty compute an appropriate interval from the underlying sampling design first.

### Would stacked device bars be valid?

They work when each learner belongs to one signup device. For actual multi-device use, overlaps can make the stack exceed the audience.

### What would you test after a refresh?

Check chronological labels, the mapped bar heights, missing-week status and axis limits. A fixed maximum of five is suitable only for this snapshot. Change it before a higher count arrives.

## Revision

Aggregate at person-week grain. Map the summary explicitly. Keep a zero baseline, verify the drawn values and inspect the saved figure.
