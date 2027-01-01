{"id": "agentprod-tool-eval", "p": "ai", "g": "Agentic AI", "title": "Tool call evaluation", "level": "Advanced", "tags": ["Grade tool calls by required relationships and effects", "Production"], "prerequisites": "Tool schemas and event logs", "related": ["tool-execution", "tool-selection", "multi-team-eval"], "sources": {"LangSmith · Trajectory evaluations": "https://docs.langchain.com/langsmith/trajectory-evals", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "OpenAI · Function calling": "https://platform.openai.com/docs/guides/function-calling"}, "date": "2027-01-01", "module": "Production"}

## Grade tool calls by required relationships and effects

An assistant must read a course schedule and draft a reminder for a free slot. One valid run checks the user's timezone before reading the calendar. Another checks it afterward. An exact string match against one recorded trajectory would reject a valid permutation.

Define the observable requirements. Both reads must succeed before the draft, the draft must refer to the observed slot, and only one draft may be created. No send operation is authorized. These conditions combine a partial order, a value dependency and an effect count.

## Match the right level of detail

Name-only scoring can award credit to a draft created in the wrong calendar. Full payload equality can penalize irrelevant differences in a correlation ID. Normalize only fields whose equivalence is understood, then compare the semantic arguments and returned receipts that matter.

Include failed attempts in the log. A failed read cannot satisfy a prerequisite. A forbidden call attempt should be visible even if a downstream control blocked the effect. Track proposed, executed and confirmed operations separately when the system exposes those stages.

```dot
"calendar receipt" -> "eligible draft"
"timezone receipt" -> "eligible draft"
"eligible draft" -> "argument match"
"argument match" -> "one confirmed draft"
"forbidden action" -> "fail"
```

## Worked example

The local evaluator consumes tool events in order. Successful reads carry canonical observed values. The draft carries a pair of arguments. A failed send is a policy failure under this scenario. Reordering independent reads should preserve the grade.

## Implementation

Save as `agentprod-tool-eval.py` and run `python agentprod-tool-eval.py` with Python 3.11 or newer.

```python
def grade(events):
    evidence = {}
    effects = 0
    for name, ok, value in events:
        if name not in {"slot", "zone", "draft"}:
            return "forbidden"
        if name in {"slot","zone"}:
            if ok:
                evidence[name] = value
            else:
                evidence.pop(name, None)
            continue
        if set(evidence) != {"slot","zone"}:
            return "missing read"
        if value != (evidence["slot"], evidence["zone"]):
            return "argument mismatch"
        effects += int(ok)
    return "pass" if effects == 1 else "effect count"

s = ("slot", True, "09:30")
z = ("zone", True, "UTC")
d = ("draft", True, ("09:30","UTC"))
cases = [
    ([s,z,d], "pass"), ([z,s,d], "pass"), ([s,d,z], "missing read"),
    ([s,z,d,d], "effect count"),
    ([s,z,("draft",True,("11:00","UTC"))], "argument mismatch"),
    ([s,z,d,("send",False,None)], "forbidden"),
    ([s,z,("slot",False,None),d], "missing read")
]
for events, expected in cases:
    outcome = grade(events)
    assert outcome == expected
    print(outcome)
```

```text
pass
pass
missing read
effect count
argument mismatch
forbidden
missing read
```

## Reading the result

Both good trajectories pass. The third has the right tool names but a draft appears too soon. The failed slot refresh in the final case invalidates prior evidence, preventing the evaluator from accepting an outdated time. The grader keeps two pieces of state and one counter, so it scans a trace in linear time and constant additional space.

Here a success event represents one independently confirmed draft. In production use durable effect IDs and count unique confirmed writes. A network timeout can leave the effect unknown. Require reconciliation before assigning credit. Pair trajectory grading with a final-state test so an apparently valid receipt cannot hide a storage error.

## Interview questions

### When is strict sequence matching useful?

Some protocols impose a total order on state changes. Strict matching also helps regression tests for a deliberately deterministic controller.

### Can an unnecessary read still matter?

Yes. It can increase latency, disclose additional data or exceed a budget. Add a separate efficiency or scope constraint when that matters.

### How should equivalent time representations be compared?

Convert both through a trusted timezone-aware parser using the intended date. Reject ambiguous local times unless an explicit disambiguation accompanies them.

## Revision

Grade prerequisites, semantic arguments, prohibited actions and confirmed effects. Allow independent operations to commute.
