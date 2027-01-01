{"id": "pattern-react", "p": "ai", "g": "Agentic AI", "title": "ReAct", "level": "Intermediate", "tags": ["Interleave decisions with evidence from the environment", "Patterns"], "prerequisites": "Tools, observations and bounded execution", "related": ["agent-loop", "tool-calling", "agent-observation"], "sources": {"Yao et al. · ReAct": "https://arxiv.org/abs/2210.03629", "Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangChain · Agents": "https://docs.langchain.com/oss/python/langchain/agents"}, "date": "2027-01-01", "module": "Patterns"}

## Interleave decisions with evidence from the environment

A learner asks which study room can hold six people after lunch. The directory lists two large rooms. Availability changes during the day, and one of those rooms may be occupied. A system that decides the complete answer before checking the schedule is relying on an assumption that can be tested.

ReAct combines reasoning and acting in an iterative process. A model can select an action using the current task and observations, obtain information from the environment and revise what to do next. The useful operational record consists of selected actions, checked results, references and stop reasons. The application can evaluate those records without asking a model to publish private internal reasoning.

## Make observations change the next action

Use a directory search to narrow the candidates. For each candidate, check whether the requested slot is available. When the first suitable room is free, no other query is necessary if the objective is to find any feasible room. If the objective changes to the cheapest feasible room, that early stopping rule may become incorrect.

The risk in an open loop is that the policy can repeat a query, stop too early or report success without sufficient evidence. Give the host an independent stopping budget and a success predicate. The predicate can be precise even if the system uses a flexible language model to interpret the original request.

```dot
"Need six seats" -> "List candidates"
"List candidates" -> "Check a room"
"Check a room" -> "Read schedule"
"Read schedule" -> "Occupied · next room"
"Occupied · next room" -> "Check a room"
"Read schedule" -> "Free · suggest"
```

## Worked example

The room directory lists Cedar, Pine and Elm in preference order. Pine has four seats. Cedar is large enough but occupied. Elm has eight seats and is free. Run a deterministic ReAct-style controller twice, changing only the schedule between runs. Count the calls consumed before the suggestion is returned.

## Implementation

Save as `pattern-react.py` and run `python pattern-react.py` with Python 3.11 or newer.

```python
rooms = {"Cedar": 6, "Pine": 4, "Elm": 8}

def decide(group, candidates, observed):
    if candidates is None:
        return "list", group
    for name in candidates:
        if name not in observed:
            return "check", name
        if observed[name] is True:
            return "finish", name
    return "finish", None

def find(group, slot, calendar, budget):
    candidates, observed, log = None, {}, []
    for _ in range(budget + 1):
        action, arg = decide(group, candidates, observed)
        if action == "finish":
            if arg is None:
                return "no room", log
            if rooms[arg] >= group and observed.get(arg) is True:
                return arg, log
            raise ValueError("incomplete evidence")
        if len(log) >= budget:
            return "limit", log
        if action == "list":
            candidates = [k for k, seats in rooms.items() if seats >= arg]
            log.append(("list", candidates))
        elif action == "check" and arg in candidates and arg not in observed:
            observed[arg] = calendar[slot, arg]
            log.append((arg, observed[arg]))
        else:
            raise ValueError("invalid action")

today = {("14:00", "Cedar"): False, ("14:00", "Elm"): True}
print(find(6, "14:00", today, 3))
assert find(6, "14:00", today, 2)[0] == "limit"
today["14:00", "Cedar"] = True
print(find(6, "14:00", today, 3))
assert find(10, "14:00", today, 1)[0] == "no room"
```

```text
('Elm', [('list', ['Cedar', 'Elm']), ('Cedar', False), ('Elm', True)])
('Cedar', [('list', ['Cedar', 'Elm']), ('Cedar', True)])
```

## Reading the result

The first directory result excludes Pine. Cedar's negative observation drives a second lookup and Elm's positive observation completes the task. With a budget of two the controller can establish that Cedar is occupied, but cannot determine whether Elm is free. The correct result is a budget stop. When Cedar is free, the second schedule query disappears.

The example assumes a complete schedule for the specified slot and a trusted response format. In production, distinguish an unknown room status from an explicit occupied status. A recommendation is a read-only result. Making a reservation would require a separate confirmed operation, because availability can change immediately after inspection.

## Account for decision overhead

The simple policy rescans candidates after each observation. A cursor can make the local scan linear overall. With an actual model, repeated context and network round trips may dominate. Evaluate calls saved by early stopping against the additional model latency. Independent lookups may be better run together when response time matters more than request count.

## Interview questions

### How does the pattern differ from a fixed sequence?

A fixed sequence defines its operations in advance. Here an observed result controls whether another lookup is needed and which candidate it examines.

### What evidence should the host require before returning a room?

Check the capacity, requested time, current availability observation and candidate identity. If the observation has expired, refresh it or qualify the result.

### How would you test whether a model uses observations?

Keep the question and directory fixed while changing one availability result. The later actions and final answer should change in a predictable way.

## Revision

Alternate decisions with relevant observations. Use a success predicate, a resource limit and an explicit distinction between missing evidence and a verified negative result.
