{"id": "pattern-supervisor", "p": "ai", "g": "Agentic AI", "title": "Supervisor", "level": "Advanced", "tags": ["Let a supervisor decide who works next", "Patterns"], "prerequisites": "State machines, delegation and scoped tools", "related": ["pattern-orchestrator", "pattern-routing", "agent-loop"], "sources": {"LangChain · Multi-agent systems": "https://docs.langchain.com/oss/python/langchain/multi-agent", "LangChain · Subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents"}, "date": "2027-01-01", "module": "Patterns"}

## Let a supervisor decide who works next

A student wants to compare two lessons and see which one fits a twenty-minute break. A catalog specialist can retrieve the lesson details. A planning specialist can compare durations. A supervisor keeps the original request, decides which specialist to consult and checks whether there is enough evidence to return an answer.

The supervisor pattern centralizes task control. Specialists return structured results to the supervisor, which remains responsible for the final response. This works well when a single component should maintain a coherent user experience and decide what evidence is missing. It can become a bottleneck when every minor exchange requires another model turn.

## Design the delegation contract

A specialist needs the assigned question and the minimum context required to answer it. The catalog specialist needs lesson identifiers. The planning specialist needs confirmed durations and the time budget. Neither requires the entire conversation or the ability to make a calendar change.

Define progress in terms of missing facts. A valid catalog response must supply one of the requested identifiers with a usable duration. A valid planning result must include only the lessons that fit. Mark a specialist result as received only after these checks. Without progress detection, a supervisor can repeat a delegation forever.

```dot
"Supervisor" -> "Catalog specialist"
"Catalog specialist" -> "Verified durations"
"Verified durations" -> "Supervisor"
"Supervisor" -> "Planning specialist"
"Planning specialist" -> "Feasible choices"
"Feasible choices" -> "Final validation"
```

## Worked example

The catalog contains lessons lasting twelve and twenty-five minutes. A first lookup returns one record per call. Once both are known, send only the durations and the budget to the planner. Inject a faulty planner that proposes both lessons, and another run with an insufficient delegation budget.

## Implementation

Save as `pattern-supervisor.py` and run `python pattern-supervisor.py` with Python 3.11 or newer.

```python
def catalog(key):
    return key, {"queues": 12, "graphs": 25}[key]

def planner(durations, minutes):
    return sorted(k for k, duration in durations.items() if duration <= minutes)

def supervise(requested, minutes, lookup, compare, limit=4):
    facts, log = {}, []
    for _ in range(limit):
        missing = [k for k in requested if k not in facts]
        if missing:
            key = missing[0]
            log.append(("catalog", key))
            try:
                returned, duration = lookup(key)
            except KeyError:
                return "missing lesson", log
            if returned != key or type(duration) is not int or duration <= 0:
                return "bad evidence", log
            facts[key] = duration
            continue
        log.append(("planner", len(facts)))
        result = compare(dict(facts), minutes)
        expected = {key for key in facts if facts[key] <= minutes}
        if len(result) != len(expected) or set(result) != expected:
            return "review decision", log
        return result, log
    return "delegation limit", log

pair = ["queues", "graphs"]
print(supervise(pair, 20, catalog, planner))
print(supervise(pair, 20, catalog, lambda rows, _: list(rows)))
print(supervise(pair, 20, catalog, planner, 2))
assert supervise(pair, 10, catalog, planner)[0] == []
assert supervise(pair, 20, lambda k: ("other", 1), planner)[0] == "bad evidence"
```

```text
(['queues'], [('catalog', 'queues'), ('catalog', 'graphs'), ('planner', 2)])
('review decision', [('catalog', 'queues'), ('catalog', 'graphs'), ('planner', 2)])
('delegation limit', [('catalog', 'queues'), ('catalog', 'graphs')])
```

## Reading the result

Two catalog calls fill the state. A third delegation returns queues, which fits the available twenty minutes. The faulty specialist includes graphs, and the supervisor's independent set check rejects it. A budget of two retrieves the facts but cannot complete the comparison. An empty result for a ten-minute break is a successful comparison.

The planner is intentionally simple enough to check exhaustively. The supervisor could perform this arithmetic directly. A specialist is more valuable when it owns a complex scheduling policy or a domain-specific source. Retain inexpensive invariants, such as checking feasibility, even when the complete specialist computation is too expensive to duplicate.

## Manage coordination costs

The program repeatedly scans the request list and can take quadratic local work. A queue of missing identifiers would reduce the repeated scanning. Independent catalog lookups could also run concurrently. Track delegation count, rejected results and the size of context sent to each specialist. A supervisor that spends most of its time forwarding unchanged messages may need a simpler workflow.

## Interview questions

### How is a supervisor different from a one-time router?

A router selects an initial path. A supervisor can regain control after each specialist result, update shared task state and decide what is still missing.

### Who should own the final answer?

In this pattern the supervisor combines checked evidence and responds consistently to the user. A handoff design can instead transfer responsibility to a specialist.

### How can a supervisor catch a stalled worker?

Require a specific new observation or a controlled failure status. Bound repeated assignments and escalate unresolved evidence gaps instead of indefinitely delegating the same work.

## Revision

Keep the goal and completion criteria with the supervisor. Send each specialist a narrow task, check what comes back and count delegation as a real cost.
