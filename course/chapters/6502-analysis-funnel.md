{"id": "analysis-funnel", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Conversion funnels and drop-offs", "level": "Intermediate", "tags": ["Trace a signup to a second study day in the correct order", "Product and business metrics"], "prerequisites": "Date comparisons and unique learner counts", "related": ["analysis-engagement", "analysis-denominators"], "sources": {"[GA4] Funnel exploration - Analytics Help": "https://support.google.com/analytics/answer/9327974?hl=en", "Amplitude · How Amplitude computes conversions": "https://amplitude.com/docs/analytics/charts/funnel-analysis/funnel-analysis-how-amplitude-computes-conversions", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Trace a signup to a second study day in the correct order

A product owner wants to know where onboarding stalls. Counting six registrations, eighteen openings and twelve qualifying study events suggests more completions than starters. The counts use different units. A funnel follows the same eligible people through ordered steps and records where each person stops progressing within a defined window.

Use a closed funnel. Each account starts at registration, opens a session, records a qualifying study event and then qualifies on a later UTC date. A second qualifying event on the same day does not satisfy the return requirement. Count an account at most once per step. The observation window includes the registration date and the next six calendar dates. This is a date-based window because exact signup instants are unavailable.

## Establish the clock and identity

Use the session register for opening evidence, including a session with an unknown timer. For qualification require an accepted study observation of at least 300 seconds. The observation belongs to its opening, so an opening and its study evidence can share a timestamp. Keep later dates for the return check. Require the entire seven-day window to lie inside the extract before counting an account in the denominator.

The diagram shows both conversion and drop-off. A step rate divides by the previous step. Overall conversion divides by the original eligible cohort. Report both so a small final group cannot make the result look healthier than it is.

```dot
"6 registrations" -> "6 opened" [label="100 percent"]
"6 opened" -> "5 qualified" [label="one drop"]
"5 qualified" -> "2 returned" [label="three drops"]
```

## Worked example

L1 registered on May 4 and recorded two qualifying events that day. May 11 is exactly seven dates later and outside the signup window. L1 reaches qualification but misses the return step. L3 joined May 5. The 120-second observation on May 6 is short and the first qualifying event on May 12 lies outside the window. L3 reaches only opening.

L5 qualifies on May 12 and May 15. L6 qualifies on May 18 and May 22. Both reach the final step. The last-step conversion is two divided by five, or 40 percent. Overall it is two divided by six, or 33.33 percent.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-funnel` and add `study.py`, `clean.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
{'L1': 3, 'L2': 3, 'L3': 2, 'L4': 3, 'L5': 4, 'L6': 4}
[6, 6, 5, 2]
```

## Reading the result

The final assertion shortens the extract by one date. L6 no longer has a complete window. A valid report should mark that account pending, even though it happened to return before the cutoff. Including only early successes among incomplete accounts would bias the final rate upward.

The largest observed loss is between first qualification and return. Before redesigning the experience, check whether missing timers and the date boundary account for some of that loss. A funnel identifies a location for investigation. It cannot diagnose motivation by itself.

## Interview questions

### Why require a later date?

The objective is returning to study. If the product values a second distinct session regardless of day, use session keys and recompute L1's progression.

### Can a funnel legitimately start midway?

An open funnel permits entry at later steps and answers a different discovery question. For signup conversion keep the original cohort fixed.

### How would you handle late deliveries?

Use event time for sequence, an ingestion cutoff for completeness and a restatement policy for affected cohorts. Reopen the original window without counting the same learner twice.

## Revision

Use one identity and explicit step order. State the window and boundary policy. Compare step conversion with overall conversion and retain incomplete cohorts separately.
