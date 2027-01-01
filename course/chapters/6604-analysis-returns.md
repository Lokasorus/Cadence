{"id": "analysis-returns", "p": "analysis", "g": "Data analysis", "module": "Analytics portfolio", "title": "Investigate a sales and returns dataset", "level": "Intermediate", "tags": ["Explain why sales and cash-timing reports disagree", "Analytics portfolio"], "prerequisites": "Order grain, credits and calendar arithmetic", "related": ["analysis-economics", "analysis-source-checks"], "sources": {"Stripe · Refund and cancel payments": "https://docs.stripe.com/refunds", "SEC.gov | Beginners' Guide to Financial Statement": "https://www.sec.gov/investor/pubs/begfinstmtguide.htm", "What Are Net Sales? Formula and Examples (2026) - Shopify": "https://www.shopify.com/blog/net-sales"}, "date": "2027-01-01", "project": true}

## Explain why sales and cash-timing reports disagree

A store manager sees 5,000 cents of net sales in the second week. The payments analyst reports 6,500 cents for that same week. Both use the same six orders and three refunds. The difference comes from where a later credit is assigned. Before correcting either figure, determine which decision each report supports.

The order view attributes every known refund to the week of the original sale. This helps compare the performance of orders as of an extract cutoff. A transaction-date view records each refund when it occurs. It helps explain timing of payment activity. The simplified exercise treats recorded transaction dates as the timing proxy. It has no settlement delays, fees, chargebacks or tax information.

## Produce two linked schedules

Start with gross cents by sale week. Validate each successful refund against the unique original order. Check credit identity, sign, cumulative amount and the sequence of dates. Maintain one refund total indexed by sale week and a separate total indexed by credit week. Subtract only the appropriate ledger from each weekly gross.

The diagram follows R3. This one credit moves between the schedules while its amount and relationship to O4 remain fixed. Both schedules must reconcile across the complete observation period because every order and its recorded refund lies inside that interval.

```dot
"O4 May 12" -> "R3 May 19" [label="1500 cents"]
"R3 May 19" -> "Week 2" [label="order basis"]
"R3 May 19" -> "Week 3" [label="credit date"]
```

## Worked example

Week one contains 5,000 gross cents and 800 cents of credits against O2. Both schedules show 4,200. Week two contains O3 and O4, totaling 6,500 gross. The 1,500-cent R3 occurs in week three. The order schedule revises week two to 5,000. The transaction schedule leaves it at 6,500.

Week three has gross sales of 3,500. The order schedule shows 3,500 because neither order has a recorded credit. The transaction schedule shows 2,000 after R3. Add all weeks and each view produces 12,700 cents.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-returns` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[(1, 5000, 4200, 4200), (2, 6500, 5000, 6500), (3, 3500, 3500, 2000)]
review credit
```

## Reading the result

A report run before May 19 could not know about R3. Include the as-of date whenever revising older order weeks. If refunds cross the extract boundary, a single-period total may differ legitimately. Reconcile opening and closing adjustments or extend the window.

## Portfolio conclusion

The apparent gap is fully explained by R3. Use the order view for return-adjusted sales trends and the transaction schedule for recorded flow timing. Ask finance for settlement records before presenting the latter as bank cash movement.

## Interview questions

### Why keep cents as integers?

Addition and subtraction remain exact at the recorded currency precision. When splitting an amount across categories, define how to allocate rounding remainders.

### Can a weekly transaction amount be negative?

Credits on older orders can exceed current sales. Check the original order and date links before treating a negative week as an error.

### What should happen when two systems disagree about refund status?

Preserve both records, identify the authoritative state transition and reconcile successful credits separately from pending or failed requests before publishing either schedule.

## Revision

State the date basis and cutoff. Aggregate multiple credits safely. Explain a weekly discrepancy with one traced record and reconcile the full period.
