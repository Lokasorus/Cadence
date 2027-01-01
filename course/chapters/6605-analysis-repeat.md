{"id": "analysis-repeat", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Build a customer retention case study", "level": "Intermediate", "tags": ["Measure repeat purchasing with equal follow-up", "Analytics portfolio"], "prerequisites": "Customer identity and incomplete cohort windows", "related": ["analysis-cohort", "analysis-returns"], "sources": {"Amplitude · Interpret your retention analysis": "https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret", "[GA4] Cohort exploration - Analytics Help": "https://support.google.com/analytics/answer/9670133?hl=en", "Customer Lifetime Value: How to Calculate and Use CLV (2026) - Shopify": "https://www.shopify.com/blog/customer-lifetime-value"}, "date": "2027-01-01", "project": true}

## Measure repeat purchasing with equal follow-up

Two of the four customers in the synthetic store bought twice. A portfolio draft calls this a 50 percent fourteen-day retention rate. The repeat purchases happened after seven and fifteen days. One customer arrived so late that a fourteen-day follow-up is unavailable. Counting repeat buyers anywhere in the file ignores both timing and eligibility.

Define the entry date as the first observed paid order in this extract. For each customer ask whether a second order occurred on a later UTC date within fourteen days, including day fourteen. Count purchases before refunds for this behavioral question. A partial refund can change value without erasing evidence of an order. A net-revenue retention analysis would require a different measure.

## Freeze who can be assessed

The data covers May 4 through May 24 inclusive. A customer's last eligible return date is the first observed date plus fourteen days. Count that customer in the completed-window denominator only if this last date precedes May 25. An unfinished window is right-censored. We do not yet know the complete outcome for that period.

The diagram traces four entry dates. The first two have full follow-up. The later pair cannot be classified under the complete-window rule. Show their count so a reviewer sees how much evidence remains pending.

```dot
"Four buyers" -> "C1 and C2" [label="complete"]
"Four buyers" -> "C3 and C4" [label="pending"]
"C1 and C2" -> "C1 returned" [label="day 7"]
"C1 and C2" -> "C2 outside" [label="day 15"]
```

## Worked example

C1 first buys May 4 and returns May 11. The seventh day qualifies. C2 buys May 5 and May 20. Its fourteenth day is May 19, so the return falls just outside the window. C3 starts May 12 and needs observations through May 26. C4 starts May 18 and needs observations through June 1.

The completed-window estimate is one of two, or 50 percent. The unrestricted repeat-buyer fraction is two of four, also 50 percent. That numerical coincidence hides different identities and a different denominator. A boundary test that moves C2's return one day earlier should change only the completed-window result.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-repeat` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
{'C1': True, 'C2': False, 'C3': None, 'C4': None}
retained 1 eligible 2
```

## Reading the result

The test collapses same-day purchases because the outcome requires another date. For an order-to-order measure with precise elapsed hours, request timestamps. The file cannot distinguish a same-day repeat from two separate shipments of one purchase unless the order definition is reliable.

## Case-study recommendation

State the result as one qualifying return among two assessable buyers. Keep two pending. Obtain earlier order history to verify first-ever purchase and extend observation before comparing marketing channels. The tiny eligible sample does not justify a retention target.

## Interview questions

### Why exclude pending customers who have already returned?

The completed-window policy keeps inclusion independent of outcomes. Including early successes while excluding pending failures biases the estimate. A time-to-event analysis can use partial evidence under explicit assumptions.

### Should refunds cancel a return?

Only if the chosen outcome requires retained revenue. Document cancellation and refund status rules separately from the behavior of placing another order.

### How can equal percentages be a warning sign?

Two definitions may produce the same rate by coincidence. Compare member IDs, window endpoints and changes under a one-day perturbation before declaring parity.

## Revision

Define entry and the last eligible date. Mark incomplete follow-up. Compare identities behind equal percentages and state the limits of the extract.
