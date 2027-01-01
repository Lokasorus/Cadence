{"id": "mem-working", "p": "ai", "g": "Agentic AI", "title": "Working", "level": "Intermediate", "tags": ["Keep a compact working view of the current task", "Memory"], "prerequisites": "Task state, budgets and scoped observations", "related": ["mem-short", "agent-loop", "agent-observation"], "sources": {"LangChain · Context engineering in agents": "https://docs.langchain.com/oss/python/langchain/context-engineering", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Packer et al. · MemGPT": "https://arxiv.org/abs/2310.08560"}, "date": "2027-01-01", "module": "Memory"}

## Keep a compact working view of the current task

A learner asks for two lessons that fit into forty minutes. During the search the assistant reads descriptions, checks durations and rejects a lesson that needs more time. The full interaction history may span many messages. The next decision needs only a few facts, including which lessons have already been selected, the remaining time and the number of open slots.

Working memory is the small task-specific representation used for the next decision. It can include a current goal, intermediate results, unresolved questions and explicit constraints. It differs from a transcript in purpose. A transcript records a sequence of interactions. A working view compresses those interactions into an actionable state.

## Derive state instead of duplicating it

Suppose the system stores a list of selected lessons and a separate remaining-minutes counter. An edit to a selected lesson can change its duration. Updating the list without the counter leaves a contradictory view. Deriving the remaining time from the current selection avoids that inconsistency in a small task.

A useful design keeps the observations that support the selection. When the learner changes the time budget, recompute the selection from those observations. A simple solution chooses in the order candidates were encountered. That is a preference rule, and it should be named. It may miss a globally better combination.

```dot
"Observed lesson durations" -> "Rebuild task view"
"Time and count limits" -> "Rebuild task view"
"Rebuild task view" -> "Selected lessons"
"Selected lessons" -> "Derive remaining time"
"Derive remaining time" -> "Stop or inspect more"
```

## Worked example

The tutor sees queues at fifteen minutes, trees at twenty and graphs at ten. Two slots are available. A later correction increases trees to thirty minutes. Preserve the order of the original observations, update the corrected duration and derive the compact view again.

## Implementation

Save as `mem-working.py` and run `python mem-working.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class View:
    selected: tuple
    remaining: int
    open_slots: int

def working(observations, minutes, count):
    if minutes < 0 or count < 0:
        raise ValueError("invalid budget")
    chosen = []
    spent = 0
    for topic, duration in observations.items():
        if type(duration) is not int or duration <= 0:
            raise ValueError("invalid duration")
        if len(chosen) < count and spent + duration <= minutes:
            chosen.append((topic, duration))
            spent += duration
    return View(tuple(chosen), minutes-spent, count-len(chosen))

facts = {"queues": 15, "trees": 20, "graphs": 10}
before = working(facts, 40, 2)
print(before)
facts["trees"] = 30
after = working(facts, 40, 2)
print(after)
print(working(facts, 20, 2))
assert before.selected[1] == ("trees", 20)
assert after.selected[1] == ("graphs", 10)
assert sum(m for _, m in after.selected) + after.remaining == 40
assert working(facts, 0, 2).open_slots == 2
```

```text
View(selected=(('queues', 15), ('trees', 20)), remaining=5, open_slots=0)
View(selected=(('queues', 15), ('graphs', 10)), remaining=15, open_slots=0)
View(selected=(('queues', 15),), remaining=5, open_slots=1)
```

## Reading the result

The original selection costs 35 minutes. After correction, trees would push the total to 45. Graphs replaces it, and the new view reports fifteen minutes remaining with no open slots. With a twenty-minute budget the tutor can select queues but cannot fit another known lesson. The count limit has spare capacity even though no available option fits the remaining time.

Building the view takes a single pass through the observations and stores at most the requested number of selections. Keeping an immutable tuple prevents the corrected duration from silently rewriting the earlier snapshot. The example assumes facts have already passed revision and ownership checks.

## Choose what to omit

The next decision needs the active constraints and evidence for the selected durations. It rarely needs every previous paragraph of a lesson description. Keep the source references separately and retrieve details when explaining an exception. If an omitted detail can change feasibility, such as a prerequisite, add it to the working representation and update the tests.

## Interview questions

### Why recompute the view when one observation changes?

The changed duration can affect every later selection. Recomputing a short list is simpler than finding and correcting all dependent counters.

### Does this policy find the most lessons that fit?

It follows encounter order. A long first lesson can exclude two shorter ones. To maximize count under a time constraint, use an objective-specific selection algorithm.

### How would you test for memory loss?

Compare the decision made with the compact view to a reference decision using all relevant facts. Include corrections, deletions and constraints near the boundary.

## Revision

Store the facts needed to justify the choice. Derive a compact working view, recompute it after material changes and test whether omitted context affects the outcome.
