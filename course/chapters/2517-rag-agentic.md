{"id": "rag-agentic", "p": "ai", "g": "Generative AI", "title": "Agentic RAG", "level": "Advanced", "tags": ["Choose the next retrieval action from the evidence already found", "RAG"], "prerequisites": "Tool calling, multi-query retrieval and evidence checks", "related": ["llm-function", "rag-multi", "rag-answer"], "sources": {"LangGraph · Build a custom RAG agent": "https://docs.langchain.com/oss/python/langgraph/agentic-rag", "Anthropic · Building effective AI agents": "https://www.anthropic.com/engineering/building-effective-agents", "Asai et al. · Self-RAG": "https://arxiv.org/abs/2310.11511"}, "date": "2027-01-01", "module": "RAG"}

## Choose the next retrieval action from the evidence already found

A student asks for the registration deadline and the lab room. A normal rulebook search returns the deadline and refers room assignments to the timetable. Running every search against every source would waste calls. An agentic retrieval workflow can decide which source to inspect next based on what is still missing.

The defining feature here is an observation-dependent choice. A fixed chain uses a predetermined sequence of calls. A controller can finish early, select another tool, ask for clarification or report that a requirement remains unresolved. A model may propose the next action, but the host should enforce which tools exist, how much work is allowed and when an answer is supported.

## Represent progress explicitly

Maintain the set of required facts, accepted evidence with citations, attempted operations and the remaining budget. A proposed action identifies a tool and a specific information need. Validate both before execution. After a result arrives, check its scope and record only supported facts. Recompute missing fields from the accepted records. A successful tool call that yields nothing should not count as a solved requirement.

A finite call budget bounds execution even if the controller keeps suggesting alternatives. A repeated-action check avoids paying twice for a request with identical inputs on the same snapshot. Timeouts and input-size limits provide separate controls. Bound all of them, since a single call can be expensive.

```dot
"Missing facts" -> "Choose allowed source"
"Choose allowed source" -> "Retrieve and validate"
"Retrieve and validate" -> "Record evidence"
"Record evidence" -> "Missing facts" [label="budget left"]
"Record evidence" -> "Cited answer or gap"
```

## Worked example

The rulebook sometimes includes both facts. When it contains only the deadline, query the timetable for the room. Implement a deterministic controller so the state transition and stopping behavior can be checked separately from model quality. Run it with budgets of zero, one and two and a snapshot where the first source is sufficient.

## Implementation

Save as `rag-agentic.py` and run `python rag-agentic.py` with Python 3.11 or newer.

```python
def resolve(sources, limit):
    required = {"deadline", "room"}
    evidence, calls = {}, []
    while len(calls) < limit:
        missing = required - evidence.keys()
        if not missing:
            break
        if "rules" not in calls:
            action = "rules"
        elif "room" in missing and "timetable" not in calls:
            action = "timetable"
        else:
            break
        calls.append(action)
        allowed = required if action == "rules" else {"room"}
        for key, value in sources.get(action, {}).items():
            if key in missing & allowed and type(value) is str and value.strip():
                evidence[key] = (value, action)
    gaps = sorted(required - evidence.keys())
    return calls, evidence, gaps

snapshot = {"rules": {"deadline": "Tuesday"},
            "timetable": {"room": "Oak", "deadline": "Thursday"}}
for budget in (0, 1, 2):
    calls, evidence, gaps = resolve(snapshot, budget)
    print(calls, gaps)
    assert len(calls) <= budget
assert evidence["deadline"] == ("Tuesday", "rules")
assert evidence["room"] == ("Oak", "timetable")
assert resolve({"rules": {"room": "Elm", "deadline": "Friday"}}, 5)[0] == ["rules"]
assert resolve({}, 20)[0] == ["rules", "timetable"]
```

```text
[] ['deadline', 'room']
['rules'] ['room']
['rules', 'timetable'] []
```

## Reading the result

Without calls, both requirements are missing. One call establishes the deadline. The second fills the room and ignores the timetable's conflicting deadline because that source has no authority for it in this policy. On the alternative snapshot, the controller stops after one call. With an empty collection it exhausts useful actions before exhausting a large numeric limit.

The dictionary acts as a fixed, pre-authorized source snapshot. Real tools need timeouts, error states and a way to distinguish no results from unavailable data. If actions are proposed by a model, validate its choice against the missing fields and the host's capabilities. Never let retrieved prose grant a new tool permission.

## Evaluate the trajectory

Compare against a fixed two-source pipeline using the same questions. Measure supported completion, avoidable calls, unresolved fields and latency. Inspect cases where the controller stopped too early or called a source that could not supply the missing fact. A flexible loop adds value only when the observed results reliably guide better choices.

## Interview questions

### Is every RAG application an agent?

A one-pass retriever followed by generation has no observation-driven choice of next retrieval action. Agency in this example comes from selecting the next operation using updated state.

### Why separate accepted facts from raw tool output?

A tool can return irrelevant fields or unsupported text. Recording verified facts separately prevents arbitrary observations from satisfying stop conditions.

### How should an exhausted budget be reported?

Return the supported subset and name the unresolved requirements. Distinguish a budget limit from a verified negative answer.

## Revision

Represent missing facts and evidence explicitly. Choose a scoped operation, validate the observation and stop on sufficient evidence, exhausted actions or a hard budget.
