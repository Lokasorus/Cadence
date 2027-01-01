{"id": "agent-vs-gen", "p": "ai", "g": "Agentic AI", "title": "Generative versus agentic", "level": "Beginner", "tags": ["Distinguish generating an artifact from pursuing a goal", "Foundations"], "prerequisites": "Generation, tools and application state", "related": ["agent-intro", "agent-vs-llm", "project-chatbot"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "Russell and Norvig · Artificial Intelligence, A Modern Approach": "https://aima.cs.berkeley.edu/"}, "date": "2027-01-01", "module": "Foundations"}

## Distinguish generating an artifact from pursuing a goal

A student asks for a revision timetable. A generative system can turn a list of topics into a readable plan. The result is an artifact the student can inspect. Now change the request to “find a feasible study slot, checking another day if the first is full”. The system must examine the environment, choose what to check next and determine whether the goal has been met.

Generation describes a capability. Language models can produce text, code and structured descriptions from context. Agency describes how actions are selected over time relative to a goal. These properties can coexist. A planning assistant may use a generative model to turn observations into possible actions and later to explain the outcome in natural language.

## Look for evidence of completion

A statement such as “Tuesday is available” may look identical in two interfaces. One response may have been inferred from examples of normal opening hours. The other may have been derived from a fresh availability lookup. A user deciding where to go needs to know which evidence supports the statement and when it was checked.

Choosing the next step is a separate issue from writing to the outside world. An assistant can pursue a goal using read-only searches and stop at a recommendation. A fixed script can perform many external writes without choosing its own route. Use the task's actual decision requirements to choose how much discretion to grant it.

```dot
"Study request" -> "Draft a timetable"
"Study request" -> "Choose day to inspect"
"Choose day to inspect" -> "Observe free minutes"
"Observe free minutes" -> "Try another day"
"Try another day" -> "Choose day to inspect"
"Observe free minutes" -> "Explain a feasible slot"
```

## Worked example

Suppose a request needs a continuous 45-minute interval. A draft proposes Monday. The verified schedule shows two shorter Monday intervals and one long Tuesday interval. Adding the Monday intervals would overstate what can be achieved without a break. Generate the same initial draft for two environments, then compare the grounded recommendations.

## Implementation

Save as `agent-vs-gen.py` and run `python agent-vs-gen.py` with Python 3.11 or newer.

```python
def draft(days, minutes):
    return f"Proposal: {minutes} minutes on {days[0]}"

def search(days, minutes, read):
    if minutes <= 0:
        raise ValueError("positive duration required")
    observations = []
    remaining = list(dict.fromkeys(days))
    for day in remaining:
        slots = read(day)
        observations.append((day, tuple(slots)))
        for start, end in slots:
            if end - start >= minutes:
                return (day, start, start + minutes), observations
    return None, observations

def explain(result):
    choice, history = result
    if choice is None:
        return f"No fit in {len(history)} checked days"
    day, start, end = choice
    return f"{day} {start} to {end} after {len(history)} check(s)"

days = ["Monday", "Tuesday"]
calendar = {"Monday": [(540, 565), (600, 625)], "Tuesday": [(720, 780)]}
print(draft(days, 45))
first = search(days, 45, calendar.__getitem__)
print(explain(first))
assert first[0] == ("Tuesday", 720, 765)
calendar["Monday"] = [(480, 525)]
print(explain(search(days, 45, calendar.__getitem__)))
print(explain(search(days, 90, calendar.__getitem__)))
assert first[1][0][1][0] == (540, 565)
```

```text
Proposal: 45 minutes on Monday
Tuesday 720 to 765 after 2 check(s)
Monday 480 to 525 after 1 check(s)
No fit in 2 checked days
```

## Reading the result

The first response is a template standing in for a draft generator. It has no calendar input. The search uses a simple policy with a single choice after each observation, accept or continue. The returned times are minutes after midnight. Tuesday at minute 720 is noon, and minute 765 is 12:45. After Monday changes, a single read is enough. The first observation record still shows the earlier Monday schedule.

This is a constrained search implemented by a fixed workflow. A more flexible agent could also decide to inspect location, consult travel time or ask whether a shorter session would be useful. Those options need explicit permissions and a policy for handling conflicting preferences.

## Choose a fair evaluation

A draft is evaluated for clarity, completeness and consistency with supplied constraints. A search should be evaluated for feasibility, coverage, freshness and number of reads. Report whether it found a slot, reserved it or merely proposed one. In this program only the first operation is supported. Checking every slot takes time proportional to the number inspected.

## Interview questions

### Can generated JSON complete an external task?

It can describe a valid request. Completion depends on the application executing that request and observing the result. Keep the outcome separate from the proposed arguments.

### Does a read-only research assistant count as an agent?

It can choose sources, identify missing evidence and decide when to stop. It may do all of that while keeping the source systems unchanged.

### When is generation alone sufficient?

When the requested deliverable is a draft based entirely on information already available, extra tool decisions can add cost without improving the result.

## Revision

Identify the deliverable, the observations needed to establish success and the decisions that depend on them. Generation and goal-directed control can be combined or used separately.
