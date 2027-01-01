{"id": "mem-summary", "p": "ai", "g": "Agentic AI", "title": "Summarization", "level": "Intermediate", "tags": ["Compress older turns without reviving a corrected fact", "Memory"], "prerequisites": "Conversation history, source references and compression", "related": ["mem-history", "mem-working", "prompt-context"], "sources": {"LangChain · Short-term memory": "https://docs.langchain.com/oss/python/langchain/short-term-memory", "Anthropic · Effective context engineering": "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Liu et al. · Lost in the Middle": "https://arxiv.org/abs/2307.03172", "Maynez et al. · Faithfulness and factuality in abstractive summarization": "https://arxiv.org/abs/2005.00661"}, "date": "2027-01-01", "module": "Memory"}

## Compress older turns without reviving a corrected fact

A learner originally asked for a sixty-minute study plan. Ten messages later they corrected the available time to twenty minutes. A long conversation can contain both values many times. A summary that chooses the most frequently mentioned number may preserve the wrong constraint and cause every later plan to fail.

Summarization converts older context into a smaller representation. It is a lossy operation. Decide which details must survive and which can be condensed. Goals, explicit corrections, restrictions and unresolved questions deserve special treatment. A field that controls an action should keep a reference to the turn that established it.

## Maintain a summary and a recent suffix

Choose a boundary in the history. Store a summary through that boundary and keep more recent turns in their original form. When the boundary advances, fold only the newly covered turns into the summary. Include a sequence marker so that a turn cannot be accidentally applied twice or skipped.

The exercise uses a deterministic reducer for explicit updates. A model could summarize open-ended discussion separately. Preserve structured facts outside that free-form summary whenever exact values matter. A later correction should be applied after the older summary, and a removed field should stay absent.

```dot
"Earlier turns" -> "Summarize through revision"
"Summarize through revision" -> "Facts with sources"
"Recent turns" -> "Apply corrections"
"Facts with sources" -> "Apply corrections"
"Apply corrections" -> "Current context"
"Current context" -> "Compare with full replay"
```

## Worked example

Four structured turns set a goal, set a duration, correct the duration and clear a secondary preference. A fifth adds an unresolved question. Build a summary through turn two. Advance its boundary through turn four and verify that combining the summary with the suffix gives the same state as processing the entire transcript.

## Implementation

Save as `mem-summary.py` and run `python mem-summary.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Turn:
    seq: int
    changes: tuple

turns = [
    Turn(1, (("topic", "graphs"), ("style", "diagram"))),
    Turn(2, (("minutes", 60),)),
    Turn(3, (("minutes", 20),)),
    Turn(4, (("style", None),)),
    Turn(5, (("open", "Which example?"),))
]

def fold(summary, updates):
    cursor, previous = summary
    current = dict(previous)
    for turn in updates:
        if turn.seq != cursor + 1:
            raise ValueError("history gap or overlap")
        for key, value in turn.changes:
            if value is None:
                current.pop(key, None)
            else:
                current[key] = (value, turn.seq)
        cursor = turn.seq
    return cursor, current

empty = (0, {})
first = fold(empty, turns[:2])
second = fold(first, turns[2:4])
final = fold(second, turns[4:])
print(first)
print(second)
print(final)
assert final == fold(empty, turns)
assert final[1]["minutes"] == (20, 3)
assert "style" not in final[1]
try:
    fold(first, turns[3:])
except ValueError as error:
    print(error)
```

```text
(2, {'topic': ('graphs', 1), 'style': ('diagram', 1), 'minutes': (60, 2)})
(4, {'topic': ('graphs', 1), 'minutes': (20, 3)})
(5, {'topic': ('graphs', 1), 'minutes': (20, 3), 'open': ('Which example?', 5)})
history gap or overlap
```

## Reading the result

The first summary contains sixty minutes from turn two. The second contains twenty minutes from turn three and no style preference. The final suffix adds the open question without reintroducing the style. The last test skips turn three, and the sequence check stops the update before a stale time limit can survive silently.

The reducer stores one source reference per active field. It uses memory proportional to active fields rather than all earlier turns. It can be updated in time proportional to the new changes plus copying the current state. Older summaries must be invalidated when a covered turn is edited or removed. A sequence cursor alone cannot detect an in-place edit to an earlier revision.

## Evaluate generative summaries

Construct a reference set with numerical corrections, explicit negations, late changes and unresolved questions. Measure preservation of required facts, unsupported additions and downstream decision accuracy. A high compression ratio matters little if the summary forgets a restriction. Rebuild periodically from permitted original evidence to catch drift in repeatedly summarized prose.

## Interview questions

### When is trimming sufficient?

If the task genuinely depends only on recent exchanges, retaining complete recent turns may be cheaper and more faithful. Summarize when important earlier facts would otherwise fall out of view.

### Why store a source turn alongside a fact?

It lets the application check a correction, display the origin and invalidate dependent memory after an edit or deletion.

### Can this reducer summarize ordinary free text?

It assumes changes have already been extracted into trusted fields. Free-text extraction needs separate evidence checks and a way to express uncertainty.

## Revision

Choose which facts must survive compression. Keep source references, advance a verified boundary and compare summary-based decisions against full replay.
