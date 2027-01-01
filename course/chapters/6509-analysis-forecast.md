{"id": "analysis-forecast", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Seasonality trends and simple forecasts", "level": "Intermediate", "tags": ["Compare a seasonal forecast with a simple baseline", "Product and business metrics"], "prerequisites": "Ordered observations and absolute errors", "related": ["analysis-spine", "analysis-rolling"], "sources": {"Forecasting Principles and Practice · Time series patterns": "https://otexts.com/fpp3/tspatterns.html", "Forecasting Principles and Practice · Simple methods": "https://otexts.com/fpp3/simple-methods.html", "Forecasting Principles and Practice · Time series cross-validation": "https://otexts.com/fpp3/tscv.html", "Forecasting Principles and Practice · Measuring forecast accuracy": "https://otexts.com/fpp3/accuracy.html"}, "date": "2027-01-01", "project": true}

## Compare a seasonal forecast with a simple baseline

The study extract contains three weekly counts, 3, 4 and 2. Someone wants to project a recurring monthly decline from these points. Three observations cannot establish a four-week pattern. A short sequence can reflect a one-time disruption, a change in the number of eligible people or random variation. Start by identifying what the calendar would make plausible.

A trend is a sustained movement in the series level. Seasonality is a pattern tied to a known recurring period. A cycle without a reliable fixed interval calls for a different model. A course with a four-week assignment schedule might support a four-week seasonal hypothesis. Calendar months vary in length, so a four-week pattern should not automatically be called monthly.

## Build a comparison that respects time

Use a separate hypothetical series of weekly support requests over three four-week course cycles. A naive forecast carries forward the last observed value. A seasonal naive forecast uses the observation four positions earlier. Evaluate both on the last four weeks using rolling origins. At each origin train only on earlier observations, forecast one week, then reveal the actual value for the next iteration.

Mean absolute error averages the magnitudes of forecast mistakes in the original unit. An error of three means three requests in either direction. It does not penalize an underestimate more heavily than an overestimate.

```math
MAE=\frac1h\sum_{i=1}^h |y_i-\hat y_i|
```

The diagram shows the first forecast origin. Week nine cannot be included when choosing its own forecast. A random split would risk leaking later observations into earlier predictions.

```dot
"Weeks 1 to 8" -> "Week 8 gives 9" [label="last"]
"Weeks 1 to 8" -> "Week 5 gives 11" [label="lag four"]
"Week 8 gives 9" -> "Actual 12" [label="error 3"]
"Week 5 gives 11" -> "Actual 12" [label="error 1"]
```

## Worked example

The twelve weekly totals are 10, 14, 12, 8, then 11, 15, 13, 9, then 12, 16, 14, 10. For week nine the last observation predicts nine and the seasonal method predicts eleven. Actual demand is twelve. At week ten the last observation is now twelve. The seasonal value is fifteen and demand is sixteen.

The four absolute errors of the last-value model are 3, 4, 2 and 4. Their average is 3.25. The seasonal errors are one each, giving an average of one. Every seasonal error is an underestimate because the constructed cycle increases over time.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-forecast` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
1 [3, 4, -2, -4] 3.25 10
4 [1, 1, 1, 1] 1 12
[3, 4, 2] insufficient seasonal history
```

## Reading the result

For week thirteen the seasonal baseline predicts twelve. The positive signed errors suggest trying a trend adjustment, but the four evaluation weeks have already influenced that choice. Reserve additional periods for a fresh assessment before endorsing a more complex model.

The study fixture fails even the history-length requirement for a four-week lag. Report what was observed, collect longer consistent history and establish a business reason for the proposed period before building a forecast.

## Interview questions

### Why avoid random train and test rows?

Forecasting requires information available at the prediction time. A random split can include future patterns in the training period. Use rolling origins that mimic deployment.

### When is mean absolute percentage error troublesome?

Actual zeros make the ordinary percentage undefined and tiny counts receive disproportionate weight. Prefer errors in operational units when those are directly meaningful.

### Should we adopt the lower-error baseline immediately?

Check repeated seasons, changes in scheduling, decision horizon and the cost of underprediction. Four favorable weeks on a fabricated series cannot establish reliable future performance.

## Revision

Justify the seasonal period. Compare simple baselines with past-only data. Inspect signed errors and protect an untouched future evaluation period.
