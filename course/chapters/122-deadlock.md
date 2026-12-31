{"id": "deadlock", "p": "book", "g": "Operating systems", "title": "Deadlocks", "level": "Intermediate", "tags": ["Finding a cycle in a frozen service", "Operating systems"], "prerequisites": "Blocking, locks and wait graphs", "related": ["banker", "philosophers"], "sources": {"Banker's Algorithm - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/bankers-algorithm-in-operating-system-2/", "Mutex vs Semaphore - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/mutex-vs-semaphore/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Finding a cycle in a frozen service

An editor locks a document then requests the search index. A background indexer holds the index and needs the document. Neither can return from its lock call to release what it already owns. CPU usage may be low even though requests keep accumulating.

Four conditions are necessary for classical resource deadlock. A resource is exclusive, a participant holds one while waiting for another, ownership cannot be forcibly reclaimed safely, and a circular wait exists. Prevention breaks one condition by design. Avoidance evaluates requests against future claims. Detection allows a bad state to arise and then identifies participants for recovery.

With one owner per lock and each task blocked on one required lock, draw an edge from the waiter to the owner. A directed cycle proves deadlock under those assumptions. A task leading into the cycle is affected without necessarily being a participant.

```dot
"Autosave" -> "Editor" -> "Indexer" -> "Editor"
"Preview" -> "Renderer"
```

## Worked example

Autosave waits for Editor. Editor waits for Indexer. Indexer waits for Editor. Preview waits for Renderer, who is still running. Walking from Autosave repeats Editor. Only the segment from the first Editor occurrence through Indexer is the cycle. Killing Autosave alone would leave the cause untouched.

## Implementation

Save as `deadlock.py` and run `python deadlock.py` with Python 3.11 or newer.

```python
def cycles(wait):
    finished, groups = set(), []
    for start in wait:
        path, seen = [], {}
        node = start
        while node in wait and node not in finished:
            if node in seen:
                groups.append(path[seen[node]:])
                break
            seen[node] = len(path)
            path.append(node)
            node = wait[node]
        finished.update(path)
    return groups

wait = {"Autosave":"Editor","Editor":"Indexer",
        "Indexer":"Editor","Preview":"Renderer"}
print(cycles(wait))
assert cycles(wait) == [["Editor","Indexer"]]
del wait["Indexer"]
assert cycles(wait) == []
```

```text
[['Editor', 'Indexer']]
```

## Reading the result

The current path distinguishes a repeated node from a previously completed walk. Finished nodes avoid redundant traversal. With one outgoing edge per waiter, expected time and memory are O(tasks). Removing an edge represents a completed recovery action. A real service must safely release resources and repair partial work, often by rolling back a transaction.

## Interview questions

### What changes with several interchangeable copies of a resource?

A task outside the cycle may release a usable copy. A simple cycle may then be insufficient evidence. Track available quantities, assigned resources and outstanding requests.

### Why is a timeout inconclusive?

A long legitimate operation can exceed the same threshold. Use timeouts to bound waiting and collect evidence, then inspect ownership before diagnosing a deadlock.

### Can automatic retries cause another failure?

If both participants repeatedly back off and retry in sync they can remain active without making progress. Ordered acquisition or randomized delay with bounded retries can help.

## Revision

Identify the holders and the blocked requests. Recover a participant in the cycle and verify that the underlying state can safely be rolled back.
