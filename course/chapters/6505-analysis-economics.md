{"id": "analysis-economics", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Revenue margin and unit economics", "level": "Intermediate", "tags": ["Recover the contribution of an order after partial refunds", "Product and business metrics"], "prerequisites": "Integer currency amounts, joins and percentages", "related": ["analysis-joins", "analysis-reconcile"], "sources": {"3.1 Explain Contribution Margin and Calculate Contribution Margin per Unit, Co": "https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin", "SEC.gov | Beginners' Guide to Financial Statement": "https://www.sec.gov/investor/pubs/begfinstmtguide.htm", "Stripe · Refund and cancel payments": "https://docs.stripe.com/refunds", "What Are Net Sales? Formula and Examples (2026) - Shopify": "https://www.shopify.com/blog/net-sales"}, "date": "2027-01-01", "project": true}

## Recover the contribution of an order after partial refunds

A small training store wants to know how much each paid order contributes toward overhead. The order system reports 150 dollars in sales. The returns table contains three credits. Joining those tables and subtracting each credit on its own row produces an attractive but inflated result. Two credits refer to the same purchase.

Use the separate synthetic business extract. Each sale has a gross amount before refunds and an already incurred variable fulfillment cost. Each successful refund is one credit against an order. The exercise assumes no tax, discounts, payment fees or reversal of fulfillment costs. Monetary values are integer US cents. These conventions define a simplified contribution calculation for the case.

## Restore order grain before summing

Gross sales add the original order amounts. Subtract successful refunds once to obtain net sales in this example. Subtract the specified variable costs to estimate contribution. Contribution per order divides that amount by the number of original orders. Contribution margin ratio divides it by net sales. Operating profit would require additional fixed and operating costs.

```math
\text{contribution ratio}=\frac{\text{net sales}-\text{variable costs}}{\text{net sales}}
```

The diagram follows O2 through two refunds. Sum credits by order, then join that single amount to the purchase. Preserve an explicit zero for orders without credits and verify that refunds cannot exceed the original amount under this contract.

```dot
"R1 · 500" -> "Credits 800" [label="O2"]
"R2 · 300" -> "Credits 800" [label="O2"]
"Gross 3000" -> "Net 2200" [label="one order"]
"Credits 800" -> "Net 2200" [label="subtract"]
"Net 2200" -> "Contribution 1000" [label="cost 1200"]
```

## Worked example

O2 earns 3,000 cents before refunds. R1 returns 500 and R2 returns 300. Net sales are 2,200 cents. Its original cost is 1,200, leaving 1,000 cents of contribution. Subtracting each credit from a repeated gross would yield 2,500 plus 2,700, or 5,200 cents of apparent net sales for this order alone.

Across all six orders the credits total 2,300 cents including 1,500 for O4. Net sales are 12,700 and variable costs are 6,100. Contribution is 6,600 cents, or 11 dollars per order. The contribution ratio is about 51.97 percent.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-economics` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
12700 6600 51.97% 1100
over-refund
```

## Reading the result

The extra refund would bring cumulative credits for O2 to 3,100 cents. The check rejects it even though the last individual credit is below the original gross. Validate cumulative adjustments at the order level.

The output uses exact integer division for this evenly divisible example. With fractional cents per order report a rounded decimal after aggregation. A zero net amount leaves the margin ratio undefined. Keep that separate from a measured zero contribution.

## Interview questions

### Why keep an order that was fully refunded?

Its variable fulfillment cost may still exist. Dropping the row can hide negative contribution. Apply the actual cost-recovery policy when available.

### Why can averaging order-level margins mislead?

Orders have different sales amounts. Divide total contribution by total net sales for the portfolio ratio, and report negative or zero-net cases explicitly.

### Where should a later refund appear?

An order profitability view revises the original sale as of a stated cutoff. A cash-timing view records the credit on its refund date. Reconcile both over a common complete window.

## Revision

Preserve order grain. Sum credits once. Keep currency units explicit and distinguish contribution, margin ratio and operating profit.
