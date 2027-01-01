{"id": "pattern-reflection", "p": "ai", "g": "Agentic AI", "title": "Reflection", "level": "Intermediate", "tags": ["Turn a failed attempt into a specific lesson for the next one", "Patterns"], "prerequisites": "Feedback signals, retrieval and evaluation", "related": ["agent-feedback", "prompt-eval", "agent-observation"], "sources": {"Shinn et al. · Reflexion": "https://arxiv.org/abs/2303.11366", "Madaan et al. · Self-Refine": "https://arxiv.org/abs/2303.17651", "Huang et al. · Limits of self-correction in reasoning": "https://arxiv.org/abs/2310.01798"}, "date": "2027-01-01", "module": "Patterns"}

## Turn a failed attempt into a specific lesson for the next one

An assistant answers a question about a lab deadline using the first sentence that mentions a date. The answer cites the registration deadline instead of the submission deadline. A reviewer flags the mismatch. Sending the same question to the same process again may reproduce the same mistake. A useful reflection identifies what evidence the assistant should look for differently next time.

Reflection is a process of examining a previous attempt and its outcome to produce guidance for a later attempt. A verbal note can become part of the next task context. The model parameters remain unchanged. A more structured application can store a specific decision rule with a scope, trigger, origin and expiry.

## Separate the observation from the lesson

The observation is that the selected line referred to registration. The proposed lesson is to match the requested event before extracting a date. That lesson is broader than memorizing one date and narrower than discarding every registration sentence. A future question may genuinely ask about registration.

An unreliable critic can generate misleading guidance. Use external feedback where possible, test a proposed change on independent examples and keep the original behavior available for comparison. A stored reflection should never override higher-priority requirements or grant new authority to a tool.

```dot
"Initial answer" -> "Compare with evidence"
"Compare with evidence" -> "Diagnose mismatch"
"Diagnose mismatch" -> "Scoped lesson"
"Scoped lesson" -> "Test on another case"
"Test on another case" -> "Retain or discard"
```

## Worked example

Use a controlled document format with one event and date per row. The initial retriever picks the first row. A reviewer supplies the correct event and date for one failure. Generate a reusable rule only if the expected pair actually appears in the evidence. Evaluate the rule on new dates, reordered rows and a missing event.

## Implementation

Save as `pattern-reflection.py` and run `python pattern-reflection.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Lesson:
    task: str
    rule: str
    source: str

def answer(task, event, rows, memory):
    match = any(x.task == task and x.rule == "match event" for x in memory)
    choices = [r for r in rows if not match or r[0] == event]
    return choices[0] if len(choices) == 1 or (choices and not match) else None

def reflect(task, event, predicted, reviewed, rows):
    if reviewed not in rows or reviewed[0] != event:
        return None
    if predicted and predicted[0] != event:
        return Lesson(task, "match event", "review-1")
    return None

task = "lab deadline"
training = [("registration", "May 2"), ("submission", "May 8")]
first = answer(task, "submission", training, [])
lesson = reflect(task, "submission", first, training[1], training)
print(first, lesson.rule)
tests = [
    ("submission", [("registration", "Jun 3"), ("submission", "Jun 6")],
     ("submission", "Jun 6")),
    ("registration", [("submission", "Jul 4"), ("registration", "Jul 1")],
     ("registration", "Jul 1")),
    ("appeals", [("registration", "Aug 1")], None)
]

def score(memory):
    return sum(answer(task, e, rows, memory) == expected for e, rows, expected in tests)

print("before", score([]), "after", score([lesson]))
assert score([lesson]) == 3
assert reflect(task, "submission", first, ("submission", "May 9"), training) is None
assert answer("other", "submission", training, [lesson]) == first
```

```text
('registration', 'May 2') match event
before 0 after 3
```

## Reading the result

The stored rule contains no particular month or day. It improves the fixture by changing which rows are eligible. On the appeals question, the absence of a matching event now produces no answer. A reviewer entry unsupported by the source is discarded. Another task receives the original behavior because the reflection is scoped to lab deadlines.

The critic is a small deterministic function with a known failure class. A model could propose more expressive guidance, but it can also overgeneralize or misdiagnose the error. The three examples establish only that this specific correction handles these cases. Keep a larger untouched evaluation set for release decisions.

## Keep reflection memory useful

Record which task produced a lesson, when it was last validated and which cases improved or regressed. Merge redundant guidance and retire obsolete advice after a source format changes. A long list of unrelated critiques increases prompt cost and can crowd out current evidence.

## Interview questions

### How does reflection differ from saving the correct answer?

A stored answer solves a repeated instance. A useful reflection describes a change in method that can transfer to different dates and documents.

### Can the same model reliably judge all its mistakes?

It may repeat the original misunderstanding. Use a trusted answer, a programmatic check or an independent reviewer where correctness matters.

### When should a proposed lesson be discarded?

Discard guidance that lacks supporting evidence, harms held-out cases, conflicts with the task's limits or belongs to an earlier environment that no longer applies.

## Revision

Derive a narrow improvement from an observed failure. Preserve its origin and scope, verify it on different examples and remove guidance that no longer helps.
