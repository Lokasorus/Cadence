{"id": "philosophers", "p": "book", "g": "Operating systems", "title": "Dining philosophers", "level": "Intermediate", "tags": ["Why identical local rules can freeze a system", "Operating systems"], "prerequisites": "Mutual exclusion and circular wait", "related": ["deadlock", "mutex"], "sources": {"Mutex vs Semaphore - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/mutex-vs-semaphore/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Why identical local rules can freeze a system

Five workers sit around a table with one fork between neighbors. Each needs both adjacent forks to eat. A fork stands for an exclusive resource such as a file lock. The problem matters because a program that holds a valid lock while requesting another can still contribute to a global failure.

Number seats from zero. Seat i needs forks i and (i + 1) modulo five. If everyone takes the first fork and waits for the second, each fork has a holder and no holder can advance. No individual lock is broken. The missing property is a consistent order across the collection.

One repair assigns a total order to resources and always acquires the smaller number first. A wait chain would then need strictly increasing fork numbers. A finite cycle cannot increase at every step and return to its start.

```dot
"Seat 0" -> "Seat 1" -> "Seat 2" -> "Seat 3" -> "Seat 4" -> "Seat 0"
```

## Worked example

Compare seat 4 with seat 0. Under the original rule seat 4 takes fork 4 and then requests fork 0. Under ordered acquisition it requests 0 before 4. If seat 0 already holds 0, seat 4 waits without holding 4. Seat 3 can now acquire 4, finish and release 3. Progress can travel back around the table.

## Implementation

Save as `philosophers.py` and run `python philosophers.py` with Python 3.11 or newer.

```python
def check(n,ordered):
    edges = {}
    for seat in range(n):
        a,b = seat,(seat+1)%n
        if ordered:
            a,b = sorted((a,b))
        edges.setdefault(a,set()).add(b)
    def cycle(node,path):
        if node in path:
            return True
        return any(cycle(v,path|{node}) for v in edges.get(node,()))
    return any(cycle(node,set()) for node in edges)

for seats in (3,5,7):
    print(seats,check(seats,False),check(seats,True))
    assert check(seats,False) and not check(seats,True)
```

```text
3 True False
5 True False
7 True False
```

## Reading the result

Each edge in the code describes a possible acquisition order between forks. The figure shows the corresponding circular wait between seats in the bad execution. The test identifies possible cycles without starting threads that could hang. For these small rings the recursive exploration is adequate. A general lock graph should use visited and active sets for O(vertices + edges) detection instead of repeatedly copying paths.

## Interview questions

### Does ordering permit parallel eating?

Yes. Seats with disjoint fork pairs can still proceed together. A single global mutex would unnecessarily serialize all meals.

### What other rule breaks the cycle?

Admit at most four of the five workers to the acquire phase. In the simple ring at least one fork can complete a pair. The admission permit must be released even after errors.

### Does deadlock freedom imply fairness?

A particular worker might repeatedly lose a race to neighbors. A fair waiter queue or bounded admission delay is needed for a stronger progress guarantee.

## Revision

Draw edges for held-then-requested resources. A strict global order breaks the circular-wait condition without requiring one lock for the whole table.
