{"id": "agentprod-determinism", "p": "ai", "g": "Agentic AI", "title": "Determinism", "level": "Advanced", "tags": ["Replay decisions against recorded observations", "Production"], "prerequisites": "State machines, ordered events and replay", "related": ["lg-durable", "mem-state", "agent-decisions"], "sources": {"Temporal · Workflow definition": "https://docs.temporal.io/workflow-definition", "LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "Temporal · Activity definition": "https://docs.temporal.io/activity-definition"}, "date": "2027-01-01", "module": "Production"}

## Replay decisions against recorded observations

A workflow resumes after a process restart. During the original run a model selected a reference and a tool returned an availability estimate. Repeating those calls could select a different reference or observe a changed estimate. The restored controller would then explain a different sequence of actions from the one it actually performed.

Deterministic replay means the same workflow version consumes the same ordered history and proposes the same next command. It does not require an external language model to produce identical text twice. Record decisions made outside the deterministic boundary as observations. Keep network reads, clock access, random choices and model sampling behind that boundary.

## Pin behavior as well as data

Changes to branching rules can make an old history incompatible even when the data format is unchanged. Record a policy version when starting the run and preserve the corresponding logic or perform an explicit, tested migration. An old workflow should never silently take a newly introduced side effect on replay.

Use stable ordering for tie breaks. If candidates arrive concurrently, record an accepted order or sort by a durable key before making a choice. A process-local set iteration order is a poor source of business priorities.

```dot
"recorded policy" -> "pure reducer"
"recorded events" -> "pure reducer"
"pure reducer" -> "next command"
"next command" -> "external activity"
"external activity" -> "append observation" -> "recorded events"
```

## Worked example

Two notes have the same score. The first policy prefers the lexicographically smallest ID while the second prefers the largest. A run created under policy one must still select A after the upgrade. The controller rejects a tool observation for an unexpected selection.

## Implementation

Save as `agentprod-determinism.py` and run `python agentprod-determinism.py` with Python 3.11 or newer.

```python
import json

def next_command(history):
    if not history:
        return ("start",)
    kind, version = history[0]
    if kind != "policy" or version not in (1, 2):
        raise ValueError("unknown policy")
    command = ("rank",)
    for event, data in history[1:]:
        if event == "scores" and command == ("rank",):
            best = max(data.values())
            tied = [k for k in data if data[k] == best]
            key = min(tied) if version == 1 else max(tied)
            command = ("read", key)
        elif event == "note" and command == ("read", data["id"]):
            command = ("finish", data["text"])
        else:
            raise ValueError("inconsistent event")
    return command

history = [["policy",1], ["scores",{"B":7,"A":7}]]
stored = json.dumps(history, sort_keys=True)
assert next_command(history) == next_command(json.loads(stored))
print(next_command(history))
print(next_command([["policy",2], history[1]]))
done = history + [["note", {"id":"A","text":"review arrays"}]]
assert next_command(done) == ("finish", "review arrays")
print(next_command(done))
try:
    next_command(history + [["note", {"id":"B","text":"other"}]])
except ValueError as error:
    print(error)
else:
    raise AssertionError()
```

```text
('read', 'A')
('read', 'B')
('finish', 'review arrays')
inconsistent event
```

## Reading the result

Sorting JSON keys changes insertion order but leaves the old choice unchanged. A deliberately new policy selects B. The controller merely emits a command. An activity runner must record completion durably and reuse the observation on subsequent recovery.

Replay costs grow with the history length and the number of candidates examined. Periodic snapshots can reduce recovery time if each snapshot includes a compatible state schema and an event offset. Protect stored observations as carefully as the original data. A recorded model response can contain personal information even when the command itself is innocuous.

## Interview questions

### Is a fixed random seed sufficient?

It covers only controlled random choices. External APIs, time, scheduling, runtime changes and model revisions can still alter results.

### Why avoid executing the proposed command inside the reducer?

Replay would repeat external effects. A separate executor can identify completed work and reconcile ambiguous outcomes.

### How would you test an upgrade?

Replay representative historical traces under their recorded versions and compare the next commands and final states. Explicitly test any permitted migrations.

## Revision

Persist nondeterministic observations and policy versions. Reconstruct commands with a pure reducer and test historical compatibility.
