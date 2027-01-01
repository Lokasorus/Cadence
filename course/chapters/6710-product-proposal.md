{"id": "product-proposal", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Write a one-page study feature proposal", "level": "Intermediate", "tags": ["Write a proposal that asks for one decision", "Product discovery and prioritization"], "prerequisites": "Discovery evidence, RICE scores and prototype boundaries", "related": ["product-scope", "product-sizing", "product-rice"], "sources": {"What is a Product Requirements Document (PRD)?": "https://www.atlassian.com/agile/product-management/requirements", "Product Handbook | The GitLab Handbook": "https://handbook.gitlab.com/handbook/product/", "How the alpha phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service"}, "date": "2027-01-01", "project": true}

## Write a proposal that asks for one decision

A proposal can describe an appealing solution and still leave reviewers unsure whether they are approving a study, a build or a launch. Write the request at the top, identify what evidence would justify the next investment and keep supporting calculations available for challenge. The one-page example below concerns a fictional Cadence return flow.

## Proposal for a section-cue prototype

**Decision requested.** Approve a five-working-day prototype and moderated task comparison owned by a product engineer and a researcher. Limit the effort to five combined person-days. Return to review before any implementation in Cadence. The full two-person-month estimate belongs to a later candidate build.

**Problem and audience.** A learner resuming a long lesson after an interruption can spend much of the available time finding the intended section. In eight fabricated observations, three of six continuation tasks missed the timed study target. Both deliberate review examples succeeded. The sample illustrates the problem and cannot estimate prevalence.

**Approach.** Compare ordinary navigation with an optional local section title and three choices, Continue, Outline and Dismiss. Include a resized page, changed revision and a deliberate review task. Allow ordinary reading on any missing or ambiguous save. Preserve notes and completion. Exclude forced jumps, network storage, reminders and live tracking.

**Opportunity and limits.** A hypothetical 4,000 eligible returners per four weeks includes 3,000 continuers. Under central assumptions the proposal might recover 300 successful returns before displacement. At 20 percent recovery the estimate falls to 120. Reach below 2,560 continuers favors the outline under the current prioritization assumptions.

**Evaluation.** Define eligibility as the first same-device return to a partially read chapter of eight or more sections after 24 hours through 30 days. Ask the participant to identify the intended destination beforehand. Measure at least 60 seconds of focused study there within 120 seconds of reopening. Observe wrong jumps, review friction and any journal changes. Stop on data loss or unexpected disclosure.

**Decision after the prototype.** Continue only to a larger evaluation if navigation is usable without coaching, fallback checks pass and the discovery evidence supports the mechanism. Otherwise revise the cue or test the outline. A small usability study cannot authorize broad launch.

The diagram shows how the request limits the commitment. Every later step has its own review.

```dot
"Five person-days" -> "Prototype" [label="approved scope"]
"Prototype" -> "Larger study proposal" [label="promising"]
"Prototype" -> "Revise" [label="friction"]
"Prototype" -> "Stop" [label="data harm"]
```

## Worked example

Allocate one person-day to study design, two to the clickable prototype, one to sessions and one to synthesis. The total is five. Adding two days of cloud work exceeds the cap and introduces an excluded dependency. An apparently successful demonstration that alters a journal record also fails the proposal even if it took only four days.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-proposal` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
misses 3 of 6
5 review larger study
rescope revise stop
```

## Reading the result

The checker separates feasibility and harm from the question of usefulness. Passing it only means the work fits the proposed review path. Bring the prototype observations, including failures and counterexamples, to the decision meeting. Do not treat the simulated input flags as user research.

## Interview questions

### Why include a different estimate for the prototype and the build?

They buy different evidence and capabilities. Funding a short study should not silently commit the organization to delivery.

### What would you cut if the study exceeds five days?

Reduce visual polish or the number of speculative variants first. Preserve consent, the baseline and critical failure cases. Return for a revised decision if essential evidence no longer fits.

### How should reviewers respond if every task succeeds in both conditions?

There may be no meaningful problem under those tasks. Inspect recruitment and task difficulty, then defer the feature if ordinary navigation already works adequately.

## Revision

Ask for a specific commitment. Summarize evidence and uncertainty. State the boundary, owner, effort and stop conditions. Keep future approval separate.
