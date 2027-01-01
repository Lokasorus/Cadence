{"id": "product-thinking", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Product thinking for software engineers", "level": "Beginner", "tags": ["Choose an outcome before building a resume shortcut", "Product discovery and prioritization"], "prerequisites": "Simple ratios and the difference between events and users", "related": ["analysis-brief", "analysis-engagement"], "sources": {"Learning about users and their needs - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Product Handbook | The GitLab Handbook": "https://handbook.gitlab.com/handbook/product/"}, "date": "2027-01-01", "project": true}

## Choose an outcome before building a resume shortcut

Imagine returning to a long Cadence lesson on database joins after a week away. You remember reaching the duplicate-order example. The chapter opens quickly, yet you spend the next minute scrolling through earlier material. An engineer proposes saving the last pixel offset. A product review begins one step earlier. What was the learner trying to accomplish, and how would we know the change helped?

Product thinking connects an engineering choice to a user outcome, a cost and a decision. An output is something delivered, such as a shortcut. An outcome is a change in what someone can accomplish, such as reaching the intended explanation with enough time left to study it. A guardrail is a condition that should remain acceptable while pursuing the improvement.

## Define the case

The case is hypothetical. A long chapter has at least eight sections. An eligible return is an enrolled learner's first reopening of a partially read long chapter on the same device after 24 hours to 30 days away, inclusive. Success means at least 60 focused seconds in the intended section within 120 seconds of reopening. A moderated task establishes the intended section independently of any suggestion.

The first candidate is an optional suggestion showing the saved section title. The learner can continue, open the outline or dismiss it. The current reader remains the fallback. A stale suggestion can direct someone to the wrong place. Saving a location must never overwrite a note, imply completion or require a network connection. These are design constraints for a teaching exercise. No application state is changed.

The diagram follows a return through the user's decision. Pressing Continue is only one route to the intended outcome. A person who ignores the suggestion and finds the right material independently can still succeed.

```dot
"Reopen chapter" -> "Suggestion" [label="valid location"]
"Suggestion" -> "Intended section" [label="continue"]
"Reopen chapter" -> "Outline" [label="manual"]
"Outline" -> "Intended section" [label="choose"]
"Intended section" -> "Resume success" [label="60 seconds"]
```

## Worked example

The fixture contains eight fictional observations. P1 finds the intended section after 45 seconds and focuses for another 65. Both activities fit within two minutes and the outcome counts. P2 finds it after 80 seconds. Only forty seconds remain, so even a perfect next action cannot meet the agreed outcome in that window.

P6 needs 54 seconds to find the section and records exactly 60 focused seconds. The inclusive threshold counts that case. Across all eight observations five succeed. A navigation-only measure would count everyone who arrived at the section and conceal the remaining friction.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-thinking` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
arrived 8
resumed ['P1', 'P4', 'P6', 'P7', 'P8'] 62.5%
invalid time budget
```

## Reading the result

The time-budget check rejects an impossible observation. Defining a measurable outcome often exposes missing instrumentation or ambiguous terminology before implementation begins. In a real study visible time alone would be weak evidence of attention. Use a clear observation protocol and avoid claiming comprehension from elapsed time.

## Decision for the engineer

Investigate how people recognize a stopping point after layout or content changes. Prototype a visible choice and a manual fallback before committing to persistent position logic. The small fictional sample establishes how the metric works and offers no estimate of real demand.

## Interview questions

### Why avoid using shortcut clicks as the primary metric?

Clicks can rise while people land in the wrong section. Count the intended study outcome across all eligible returns and use clicks only to investigate the mechanism.

### What could make pixel restoration unreliable?

Font size, viewport width and content edits change layout. Prefer a stable section reference with validation and a reversible fallback when the reference becomes stale.

### What would make you defer even a cheap shortcut?

Evidence that most returns are deliberate review, unresolved privacy concerns or a risk of damaging saved notes could outweigh a small speed gain. Test these conditions before expanding scope.

## Revision

Start with the learner's task. Define success and harm separately. Test realistic boundary cases and use evidence to choose the next engineering step.
