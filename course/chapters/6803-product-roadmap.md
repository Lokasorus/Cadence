{"id": "product-roadmap", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Roadmaps dependencies and engineering trade-offs", "level": "Intermediate", "tags": ["Find the dependency that determines the earliest review", "Delivery and product decisions"], "prerequisites": "Acceptance criteria and effort sizing", "related": ["product-stories", "product-rice"], "sources": {"Developing a roadmap - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/developing-a-roadmap", "How the alpha phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works", "Google SRE: Role of Release Engineer and Best Practices": "https://sre.google/sre-book/release-engineering/"}, "date": "2027-01-01"}

## Find the dependency that determines the earliest review

A manager asks when the optional section cue can be evaluated. One engineer adds every estimate and quotes fifteen days. Another assumes four people can divide that total equally and quotes four days. Both estimates miss the dependency structure. Some activities can run together, while others require evidence from a completed predecessor.

A roadmap communicates intended outcomes, order and decision points. A dependency describes a prerequisite. A critical path is a longest chain of work whose duration determines the earliest finish under the scheduling assumptions. A delay to work with spare time may have no effect on that date. A delay on the critical path usually moves the review unless the plan changes.

## Sequence the evaluation build

The earlier five-person-day discovery prototype is a separate decision. Suppose its review supports a technical evaluation. The next plan has three outcomes. First establish reliable section identity. Next offer a reversible choice that works offline. Finally demonstrate that the reader remains usable and the comparison can be trusted.

Estimate three working days to validate section keys and two to design the cue. They can start together. Implementing the suggestion takes four days after both are complete. A mocked measurement fixture takes three days after the design. Accessibility and recovery testing take two days after implementation. Review takes one day after both testing and the measurement fixture.

The diagram shows tasks linked by evidence. Estimates assume an available specialist for each concurrent task, no waiting for approvals and no calendar interruptions. These are planning assumptions for a fictional project.

```dot
"Keys 3" -> "Build 4" [label="identifiers"]
"Design 2" -> "Build 4" [label="choice"]
"Design 2" -> "Fixture 3" [label="measures"]
"Build 4" -> "Tests 2" [label="candidate"]
"Tests 2" -> "Review 1" [label="evidence"]
"Fixture 3" -> "Review 1" [label="controls"]
```

## Worked example

Starting at day zero, keys finish at day three and design at day two. The build therefore starts on day three and finishes on day seven. Tests finish on day nine. The measurement fixture is already available on day five. Review occupies day nine through day ten. Total effort is fifteen person-days, while the earliest finish is ten working days after kickoff.

Increasing fixture duration to six days brings its finish to day eight. The review date stays unchanged. Increasing key validation from three to five days pushes the finish to day twelve. Discuss identifier risk with the content team first.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
tasks = {
    "keys":(3,[]),"design":(2,[]),"build":(4,["keys","design"]),
    "fixture":(3,["design"]),"test":(2,["build"]),"review":(1,["test","fixture"])
}
def schedule(plan):
    end = {}
    while len(end)<len(plan):
        ready = [k for k,(_,deps) in plan.items() if k not in end and set(deps)<=end.keys()]
        if not ready:
            raise ValueError("missing or cyclic prerequisite")
        for k in ready:
            days,deps = plan[k]
            end[k] = max((end[d] for d in deps),default=0)+days
    return end
print(schedule(tasks))
assert sum(days for days,_ in tasks.values())==15
assert schedule(tasks)["review"]==10
assert schedule(dict(tasks,fixture=(6,["design"])))["review"]==10
assert schedule(dict(tasks,keys=(5,[])))["review"]==12
try:
    schedule(dict(tasks,keys=(3,["review"])))
except ValueError as e:
    print(e)
else:
    raise AssertionError("cycle accepted")
```

```text
{'keys': 3, 'design': 2, 'build': 7, 'fixture': 5, 'test': 9, 'review': 10}
missing or cyclic prerequisite
```

## Reading the result

The schedule assumes unlimited capacity for ready work. If one person owns both build and fixture, adjust for that person's availability before committing. A dependency graph gives a lower bound under its model. It cannot guarantee calendar delivery. Discard the script after testing alternative estimates.

If section identity remains unstable, reduce scope to an outline comparison while resolving the data contract. Preserve recovery and accessibility testing. Cutting those tests changes what the review can establish.

## Interview questions

### Why is the sum of all estimates useful?

It approximates effort under the stated staffing model. Budget planning needs effort, while a review date also needs dependency and capacity information.

### What does a cycle indicate?

Two or more tasks wait on one another. Break the cycle with an agreed interface, a fixture or a smaller prerequisite decision. Check for misspelled task names too.

### How should the roadmap change after a failing prototype?

Revisit the outcome before moving dates. If the cue offers no benefit, defer the implementation and investigate an alternative while keeping reusable evidence.

## Revision

Separate effort from elapsed time. Identify the longest prerequisite chain. Test delays and resource limits. Keep each review tied to evidence.
