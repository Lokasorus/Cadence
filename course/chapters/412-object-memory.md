{"id": "object-memory", "p": "book", "g": "OOP", "title": "Memory and garbage collection", "level": "Intermediate", "tags": ["When unreachable objects still point to each other", "OOP"], "prerequisites": "References, object lifetime and ownership", "related": ["copy-construction", "lifetime"], "sources": {"gc — Garbage Collector interface — Python 3.15.3 documentation": "https://docs.python.org/3/library/gc.html", "3. Data model — Python 3.15.3 documentation": "https://docs.python.org/3/reference/datamodel.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## When unreachable objects still point to each other

A graph editor stores two nodes that link to each other. Closing the document removes the final application reference. The graph is unreachable from the application's roots, yet each node still has an incoming edge. This illustrates why a nonzero reference count alone cannot establish that an object is useful.

Automatic storage duration in C++ gives predictable destruction on normal scope exit. A unique owner can manage a separate dynamic allocation. Shared ownership distributes responsibility across strong references, so a cycle of strong owners may keep itself alive. A weak observer can represent a back edge that should not extend lifetime.

CPython typically combines reference counting with a cyclic garbage collector. Python implementations need not agree on exactly when collection happens. File descriptors, locks and transactions should have explicit lifetime boundaries regardless of how ordinary memory is reclaimed.

```dot
"Document root" -> "Node A" [style=dashed,label="removed on close"]
"Node A" -> "Node B"
"Node B" -> "Node A"
"Weak observer" -> "Node A" [style=dotted,label="does not retain"]
```

## Worked example

Create two ordinary Python objects with mutual strong links. Observe A through a weak reference. As long as either root remains the graph is reachable. After dropping both roots, request a collection and test only whether A survives. A separate control case keeps a root and confirms that reachable objects stay alive.

## Implementation

Save as `object-memory.py` and run `python object-memory.py` with Python 3.11 or newer.

```python
import gc
import weakref

class Node:
    pass

def pair():
    a, b = Node(), Node()
    a.peer, b.peer = b, a
    return a, weakref.ref(a)

root, watch = pair()
gc.collect()
print("while rooted", watch() is not None)
assert watch() is root
del root
gc.collect()
print("after collection", watch() is not None)
assert watch() is None
```

```text
while rooted True
after collection False
```

## Reading the result

Run this fixture in a fresh CPython process. The weak reference can observe without retaining its target. Holding the result of watch() in a variable would accidentally create a new root. Printing the number collected would make the test sensitive to unrelated interpreter objects. An ideal traversal of a graph costs O(vertices + edges). Actual collection cost depends on the runtime and generations inspected. Forcing collections in a hot path can introduce latency.

## Interview questions

### Does del immediately free an object?

It removes a binding. Other owners, cycles and runtime behavior determine when reclamation occurs.

### Can a garbage-collected application leak memory?

A global cache or event listener can retain objects indefinitely. Reachable objects may still be useless to the application.

### How would you model a parent link in an owning C++ tree?

Let parents own children. Use a non-owning parent view with a documented lifetime or a weak pointer when the parent participates in shared ownership.

## Revision

Draw the roots and strong edges. Distinguish reachability, reference counts, resource release and the timing of memory collection.
