{"id": "mem-long", "p": "ai", "g": "Agentic AI", "title": "Long term", "level": "Intermediate", "tags": ["Remember a confirmed preference across sessions", "Memory"], "prerequisites": "Data ownership, timestamps and versioned storage", "related": ["mem-short", "ai-privacy", "project-knowledge"], "sources": {"LangChain · Long-term memory": "https://docs.langchain.com/oss/python/langchain/long-term-memory", "LangChain · Memory overview": "https://docs.langchain.com/oss/python/concepts/memory", "NIST · Privacy Framework": "https://www.nist.gov/privacy-framework"}, "date": "2027-01-01", "module": "Memory"}

## Remember a confirmed preference across sessions

A learner prefers short examples in Python. Repeating that preference at the start of every new chat is tedious. Remembering a permanent preference from a single remark can also be wrong. A user might request Java for today's interview while preferring Python for everyday practice.

Long-term memory is information available across interactions that would otherwise be independent. Decide what information is worth keeping, who confirmed it and where it applies. A stable language preference can be useful across tutoring threads. A temporary instruction about one exercise belongs in that thread. An explicit request for the current answer should take priority over an older default.

## Give a memory a lifecycle

A record needs an owner, purpose, key, value and revision. It may also have a review or expiry time. A newer correction should supersede the previous value. When a learner deletes a preference, an old synchronized update should not recreate it. Keep minimal ordering information for the replay window while removing the deleted value from active use.

A conversational model can suggest a candidate preference, but the application decides when it becomes durable. This example stores only a learner-confirmed programming language for tutoring. It never infers personal traits from conversation history.

```dot
"Candidate preference" -> "Confirm scope"
"Confirm scope" -> "Versioned record"
"Versioned record" -> "Check owner and expiry"
"Check owner and expiry" -> "Apply default"
"Current request" -> "Override for this turn"
"Versioned record" -> "Delete value"
```

## Worked example

Save a confirmed Python preference for learner A with a lifetime measured in simulated days. A new chat should inherit it. An explicit Java request overrides it once. Then delete the preference, replay an old update and test expiry for another user. The storage object is shared across simulated sessions.

## Implementation

Save as `mem-long.py` and run `python mem-long.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Record:
    revision: int
    value: str | None
    until: int

class Preferences:
    def __init__(self):
        self.rows = {}

    def write(self, owner, value, revision, until, confirmed):
        if confirmed is not True:
            return "needs confirmation"
        if value not in {"Python", "Java", "C++", None}:
            raise ValueError("unknown choice")
        key = (owner, "tutor", "language")
        old = self.rows.get(key)
        if old and revision <= old.revision:
            return "old update"
        self.rows[key] = Record(revision, value, until)
        return "stored"

    def resolve(self, owner, day, current=None):
        if current is not None:
            return current
        row = self.rows.get((owner, "tutor", "language"))
        if row and row.value and day < row.until:
            return row.value
        return "Ask learner"

prefs = Preferences()
print(prefs.write("A", "Python", 1, 30, False))
assert prefs.write("A", "Python", 1, 30, True) == "stored"
print(prefs.resolve("A", 4))
print(prefs.resolve("A", 4, "Java"))
assert prefs.resolve("A", 5) == "Python"
assert prefs.resolve("B", 5) == "Ask learner"
prefs.write("A", None, 2, 5, True)
print(prefs.write("A", "Python", 1, 30, True))
print(prefs.resolve("A", 6))
prefs.write("B", "C++", 1, 7, True)
assert prefs.resolve("B", 7) == "Ask learner"
```

```text
needs confirmation
Python
Java
old update
Ask learner
```

## Reading the result

The first proposal remains outside storage. Confirming it creates revision one. The temporary Java choice does not update that revision. Deletion replaces the active value with an empty revision-two marker. An old revision-one event is ignored. Expiry prevents a stored default from being applied after its intended lifetime.

The in-memory dictionary models scope across chats within one process. A durable service needs persistent records, access checks, synchronized revisions and a policy for physical deletion. An expired row is still present until a cleanup job removes or redacts it. Remove dependent caches and retrieval entries too.

## Decide when to retrieve

A preference should enter context only when relevant to the task. The programming language default helps a code exercise but contributes little to a calendar query. Overretrieval exposes unnecessary information and consumes tokens. Track how often remembered defaults are accepted, overridden or corrected. Provide a direct way to inspect and change them.

## Interview questions

### Why avoid writing every temporary instruction to long-term memory?

The current exercise may have special constraints. Persisting those constraints can cause surprising behavior in unrelated future chats.

### How should two devices resolve simultaneous edits?

Let a trusted store serialize updates or check the expected revision. Surface conflicts when neither edit can safely supersede the other.

### What evidence demonstrates that forgetting works?

After deletion, test fresh sessions, cached responses, search indexes and a replayed older update. Verify the active value stays absent throughout the supported lifecycle.

## Revision

Store only useful confirmed defaults with a clear owner and scope. Prefer the current request, support correction and deletion, and distinguish logical expiry from physical cleanup.
