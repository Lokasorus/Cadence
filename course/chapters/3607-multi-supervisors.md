{"id": "multi-supervisors", "p": "ai", "g": "Agentic AI", "title": "Supervisors", "level": "Advanced", "tags": ["Supervise evidence gaps instead of counting completed turns", "Multi-agent"], "prerequisites": "Supervision, evidence and terminal states", "related": ["pattern-supervisor", "multi-delegation"], "sources": {"LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "Anthropic · Building a multi-agent research system": "https://www.anthropic.com/engineering/multi-agent-research-system", "Cemri et al. · Why do multi-agent LLM systems fail?": "https://arxiv.org/abs/2503.13657"}, "date": "2027-01-01", "module": "Multi-agent"}

## Supervise evidence gaps instead of counting completed turns

A supervisor coordinates a release note. It needs a supported feature description and a test result for the same build. The feature writer returns a clear sentence. The tester returns a pass for yesterday's build. Both workers finished their turns, but one acceptance criterion is still open.

Model the supervisor as the owner of a small ledger of requirements. Each row has a responsible role, an acceptance predicate, an attempt limit and either evidence or a recorded gap. The next action should follow from the open rows. This keeps the supervisor's view short enough to inspect and avoids repeatedly circulating the full conversation.

## Decide when another attempt has value

A wrong build is recoverable when a specialist can query the right one. A missing permission may require human intervention. Give the worker a specific correction that identifies the failed check, then limit the number of corrections. An unbounded “try harder” loop can spend the entire team budget while leaving the same gap.

The supervisor can establish structural conditions mechanically. Semantic review may still need a qualified reviewer. Reserve explicit outcomes for ready, incomplete and rejected so downstream systems cannot mistake a partial answer for a release decision.

```dot
"open requirements" -> "ask owner"
"ask owner" -> "verify build and evidence"
"verify build and evidence" -> "record evidence" [label="valid"]
"verify build and evidence" -> "correction" [label="stale"]
"correction" -> "ask owner"
"correction" -> "hold" [label="limit"]
```

## Worked example

A scripted feature specialist always returns a current record. The test specialist has two histories. In one it corrects the build after feedback. In the other it has only stale evidence. The supervisor must avoid asking the feature specialist twice while repairing the test gap.

## Implementation

Save as `multi-supervisors.py` and run `python multi-supervisors.py` with Python 3.11 or newer.

```python
def supervise(build, tests):
    roles = {"feature": [(build, "offline search")], "test": tests}
    accepted, calls = {}, []
    for role, history in roles.items():
        instruction = "initial"
        for version, value in history[:2]:
            calls.append((role, instruction))
            if version != build:
                instruction = f"fetch build {build}"
                continue
            if not value.strip():
                instruction = "include evidence"
                continue
            if role == "test" and value != "pass":
                return "reject", calls, [role]
            accepted[role] = value
            break
    missing = [r for r in roles if r not in accepted]
    return ("hold" if missing else "ready"), calls, missing

fixed = supervise(9, [(8, "pass"), (9, "pass")])
stale = supervise(9, [(8, "pass")] * 3)
failed = supervise(9, [(9, "fail")])
assert fixed[0] == "ready" and fixed[1][-1] == ("test", "fetch build 9")
assert stale[2] == ["test"] and len(stale[1]) == 3
assert failed[0] == "reject"
for state, calls, gaps in (fixed, stale, failed):
    print(state, len(calls), gaps)
```

```text
ready 3 []
hold 3 ['test']
reject 2 ['test']
```

## Reading the result

The corrected run makes three calls for two accepted requirements. The stale run also makes three calls, yet it cannot publish. The failing test stops immediately because a valid negative result is conclusive under this policy. A retry intended to improve evidence quality should never be used to erase an inconvenient test outcome.

With r roles and a per-role allowance k, work is bounded by r times k worker calls. A real team also needs a total token and time budget. Keep references to the underlying reports and a verified build identity instead of trusting a worker's assertion of a pass.

## Interview questions

### Why give a correction instead of repeating the original prompt?

It identifies the failed predicate and lets the worker change its lookup. Repeating identical instructions against the same data often reproduces the same result.

### What if a role is optional?

Mark it explicitly in the ledger, report any missing optional evidence and exclude only that row from the release gate.

### When does a supervisor become a bottleneck?

Serial review of many independent high-volume results can dominate latency. Delegate verifiable local checks and centralize only cross-role decisions.

## Revision

Supervise by outstanding conditions. Require matching evidence, distinguish stale results from negative results and bound correction attempts.
