{"id": "analysis-attribution", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Acquisition and attribution limits", "level": "Intermediate", "tags": ["Compare channel credit without claiming causal impact", "Product and business metrics"], "prerequisites": "Customer identifiers and order dates", "related": ["analysis-lifetime", "analysis-hypothesis"], "sources": {"Get started with attribution - Analytics Help": "https://support.google.com/analytics/answer/10596866?hl=en", "URL builders: Collect campaign data with custom URLs - Analytics Help": "https://support.google.com/analytics/answer/10917952?hl=en", "Customer Acquisition Cost: How To Reduce It (2026) - Shopify": "https://www.shopify.com/blog/customer-acquisition-cost"}, "date": "2027-01-01", "project": true}

## Compare channel credit without claiming causal impact

A learner clicks a newsletter, later returns through search and then buys a course. Both channel teams claim the sale. Adding their totals double counts the customer. Assigning credit with a rule can reconcile the ledger, but it cannot establish what would have happened if the newsletter had never been sent.

Attribution distributes credit for observed outcomes across recorded marketing contacts. Incrementality asks how many outcomes the marketing action actually caused compared with a credible alternative. A channel can receive substantial last-touch credit while mostly serving people who had already decided to buy.

## Choose the conversion and lookback window

Use the first observed order per customer in the business file. This collapses six purchases to four customers. The short extract cannot establish a first-ever purchase, so label the measure first observed buyers. Add the hypothetical touch records supplied below. Include contacts from seven calendar days before the first observed sale up to but excluding the sale date. Same-day order is unknown with date-only data.

For first-touch credit choose the earliest eligible contact. For last-touch credit choose the latest. Use a stable secondary key when two contacts share a date and disclose the tie policy. Preserve buyers without an eligible contact in an unattributed category. The diagram shows why a change in rule reallocates one buyer without changing the observed total.

```dot
"Newsletter" -> "Search" [label="later contact"]
"Search" -> "C1 purchases" [label="May 4"]
"C1 purchases" -> "Newsletter credit" [label="first"]
"C1 purchases" -> "Search credit" [label="last"]
```

## Worked example

C1 has newsletter contact on May 1 and search on May 3. The first observed purchase on May 4 is credited to newsletter under the first rule and search under the last. C1 purchases again on May 11, but that repeat purchase adds no first observed buyer. C2 has a single search contact before purchasing. C3 arrives through newsletter. C4's contact is too old.

First-touch counts are two newsletter, one search and one unattributed. Last-touch counts reverse the two measured channels. If search spend was a hypothetical 40 dollars, cost per credited first observed buyer changes from 40 to 20 dollars without any change in spending or sales.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-attribution` and add `study.py`, `business.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
first [('newsletter', 2), ('search', 1), ('unattributed', 1)]
last [('newsletter', 1), ('search', 2), ('unattributed', 1)]
```

## Reading the result

The touch list starts before the order extract to provide additional history. If the observation system began on May 4, earlier contacts would be missing. A production report should flag incomplete lookback coverage and reconcile campaign parameters, time zones and identity matching. The synthetic list order serves only as a deterministic tie-breaker.

A ratio based on credited buyers is an accounting measure. Estimating acquisition cost for genuinely new customers needs more history. Estimating incremental cost per additional buyer needs a defensible control group.

## Interview questions

### Why retain unattributed buyers?

They keep the conversion ledger complete and expose missing coverage. Redistributing them proportionally assumes the observed channel mix also represents missing contacts.

### How would fractional attribution change the check?

Assign weights summing to one per buyer and verify that all credits still sum to four. Channel totals can become fractional even though buyers remain whole people.

### What would justify shifting budget toward search?

Compare incremental contribution against incremental spend under a suitable holdout or randomized design. A lower last-touch cost can reflect channel order or existing intent.

## Revision

Define the conversion key and lookback period. Reconcile all credits. Separate observed attribution from causal lift and disclose incomplete history.
