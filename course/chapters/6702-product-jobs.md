{"id": "product-jobs", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "User segments and jobs to be done", "level": "Beginner", "tags": ["Separate continuing a lesson from reviewing an earlier idea", "Product discovery and prioritization"], "prerequisites": "Outcome definitions and basic grouping", "related": ["product-thinking", "analysis-mix"], "sources": {"Jobs to Be Done Theory - Christensen Institute": "https://www.christenseninstitute.org/theory/jobs-to-be-done/", "Learning about users and their needs - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs", "Using in-depth interviews - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-in-depth-interviews"}, "date": "2027-01-01", "project": true}

## Separate continuing a lesson from reviewing an earlier idea

Two learners reopen the same long chapter after a week. One wants the next paragraph after a worked example. The other wants the definition from the introduction for an interview. Reopening the chapter generates the same observable action. Restoring everyone to the last section would help only one intention and could interrupt the other.

A segment is a group defined by a shared characteristic relevant to a decision. A job to be done describes progress someone wants to make in a particular situation. A practical job statement includes the circumstance, the desired progress and the reason it matters. Start with what people are trying to achieve before choosing which field to group by.

## Write contrasting job statements

For continuation, “When I return after an interruption, I want to recognize where I left off so I can spend my short break practicing the next idea.” For review, “When an interview question reminds me of a topic, I want to jump directly to the definition so I can compare it with my answer.” These are invented design examples, with no claim that anyone actually said them.

Use the first eligible reopening after 24 hours to 30 days in a partially read chapter with at least eight sections. Record the intended destination in the exercise before offering any help. After reopening, measure whether the person spends at least 60 focused seconds there in the first 120 seconds. A brief lookup may be genuinely successful in less time. The same measure may therefore be less appropriate for review than for continued study.

The diagram splits by declared intent before examining navigation methods. A method chosen after seeing a feature could itself be affected by that feature.

```dot
"Reopen" -> "Continue 6" [label="next material"]
"Reopen" -> "Review 2" [label="earlier concept"]
"Continue 6" -> "3 meet target" [label="timed study"]
"Review 2" -> "2 meet target" [label="check task fit"]
```

## Worked example

P3 intends to continue but scans for 105 seconds after a revision. P7 intends to review and reaches the earlier section through the outline in twelve seconds. A remembered offset could be especially fragile for P3 and irrelevant to P7.

Among the six continuation examples, three meet the study target. Both review examples also meet it. Pooling them gives five of eight, or 62.5 percent. The combined number hides the continuation group's three failures. It also gives no basis for assuming that every reviewer wants an automatic jump.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-jobs` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
{'continue': (3, 6), 'review': (2, 2)}
continue via outline ['P4']
```

## Reading the result

P4 uses the outline to continue. Classifying every outline visit as review would assign the wrong intent. Keep unknown intent as a separate category. A production design can offer choices without collecting a permanent label about a learner's motivations.

For the prototype, make continuation optional and leave the ordinary outline immediately accessible. Test users who switch purposes between visits. A job describes a circumstance and can change for the same person.

## Interview questions

### Why segment by purpose instead of device first?

Purpose changes the desired destination. Device may affect usability too, but an identical phone can support both jobs. Check both once there is enough evidence.

### Can we infer intent from scrolling distance?

Long scrolling could mean searching, reading or deliberate review. Validate behavioral proxies against observed tasks and keep uncertain cases separate.

### How would you test the review experience fairly?

Give a specific earlier concept to locate and measure accurate retrieval and time to the answer. Use that as a separate guardrail so a continuation improvement cannot conceal review friction.

## Revision

Describe the situation and desired progress. Segment on evidence available before treatment. Preserve unknowns and test more than one job.
