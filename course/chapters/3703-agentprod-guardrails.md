{"id": "agentprod-guardrails", "p": "ai", "g": "Agentic AI", "title": "Guardrails", "level": "Advanced", "tags": ["Check proposals and effects at different stages", "Production"], "prerequisites": "Agent actions and validation", "related": ["ai-guardrails", "tool-errors", "agent-action"], "sources": {"OpenAI Agents SDK · Guardrails": "https://openai.github.io/openai-agents-python/guardrails/", "OpenAI · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "python-jsonschema · Schema validation": "https://python-jsonschema.readthedocs.io/en/stable/validate/"}, "date": "2027-01-01", "module": "Production"}

## Check proposals and effects at different stages

A tutoring agent updates a learner's review queue. Its request contains three allowed topics, but the storage adapter reports four inserted rows. Input validation alone cannot detect this discrepancy. A guardrail around the operation needs to examine the proposed change, the effective state and the result.

Define the invariant first. A learner may add at most three distinct topics per operation, all drawn from the assigned syllabus. The adapter must change exactly the requested rows and preserve existing entries. These are deterministic checks that a language model does not need to judge.

## Put checks before irreversible effects

A precondition rejects an invalid proposal before execution. A postcondition verifies what actually happened. A postcondition helps prevent publication only if the operation is still reversible. Use a transaction for local changes or a staged draft for external work. A validator running after a message has already left the system can detect a problem but cannot unsend it.

Checks have failure modes too. When a required policy service is unavailable, hold the action and record a decision code. Reserve advisory warnings for conditions that truly can be ignored without violating a hard requirement.

```dot
"topic proposal" -> "preconditions"
"preconditions" -> "staged update"
"staged update" -> "compare delta"
"compare delta" -> "commit" [label="exact"]
"compare delta" -> "rollback" [label="mismatch"]
```

## Worked example

A local SQLite adapter is given two topics to insert. A test switch simulates an adapter that appends an extra eligible topic. Even though the extra topic is in the syllabus, the transaction must fail because the change exceeds the requested scope. Invalid and duplicate proposals are tested separately.

## Implementation

Save as `agentprod-guardrails.py` and run `python agentprod-guardrails.py` with Python 3.11 or newer.

```python
import sqlite3
from contextlib import closing

allowed = {"trees","graphs","queues","sorting"}

def contents(db):
    return {r[0] for r in db.execute("SELECT topic FROM reviews")}

def enqueue(db, topics, faulty=False):
    if type(topics) is not list or not 1 <= len(topics) <= 3:
        raise ValueError("size")
    if any(type(t) is not str or t not in allowed for t in topics):
        raise ValueError("syllabus")
    requested = set(topics)
    if len(requested) != len(topics):
        raise ValueError("duplicates")
    with db:
        db.execute("BEGIN IMMEDIATE")
        before = contents(db)
        if before & requested:
            raise ValueError("already present")
        rows = topics + (["sorting"] if faulty else [])
        db.executemany("INSERT INTO reviews VALUES(?)", [(t,) for t in rows])
        if contents(db) != before | requested:
            raise RuntimeError("unexpected effect")
    return sorted(requested)

with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE reviews(topic TEXT PRIMARY KEY)")
    print(enqueue(db, ["trees"]))
    for topics, fault in [(["graphs","queues"], True),
                          (["graphs","graphs"], False), (["other"], False)]:
        try:
            enqueue(db, topics, fault)
        except (ValueError, RuntimeError) as error:
            print(error)
        else:
            raise AssertionError()
    assert contents(db) == {"trees"}
    print(sorted(contents(db)))
```

```text
['trees']
unexpected effect
duplicates
syllabus
['trees']
```

## Reading the result

The database context rolls back on the unexpected effect. Reading the queue afterward proves the original row survived and the two intended additions were also withheld. Partial acceptance would need a different policy and explicit feedback to the learner.

Reading the entire table twice costs linear time in the queue size. For large datasets choose an appropriately scoped transaction, constraints and returned row identifiers. A projection of topic names cannot detect changes to other columns or tables. Restrict the adapter's database permissions and verify every field covered by the invariant.

## Interview questions

### Why is an allowed but unrequested topic a violation?

The syllabus defines what is possible. The proposal defines what was authorized for this particular operation.

### Should all guardrails run concurrently with tool execution?

Parallel advisory checks can reduce latency. A required authorization or scope check must complete before an irreversible operation can begin.

### What should the agent tell the user after rollback?

State that no update was committed and give an actionable reason. Avoid suggesting that any of the requested items were added.

## Revision

Specify the invariant, validate the proposal and compare actual effects before committing a reversible change.
