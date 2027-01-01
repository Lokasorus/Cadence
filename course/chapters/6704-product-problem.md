{"id": "product-problem", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "From observations to problem statements", "level": "Intermediate", "tags": ["Turn a pattern of scrolling into a testable problem", "Product discovery and prioritization"], "prerequisites": "Interview notes and segment definitions", "related": ["product-interviews", "product-jobs"], "sources": {"Analyse a research session - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/analyse-a-research-session", "Learning about users and their needs - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs", "How the discovery phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works"}, "date": "2027-01-01", "project": true}

## Turn a pattern of scrolling into a testable problem

A research board contains eight fictional return tasks. Five people scanned through the lesson. A sticky note says “Build automatic scrolling.” That statement chooses a solution before distinguishing what happened from why it happened. A useful synthesis preserves the evidence, makes uncertainty explicit and sets up a comparison that could change the team's mind.

An observation is something recorded in a specific task. An interpretation proposes what the behavior means. A hypothesis predicts a result under a change. Keep those layers separate in the case file. For example, a long search could reflect a stale saved position, an unfamiliar title, a deliberate review or a difficult section that the learner wants to reread.

## Assemble the evidence

The exercise uses each fictional participant's first eligible reopening of a partially read chapter with at least eight sections after 24 hours to 30 days. The moderator knows the intended destination in advance. Success means 60 focused seconds there during the first 120 seconds. The eight records were constructed for the exercise and cannot estimate a real population rate.

Group by intended job first, then navigation method and whether the chapter changed. Count distinct participants rather than every remark. Preserve contradictory examples. A participant who successfully scans is evidence against a claim that scanning invariably prevents resumption.

The diagram separates the observed pattern from two candidate explanations. The next investigation needs to distinguish them before anyone estimates engineering effort.

```dot
"Five scanners" -> "Three miss target" [label="observed"]
"Three miss target" -> "Revised content" [label="two cases"]
"Three miss target" -> "Unchanged lesson" [label="one case"]
"Revised content" -> "Compare tasks" [label="hold title stable"]
"Unchanged lesson" -> "Compare tasks" [label="vary navigation"]
```

## Worked example

P1 and P6 scan and still meet the time target. P2, P3 and P5 scan and miss it. Two of those misses occur after revisions. P2 misses on unchanged content, so revision alone cannot explain every problem. P4 continues via the outline and succeeds. That single case suggests a comparison worth testing.

## Proposed problem statement

In three of six fictional continuation tasks, learners spent so long locating the intended section that they could not study there for a full minute within two minutes of reopening. The team needs to establish whether recognizable section cues improve recovery while preserving deliberate review. The cause and prevalence remain uncertain.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-problem` and add `resume.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
(5, ['P2', 'P3', 'P5'], 2, 72)
repeated participant
```

## Reading the result

The five search times sort to 45, 54, 72, 80 and 105 seconds. The median of 72 leaves only 48 seconds in the task. This describes the observed group. The method was self-selected, so the comparison with outline users does not establish that the outline caused faster navigation.

Next prepare matched tasks with stable headings and changed layout, then tasks with revised headings at the same layout. Vary the order across participants to reduce practice effects. If participants still struggle after the destination is immediately visible, revisit the explanation.

## Interview questions

### Why retain successful scanners?

They limit an overgeneralized claim and may reveal useful recognition strategies. Compare their prior familiarity with that of the slower cases.

### What makes the problem statement testable?

It names a situation, affected population, observable cost and measurable outcome. If the task changes to review, redefine the intended destination and success criterion.

### Can the team prioritize automatic restoration from this evidence?

The evidence supports investigating navigation friction. Compare a manual outline, an optional cue and a no-change baseline before choosing an intervention that could redirect people incorrectly.

## Revision

Count people once. Preserve counterexamples. Write a measurable problem without committing to an interface. Test competing explanations.
