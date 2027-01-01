{"id": "analysis-lifetime", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Customer lifetime value assumptions", "level": "Advanced", "tags": ["Price uncertainty into a customer lifetime value estimate", "Product and business metrics"], "prerequisites": "Unit economics, powers and conditional probability", "related": ["analysis-economics", "analysis-cohort"], "sources": {"Customer Lifetime Value: How to Calculate and Use CLV (2026) - Shopify": "https://www.shopify.com/blog/customer-lifetime-value", "NPV function | Microsoft Support": "https://support.microsoft.com/en-us/office/npv-function-8672cb67-2576-4d07-b67b-ac28acf2a568", "3.1 Explain Contribution Margin and Calculate Contribution Margin per Unit, Co": "https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin"}, "date": "2027-01-01", "project": true}

## Price uncertainty into a customer lifetime value estimate

The store team sees two repeat customers in a three-week extract and asks how much it can spend to acquire another customer. Extrapolating the observed repeat fraction forever would imply that one short period captures a stable lifetime purchasing pattern. Customers also entered at different times, giving later arrivals less opportunity to return.

Customer lifetime value can be defined using revenue or contribution. For this decision define it as the discounted expected contribution from an acquired customer over six future monthly periods, before acquisition spending. This definition allows an explicit comparison with acquisition cost. It omits fixed costs and any value beyond the forecast horizon.

## Separate observed totals from assumptions

The six orders belong to four customers. Their total observed contribution after credits and included costs is 66 dollars. Divide by four for 16.50 dollars per observed purchasing customer across the extract. For a teaching scenario only, suppose an active customer contributes that amount in a month. The extract does not establish that monthly rate. Mark it as an assumption and test alternatives.

Assume the customer is active in month one, remains active with conditional probability r each month and never returns after leaving. With monthly discount rate d and contribution c paid at each month end, the probability of being active in month t is r raised to t minus one.

```math
V_H=\sum_{t=1}^H\frac{c\,r^{t-1}}{(1+d)^t}
```

The diagram separates survival from discounting. Retention controls whether a contribution occurs. Discounting weights the timing of the expected contribution.

```dot
"Active now" -> "Month 1" [label="probability 1"]
"Month 1" -> "Month 2" [label="0.8"]
"Month 2" -> "Month 3" [label="0.64 overall"]
"Month 3" -> "Present value" [label="discount each payment"]
```

## Worked example

At 80 percent monthly retention and a 1 percent monthly discount rate, month one contributes 16.50 divided by 1.01, about 16.34 dollars in present value. Month two contributes 13.20 divided by 1.01 squared, about 12.94. Continue through month six for a total near 59.17 dollars.

Against a hypothetical acquisition cost of 50 dollars the central scenario leaves 9.17 dollars before overhead. At 60 percent retention the value drops to about 38.48 dollars. The apparent headroom changes sign. A single point estimate hides that risk.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-lifetime` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
retention 60% value 38.48 after acquisition -11.52
retention 80% value 59.17 after acquisition 9.17
retention 90% value 74.90 after acquisition 24.90
invalid assumptions
```

## Reading the result

The zero-retention case still includes the first payment. A model that begins with the probability r would instead assume customers must survive before making any payment. The all-retained, zero-discount case reduces to six times the monthly amount. These boundaries make the timing assumption testable.

Before recommending acquisition spend, request mature signup cohorts, monthly contribution by age, reactivation evidence and channel-specific costs. A six-month projection based on assumed rates is a sensitivity exercise, with no statistical guarantee about individual customers.

## Interview questions

### Why avoid a permanent lifetime formula here?

A finite horizon makes the supported period explicit and limits sensitivity to the distant tail. Extend it only with credible long-run evidence.

### What changes if payments occur at the start of each month?

Discount the first payment by zero periods and shift subsequent exponents accordingly. Keep the survival clock consistent with when charges occur.

### How should a team react when the acquisition decision changes across scenarios?

Identify the uncertain inputs driving the reversal. Collect renewal and contribution data before increasing spend, or limit exposure under a documented learning plan.

## Revision

Define the value basis and horizon. Separate observations from assumptions. Model payment timing, survival and discounting independently. Test a downside case.
