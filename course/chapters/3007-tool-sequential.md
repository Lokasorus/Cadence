{"id": "tool-sequential", "p": "ai", "g": "Agentic AI", "title": "Sequential calls", "level": "Intermediate", "tags": ["Pass the result of one call into the next", "Tools"], "prerequisites": "Function results, identifiers and data dependencies", "related": ["parallel-tools", "tool-execution", "agent-workflows"], "sources": {"LangGraph · Workflows and agents": "https://docs.langchain.com/oss/python/langgraph/workflows-agents", "OpenAI · Function calling": "https://platform.openai.com/docs/guides/function-calling", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api"}, "date": "2027-01-01", "module": "Tools"}

## Pass the result of one call into the next

A learner asks for the notes attached to “Trees”. The title exists in two courses. The note service needs a lesson identifier and revision, while the learner knows only a title. The assistant must resolve the title, disambiguate it within a selected course and then request notes for that exact result.

The calls are sequential because the output of the first is a required input to the second. Starting both operations together would require guessing the identifier. An apparent latency improvement could therefore return a note from the wrong lesson. Make the dependency a typed value so the second handler can use the result without asking a model to copy it from prose.

## Decide when to stop the chain

A successful lookup can return zero, one or several candidates. Zero means there is no match in the current scope. Multiple candidates require a choice or additional evidence. Only a unique candidate provides the input required by the note service. Keeping these cases distinct makes failures understandable and prevents an arbitrary first result from becoming a hidden decision.

Another complication is a revision change between calls. Passing only the lesson ID leaves the second reader unaware of which revision the user selected. Carry both values, and have the note reader verify them against its current view. A stale result should lead to a fresh lookup or a clear message.

```dot
"Title and course" -> "Resolve lesson"
"Resolve lesson" -> "Ask for course"
"Resolve lesson" -> "Unique ID and revision"
"Unique ID and revision" -> "Read matching notes"
"Read matching notes" -> "Display or refresh"
```

## Worked example

Two courses each contain a lesson titled Trees. Each lesson has a different note. Request the topic once without a course and once with a course. Then simulate a revision between the two calls. Track the actual number of note reads to prove the ambiguous request stopped early.

## Implementation

Save as `tool-sequential.py` and run `python tool-sequential.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Lesson:
    key: str
    course: str
    title: str
    revision: int

rows = [Lesson("A1", "DSA", "Trees", 3), Lesson("B7", "ML", "Trees", 2)]
notes = {"A1": (3, "Review traversals"), "B7": (2, "Review split criteria")}
reads = []

def resolve(title, course):
    return [r for r in rows if r.title.casefold() == title.casefold()
            and (course is None or r.course == course)]

def fetch(lesson):
    reads.append((lesson.key, lesson.revision))
    stored = notes.get(lesson.key)
    if stored is None:
        return "No note"
    revision, text = stored
    if revision != lesson.revision:
        return "Refresh selection"
    return text

def answer(title, course=None):
    candidates = resolve(title, course)
    if not candidates:
        return "No lesson"
    if len(candidates) != 1:
        return "Choose a course"
    return fetch(candidates[0])

print(answer("trees"))
assert reads == []
print(answer("Trees", "DSA"))
print(answer("Trees", "ML"))
notes["A1"] = (4, "Review heaps")
print(answer("trees", "DSA"))
assert answer("Graphs") == "No lesson"
assert reads == [("A1", 3), ("B7", 2), ("A1", 3)]
```

```text
Choose a course
Review traversals
Review split criteria
Refresh selection
```

## Reading the result

The title-only lookup returns two candidates. No note read occurs until a course resolves the ambiguity. The DSA and ML results use different identifiers. When the note service moves to revision four, the old catalog result still requests revision three. The response asks for a refresh and never displays the revision-four text as if it belonged to the selected revision.

The fixture uses one reader's private collection. In production, each handler also checks access using trusted context. A stable ID identifies the record but carries no permission. If stored notes are independent of revisions, make the association rule explicit and show the version to which an older annotation refers.

## Account for latency

The successful path pays the lookup latency plus the read latency. A controller can pass the validated object directly between operations when the next call is known. A separate model turn is useful only when the application needs interpretation or a choice. If the same chain dominates traffic, a combined backend query can reduce network trips and make a consistent snapshot easier to obtain.

## Interview questions

### When can two tool calls run in parallel?

Their inputs must already be available and their effects must be compatible. Two independent reads may overlap, but a lookup and a read that needs its result cannot.

### What if the second call fails transiently?

Retry the read within the remaining deadline if the selected reference is still valid. Re-resolve the lesson if the service reports a revision mismatch.

### Why keep the candidate count?

It distinguishes no match from unresolved ambiguity and lets the assistant request the smallest useful clarification.

## Revision

Make dependencies explicit in the data passed between tools. Stop on ambiguity, preserve identity and revision, and avoid unnecessary model turns in deterministic chains.
