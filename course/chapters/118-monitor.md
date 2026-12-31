{"id": "monitor", "p": "book", "g": "Operating systems", "title": "Monitors", "level": "Intermediate", "tags": ["Waiting for state to become true", "Operating systems"], "prerequisites": "Mutexes and predicates", "related": ["mutex", "producer"], "sources": {"threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html", "Producer Consumer Problem in C - GeeksforGeeks": "https://www.geeksforgeeks.org/c/producer-consumer-problem-in-c/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Waiting for state to become true

A student waits for the next revision of a shared note. Polling wastes work. Sleeping for a fixed time guesses when the editor will finish. A monitor packages shared state with operations that acquire the same lock. Its condition variable lets a caller sleep while a predicate about that state is false.

Checking the predicate and going to sleep must be coordinated with the writer. A condition wait releases the associated lock as it begins waiting and reacquires it before returning. The publisher can therefore enter, change the revision and notify observers. A notified thread still has to regain the lock. Another thread can change the state again first.

The revision number carries the fact that publication happened. A notification alone carries no durable history. This is why a reader arriving after publication can still return immediately.

```dot
"Acquire lock" -> "Revision newer?"
"Revision newer?" -> "Return snapshot"
"Revision newer?" -> "Wait and release lock"
"Publisher updates" -> "Notify waiters" -> "Reacquire lock" -> "Revision newer?"
"Wait and release lock" -> "Reacquire lock"
```

## Worked example

A reader knows revision 0. Publish revision 1. If the reader arrives first it waits. If it arrives second the predicate already holds. Both orders must produce the same pair of revision and text. A subsequent request for something newer than 1 with no waiting budget must return no result.

## Implementation

Save as `monitor.py` and run `python monitor.py` with Python 3.11 or newer.

```python
from threading import Condition
from concurrent.futures import ThreadPoolExecutor

class Note:
    def __init__(self):
        self.cv = Condition()
        self.version, self.text = 0, ""
    def publish(self,text):
        with self.cv:
            self.text = text
            self.version += 1
            self.cv.notify_all()
    def newer(self,last,timeout):
        with self.cv:
            if self.cv.wait_for(lambda:self.version > last,timeout):
                return self.version,self.text
            return None

note = Note()
with ThreadPoolExecutor(1) as pool:
    pending = pool.submit(note.newer,0,3)
    note.publish("draft")
    assert pending.result() == (1,"draft")
print(note.newer(0,0))
assert note.newer(1,0) is None
```

```text
(1, 'draft')
```

## Reading the result

Both fields are read under one lock, so version and text describe the same publication. The string is immutable. Returning a mutable object that the publisher later edits would weaken the snapshot guarantee. Waking all observers may cost O(waiters) in wake-up work but is appropriate when every observer can use the new version.

## Interview questions

### Why use a predicate loop?

A wake-up only says that something may have changed. The state must be checked under the lock after reacquisition. Python's wait_for performs that loop.

### Can the code skip intermediate revisions?

Yes. A slow observer may see revision 3 directly after 1. If every edit matters, store a sequence of changes and track each reader's offset.

### What breaks if the reader holds an unrelated lock while waiting?

The condition releases only its associated lock. A publisher needing the unrelated lock may be unable to make the predicate true.

## Revision

Keep the state, predicate and updates under one lock. Use notification to request another check and a stored version to preserve progress.
