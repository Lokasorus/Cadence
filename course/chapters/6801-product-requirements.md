{"id": "product-requirements", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Write a product requirements document", "level": "Intermediate", "tags": ["Write requirements that survive an ambiguous saved location", "Delivery and product decisions"], "prerequisites": "A bounded proposal and a measurable job", "related": ["product-proposal", "product-scope"], "sources": {"What is a Product Requirements Document (PRD)?": "https://www.atlassian.com/agile/product-management/requirements", "Product Handbook | The GitLab Handbook": "https://handbook.gitlab.com/handbook/product/", "Privacy Principles": "https://www.w3.org/TR/privacy-principles/", "Using moderated usability testing - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing"}, "date": "2027-01-01", "project": true}

## Write requirements that survive an ambiguous saved location

A proposal asks for time to investigate a resume cue. A product requirements document, or PRD, answers the next question. If the team evaluates this candidate, what behavior is required, under which conditions and how will the result be judged? An incomplete document often describes the ideal tap but leaves a stale position, shared profile or dismissal undefined.

The following compact PRD describes a hypothetical evaluation. It authorizes no changes to Cadence and collects no real data. The fixture below checks the policy before an engineer builds any interface.

## One-page PRD for an optional section suggestion

**Owner and decision.** The study product lead owns the decision after a controlled prototype evaluation. The reader engineer owns destination correctness. The research lead owns consent, task definitions and evidence quality.

**Problem.** Returning learners can lose time locating a stopping point. Three of six fictional continuation tasks missed the timed target. Two cases followed content changes. Deliberate reviewers may want a different destination. Prevalence and cause remain open questions.

**Audience.** Include the first same-device return per enrolled learner to a partially read chapter with at least eight sections after 24 through 720 hours. Establish the intended destination before assignment. Count eligible returns even when a saved key is unusable. Separate study eligibility from whether the cue renders.

**Required behavior.** Inside the active profile's opened chapter, offer the title of a unique saved section only when chapter and revision match. Continue must recheck the destination. Outline opens normal navigation. Dismiss leaves the reader unchanged. An expired location, changed profile or invalid key must never redirect the learner. Preserve the journal, completion and offline access. Support keyboard operation and meaningful spoken labels.

**Boundaries.** Keep the location on the device. Exclude forced jumps, cloud synchronization, reminders, generated content and automatic completion. No private notes, titles or section text in study exports.

**Evaluation.** Compare the ordinary reader with the optional cue. Success requires at least 60 focused seconds at the intended section within 120 seconds of reopening. Require a lower 95 percent interval endpoint above three percentage points of improvement and an upper endpoint below 0.5 points of added wrong destinations. Stop on any journal corruption or unauthorized disclosure. Review evidence before expansion.

The diagram emphasizes a second validation at action time. A valid suggestion can become invalid while visible.

```dot
"Eligible return" -> "Offer" [label="valid key"]
"Eligible return" -> "Ordinary reader" [label="invalid key"]
"Offer" -> "Recheck" [label="continue"]
"Recheck" -> "Ordinary reader" [label="changed"]
"Recheck" -> "Section" [label="still valid"]
```

## Worked example

At hour 48 the learner opens Orders revision two. The saved key duplicates is unique, so its title can appear. A revision arrives before the person chooses Continue. The selected target came from revision two, while the current chapter is version three. Expected behavior is ordinary reading without a forced jump. The study still counts the person in the originally assigned arm.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-requirements` and add `suggestion.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
2 ('section', 'duplicates')
3 ('ordinary', None)
```

## Reading the result

The policy function tests decision logic only. A real prototype needs checks for screen-reader announcements, focus restoration, profile isolation and existing notes after restart. Keep those acceptance items open until there is evidence from the actual environment.

If the title cannot be displayed privately, suppress it and keep the outline available. Record how often the fallback occurs during a consented study. A high fallback rate can make a correct implementation ineffective.

## Interview questions

### What belongs in the PRD versus a technical design?

The PRD states user behavior, constraints and success conditions. A technical design can compare storage and rendering strategies within those boundaries.

### Why count a learner who never sees the cue?

Fallback frequency affects the real value of assigning the feature. Removing those people after assignment would bias the comparison toward successful renders.

### What if engineering cannot guarantee stable identifiers?

Restrict the prototype to verified matching revisions or defer the cue. A positional guess would violate the destination requirement. Test the outline alternative while the dependency is unresolved.

## Revision

Name owners and audience. Separate eligibility from display rules. Specify failure behavior, privacy, non-goals and measurable release conditions.
