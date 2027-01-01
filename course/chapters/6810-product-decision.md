{"id": "product-decision", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Defend a build revise or stop decision", "level": "Advanced", "tags": ["Defend a decision when the primary metric wins", "Delivery and product decisions"], "prerequisites": "The product proposal, experiment thresholds and review record", "related": ["product-review", "product-experiment", "product-regression", "product-proposal"], "sources": {"DACI: A Decision-Making Framework | Atlassian Team Playbook": "https://www.atlassian.com/team-playbook/plays/daci", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/", "Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/", "Google SRE - Canary Release: Deployment Safety and Efficiency": "https://sre.google/workbook/canarying-releases/", "How the discovery phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works"}, "date": "2027-01-01", "project": true}

## Defend a decision when the primary metric wins

The final question in a product interview often arrives after the calculations. If more people reached the intended section, why would you leave the suggestion disabled? A persuasive answer must state what you would authorize today, identify who bears the downside and explain which evidence could change the decision.

A decision memo records a choice, its scope and consequences at a particular point in time. Include the strongest argument against the recommendation. Separate measured quantities, hypothetical projections and judgment. All evidence in this capstone is synthetic. Cadence has collected no study events for these lessons.

## Decision memo for the study product lead

**Decision requested.** Defer expansion of the optional section cue. Keep the ordinary reader and outline available. Approve up to five additional person-days for diagnosis. Authorize no production instrumentation, changes to saved journals or live rollout.

**Evidence.** In a fabricated four-week comparison of first eligible returns, 1,360 of 2,000 assigned the cue met the focused-time target versus 1,200 of 2,000 controls. The lower 95 percent endpoint of the improvement was about 5.04 percentage points, above the required three. Wrong first destinations increased from 12 to 24. The upper endpoint of added risk was about 1.19 points, above the 0.5-point ceiling. Assume complete observations and no verified disclosure or journal damage for this decision.

**Options.** Building out the cue now might help continuers but violates the agreed safety rule. A revision buys information about a potentially correctable failure. Stopping would preserve the engineering budget and is preferable if destination identity cannot be established privately or if the proposed study cannot resolve the uncertainty. A manual outline improvement remains a candidate for separate evaluation.

**Objection.** The unchanged subgroup looks reassuring. That split was examined after seeing the result. Restricting the population changes reach and can reverse the original prioritization. Require a new proposal before pursuing it.

**Owners and exit.** Allocate three person-days to engineering for the two revision transitions, one to research for classification consistency and one to the product lead for a feasibility review. Review on working day five. Require a reproducible explanation, safe fallback, accessibility evidence and a credible sample budget before proposing another controlled test. If no feasible path remains, close the cue proposal and reassess the outline.

The diagram shows the order of decisions. A clean future evaluation opens a review, while evidence of damage overrides the investment discussion.

```dot
"Evidence" -> "Stop" [label="critical harm"]
"Evidence" -> "Check both limits" [label="valid study"]
"Check both limits" -> "Limited review" [label="both pass"]
"Check both limits" -> "Feasible fix" [label="risk fails"]
"Feasible fix" -> "Revise" [label="bounded work"]
"Feasible fix" -> "Stop" [label="no safe path"]
```

## Worked example

At the observed rates, applying the cue to 4,000 comparable returns instead of ordinary reading projects 320 additional timed successes and 24 additional wrong first destinations. Compute each separately. A learner who lands incorrectly and then recovers can appear in both. Subtracting 24 from 320 would assign arbitrary equal value to the outcomes and ignore the guardrail.

The earlier opportunity model estimated 300 possible recoveries among continuers. Its assumptions and target population differ from an extrapolation of the experiment across all eligible returns. Neither calculation measures durable learning.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-decision` and add `release.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
success projected change 320 range 201 439
wrong projected change 24 range 1 47
revise within budget
```

## Reading the result

The printed ranges scale individual rate intervals to a fixed population and round to whole learners. They express uncertainty in expected differences under the same conditions. They omit future population shifts and random variation in realized counts. The safer arm is a counterfactual test of the rule, never a replacement for observed evidence.

In an interview lead with the decision, then the failed condition, the cost of the next step and the stopping rule. If challenged on timing, distinguish the five-day diagnostic review from a new experiment and a launch date.

## Interview questions

### Why defer expansion when successful returns increased?

The agreed rule requires both a meaningful benefit and sufficiently low added risk. The success interval clears its threshold while the wrong-destination interval fails.

### Would a larger sample alone solve the problem?

At the same estimated 0.6-point increase even a very narrow interval misses the 0.5-point ceiling. Investigate the mechanism before paying for precision.

### What if a new candidate passes both bounds but loses a journal entry?

Stop, preserve evidence and initiate recovery. The nonnegotiable integrity requirement takes precedence over average improvements.

## Revision

Name the decision and affected learners. Report separate outcomes and uncertainty, challenge assumptions, cap the next investment and state exactly what would reverse the recommendation.
