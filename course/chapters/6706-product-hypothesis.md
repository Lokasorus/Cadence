{"id": "product-hypothesis", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Value propositions and product hypotheses", "level": "Intermediate", "tags": ["Write a value proposition that a prototype can disprove", "Product discovery and prioritization"], "prerequisites": "Discovery findings and measurable outcomes", "related": ["product-alternatives", "product-problem"], "sources": {"Value Proposition Canvas – Download the Official Template": "https://www.strategyzer.com/library/the-value-proposition-canvas", "Making prototypes - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/design/making-prototypes", "How to set performance metrics for your service - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/measuring-success/how-to-set-performance-metrics-for-your-service", "Using moderated usability testing - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing"}, "date": "2027-01-01", "project": true}

## Write a value proposition that a prototype can disprove

A draft feature description promises “seamless learning with intelligent resume.” A reviewer asks which learner benefits, what action changes and what evidence would convince the team to stop. The promise leaves every part of the decision unspecified. A value proposition should identify the situation, the obstacle and the useful progress the design might enable.

For a learner returning to a partly read chapter, the proposed benefit is recognizing the previous section without scanning unrelated material. A named suggestion may shorten the search and leave enough time to continue. It also adds a decision point. Someone looking for an earlier definition may prefer to open the outline immediately.

## State the mechanism and the competing explanation

Offer an optional title for the last validated section on the same device. Explain that the learner can continue there, choose the outline or dismiss the suggestion. The hypothesis is that recognition shortens navigation enough for more people to spend at least 60 focused seconds at their intended destination within 120 seconds of returning. The competing explanation is that the missing time comes from deciding what to study or dealing with distractions. Faster navigation alone would then have limited effect.

For this fictional trial use one eligible return per learner to a partially read chapter with at least eight sections after 24 hours to 30 days. Ask for the intended section in advance in both conditions. Do not treat the proposed destination as proof of intent. Preserve the ability to review another section and make a wrong suggestion reversible.

The diagram makes a chain of assumptions visible. A faster route only changes the final outcome when the recovered time is actually used for study.

```dot
"Recognizable heading" -> "Less searching" [label="assumption"]
"Less searching" -> "More time available" [label="seconds saved"]
"More time available" -> "Study target" [label="time used"]
"More time available" -> "No improvement" [label="interruption"]
```

## Worked example

P2 spends 80 seconds locating the section and 35 seconds focused. Imagine saving 30 seconds of searching. If the learner uses every recovered second for study, focus becomes 65 and the outcome changes. If only half the saving becomes study, focus becomes 50 and the outcome remains a miss.

P3 records ten focused seconds. Saving thirty seconds cannot bridge a fifty-second gap. Even an accurate shortcut would leave this example below the threshold. This counterexample helps specify what the proposal can realistically change.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-hypothesis` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
0 []
0.5 []
1 ['P2', 'P5']
assumption outside range
```

## Reading the result

The optimistic scenario changes two fictional outcomes. The halfway scenario changes none. It is an upper-bound exercise under a fixed time saving, with no measured treatment effect. A real prototype test must include participants who decline, miss or misunderstand the suggestion.

## Prototype decision

Compare the same task with ordinary navigation and the optional cue. Measure time to the correct destination and actual focused time separately. Revisit the concept if search improves but focused study does not, or if review tasks produce more wrong destinations.

## Interview questions

### Why describe the mechanism instead of only the target metric?

Intermediate measurements can distinguish recognition failures from time lost after arrival. The corrective action differs for each problem.

### How can a prototype produce misleading optimism?

A facilitator can unintentionally point to the new control or select easy tasks. Use comparable task instructions, counterbalance order and record unassisted behavior.

### What if reviewers prefer the new design but perform worse?

Report preference and task performance separately. Investigate confusion and wrong jumps before treating favorable opinions as a reason to expand.

## Revision

Describe a specific benefit. State a competing explanation. Bound the impact with a calculation and define what result would change the proposal.
