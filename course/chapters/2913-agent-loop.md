{"id": "agent-loop", "p": "ai", "g": "Agentic AI", "title": "Execution loop", "level": "Intermediate", "tags": ["Run a bounded decision and observation loop", "Foundations"], "prerequisites": "Policies, tools, observations and termination conditions", "related": ["agent-architecture", "agent-observation", "agent-feedback"], "sources": {"OpenAI Agents SDK · Running agents": "https://openai.github.io/openai-agents-python/running_agents/", "Yao et al. · ReAct": "https://arxiv.org/abs/2210.03629", "LangChain · Agents": "https://docs.langchain.com/oss/python/langchain/agents"}, "date": "2027-01-01", "module": "Foundations"}

## Run a bounded decision and observation loop

A learner asks for the next unfinished prerequisite of a topic. The assistant knows the target but needs to inspect the catalog before it can answer. The first lookup may reveal another prerequisite. The number of lookups depends on the returned records. An execution loop lets the controller alternate between selecting an action and updating its view of the problem.

A useful loop has distinct exits. The agent can finish with a verified result, ask for clarification, encounter a service failure or stop because further work exceeds a limit. Returning the most recent intermediate value on every exit would obscure the difference between a confirmed recommendation and a partial search.

## Decide what each budget counts

A decision is one invocation of the policy. A tool call is one attempted external operation. A decision that produces the final answer needs no tool call. A single model response may also propose several operations. Define these counters separately so a model cannot spend an entire batch of tool calls under one nominal step.

The project uses deterministic records and a controller that permits one lookup at a time. Its observation table is keyed by topic. A proposal to read an already resolved topic indicates a lack of progress. In an environment where facts can change, a useful repetition key might include a revision or the time of the previous measurement.

```dot
"Read state" -> "Decide"
"Decide" -> "Validate result"
"Decide" -> "Check call budget"
"Check call budget" -> "Read catalog"
"Read catalog" -> "Record observation"
"Record observation" -> "Read state"
"Validate result" -> "Finish"
```

## Worked example

The catalog describes a single prerequisite chain. The learner has completed arrays. For stacks, the next unfinished prerequisite is lists. Permit two reads and three decisions. Then shorten each budget independently and inject a planner that repeats its first lookup. The controller should identify the reason for each stop.

## Implementation

Save as `agent-loop.py` and run `python agent-loop.py` with Python 3.11 or newer.

```python
catalog = {"stacks": "lists", "lists": "arrays", "arrays": None}

def decide(target, done, seen):
    current = target
    visited = set()
    while current in seen:
        if current in visited:
            return "stop", "cycle"
        visited.add(current)
        previous = seen[current]
        if previous is None or previous in done:
            return "finish", current
        current = previous
    return "read", current

def execute(target, done, policy, lookup, decisions=3, calls=2):
    if target in done:
        return "already completed", []
    seen, trace = {}, []
    for _ in range(decisions):
        op, value = policy(target, frozenset(done), dict(seen))
        trace.append((op, value))
        if op == "finish":
            if decide(target, done, seen) != (op, value):
                return "unverified", trace
            return "study " + value, trace
        if op == "stop":
            return "stopped", trace
        if op != "read" or value in seen:
            return "invalid or repeated", trace
        if decide(target, done, seen) != (op, value):
            return "unexpected lookup", trace
        if calls <= 0:
            return "call limit", trace
        calls -= 1
        try:
            seen[value] = lookup(value)
        except KeyError:
            return "missing record", trace
    return "decision limit", trace

args = ("stacks", {"arrays"}, decide, catalog.__getitem__)
print(execute(*args))
print(execute(*args, calls=1)[0])
print(execute(*args, decisions=2)[0])
repeat = lambda *_: ("read", "stacks")
print(execute("stacks", set(), repeat, catalog.__getitem__)[0])
assert execute("X", set(), decide, catalog.__getitem__)[0] == "missing record"
assert execute("stacks", set(), lambda *_: ("finish", "stacks"),
               catalog.__getitem__)[0] == "unverified"
```

```text
('study lists', [('read', 'stacks'), ('read', 'lists'), ('finish', 'lists')])
call limit
decision limit
invalid or repeated
```

## Reading the result

The first decision requests stacks and observes lists. The second requests lists and observes arrays. Only the third decision names the recommendation. Two calls are enough, but two decisions leave the loop without a confirmed result. The repeated-read case stops before a redundant service invocation. A trace records proposals, including rejected ones, so it should not be counted as a receipt log.

The reference decision rule also validates the proposed next move. In this fully specified task a separate learned policy is unnecessary. The separation is useful for testing what happens when a less predictable component proposes an invalid finish. For a richer task the validator could check preconditions and evidence without prescribing every action.

## Prepare for longer runs

The program walks the chain from its root and copies the observation dictionary at each decision. A chain of length N can therefore require quadratic local work. A saved cursor can avoid repeated traversal. In production combine call counts with elapsed time, token cost and cancellation. A finite step limit cannot interrupt one blocked network request, so each adapter needs its own deadline.

## Interview questions

### Why check the result before checking the call budget?

The last permitted tool call may already have supplied the missing evidence. A final decision should be able to use that evidence without making another call.

### What is the difference between a cycle and a repeated proposal?

A cycle is a property of the observed dependency graph. A repeated proposal can occur even on an acyclic graph when the policy ignores a previous observation.

### How would you resume after a crash?

Save the goal, observations, counters and pending operation identity at durable boundaries. Reconcile any uncertain write before resuming the next decision.

## Revision

Count decisions separately from tool calls. Validate proposed actions and final answers, detect repeated work and expose the precise reason the loop stopped.
