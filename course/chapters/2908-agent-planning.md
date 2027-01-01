{"id": "agent-planning", "p": "ai", "g": "Agentic AI", "title": "Planning", "level": "Intermediate", "tags": ["Search for a feasible sequence of steps", "Foundations"], "prerequisites": "Queues, sets, prerequisites and search", "related": ["agent-architecture", "agent-workflows", "prompt-decompose"], "sources": {"Russell and Norvig · Artificial Intelligence, A Modern Approach": "https://aima.cs.berkeley.edu/", "Wang et al. · Plan-and-Solve prompting": "https://arxiv.org/abs/2305.04091", "Poole and Mackworth · Planning with uncertainty": "https://artint.info/3e/html/ArtInt3e.Ch12.html"}, "date": "2027-01-01", "module": "Foundations"}

## Search for a feasible sequence of steps

A student wants to learn shortest paths. The available lessons have prerequisites, and a workshop can cover two topics together. Listing every prerequisite in a plausible order may produce a valid plan that includes unnecessary work. Planning asks which sequence of permitted transitions can take the learner from the current state to a goal.

A state describes what is known at a point in the search. An action has preconditions and effects. Preconditions decide when it is legal. Effects describe how it changes the state. The planner searches this model before asking the environment to do anything. If the model says a workshop is available and the actual catalog later disagrees, the plan needs revision.

## Choose a cost model first

Suppose each action occupies exactly one study period. Breadth-first search explores states in increasing number of actions. Its first path to the goal uses the fewest periods under that assumption. A fifteen-minute video and a two-hour lab would violate the assumption. Use a cost-aware algorithm such as Dijkstra's algorithm when the time increments are nonnegative and unequal.

Represent mastered concepts as a frozen set. The same knowledge can be acquired in different orders. Tracking visited sets prevents the planner from independently expanding every permutation of those orders. This works because the example assumes future options depend only on mastered topics.

```dot
"Know arrays" -> "Study queues"
"Know arrays" -> "Combined workshop"
"Study queues" -> "Study graphs"
"Study graphs" -> "Shortest paths"
"Combined workshop" -> "Shortest paths"
```

## Worked example

A learner already understands arrays. They can take queues and graphs in separate periods or attend a combined workshop. The target requires both skills. Find the shortest plan, remove the workshop and plan again. Finally consider a learner without the initial prerequisite.

## Implementation

Save as `agent-planning.py` and run `python agent-planning.py` with Python 3.11 or newer.

```python
from collections import deque
from dataclasses import dataclass

@dataclass(frozen=True)
class Step:
    name: str
    need: frozenset
    gain: frozenset

def lesson(name, need, gain):
    return Step(name, frozenset(need.split()), frozenset(gain.split()))

steps = [lesson("queues", "arrays", "queues"),
         lesson("graphs", "queues", "graphs"),
         lesson("workshop", "arrays", "queues graphs"),
         lesson("paths", "queues graphs", "paths")]

def plan(start, target, actions):
    start = frozenset(start)
    pending = deque([(start, [])])
    visited = {start}
    while pending:
        known, path = pending.popleft()
        if target in known:
            return path
        for step in actions:
            if not step.need <= known:
                continue
            updated = known | step.gain
            if updated in visited:
                continue
            visited.add(updated)
            pending.append((updated, path + [step.name]))
    return None

regular = [s for s in steps if s.name != "workshop"]
print(plan({"arrays"}, "paths", steps))
print(plan({"arrays"}, "paths", regular))
print(plan(set(), "paths", steps))
assert plan({"paths"}, "paths", steps) == []
assert plan({"arrays"}, "paths", list(reversed(steps))) == ["workshop", "paths"]
```

```text
['workshop', 'paths']
['queues', 'graphs', 'paths']
None
```

## Reading the result

The first expansion enqueues the queues state and the combined workshop state. Studying graphs after queues would reach the same knowledge as the workshop. That state already has a shorter route, so the longer one is skipped. The workshop unlocks paths immediately. Removing the workshop gives a three-period plan. Without arrays there are no legal moves.

An empty list represents an already satisfied goal. A missing result means this model found no route. The distinction determines whether the application congratulates the learner or requests more options. An impossible plan under the current catalog may become feasible when a course opens.

## Estimate the search effort

With K binary concepts, there can be up to two to the power K different sets. Each expansion tests every available action and performs set operations. The example also copies a path for each new state. For larger searches record a predecessor per state and reconstruct only the winning route. Domain-specific heuristics can reduce expansions, but verify what optimality guarantee still holds.

## Interview questions

### Can a model propose a plan directly?

It can suggest useful candidates. Replay each step against current prerequisites and check that the resulting state satisfies the goal before relying on the proposal.

### Why is a visited set sometimes unsafe?

If two routes leave different amounts of money, time or other resources, identical mastered topics may conceal different future options. Include relevant resources in the state.

### When should the assistant replan?

Replan after a failed action, a changed goal or an observation that invalidates an important assumption. Preserve completed work when constructing the new starting state.

## Revision

Model the current state, legal transitions, goal and objective. Choose a search algorithm consistent with action costs and validate a plan against fresh observations.
