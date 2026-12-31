{"id": "banker", "p": "book", "g": "Operating systems", "title": "Banker's algorithm", "level": "Advanced", "tags": ["Testing whether a grant leaves a safe completion order", "Operating systems"], "prerequisites": "Deadlock conditions and vector arithmetic", "related": ["deadlock", "semaphores"], "sources": {"Banker's Algorithm - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/bankers-algorithm-in-operating-system-2/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Testing whether a grant leaves a safe completion order

A resource manager has printers and scanners. A request can fit the current free pool yet leave every worker waiting for a second device. Banker's algorithm asks a stronger question. If each client eventually asks for its full declared maximum, is there an order in which everyone can finish?

Maintain Available, Allocation and Maximum. Subtract each allocation from its maximum to get remaining Need. Start Work as a copy of Available. Find an unfinished process whose need fits Work in every coordinate. Pretend it borrows that need, completes and returns everything. The net increase in Work is exactly its previous allocation. Adding the maximum without subtracting the loan would invent resources.

A safe sequence proves one path to completion under the assumptions. An unsafe state lacks that guarantee. Deadlock need not already exist because some clients may request less.

```dot
"Request fits claim and supply" -> "Tentative allocation" -> "Find finishable process"
"Find finishable process" -> "Return its allocation" -> "Find finishable process"
"Find finishable process" -> {"All finished · grant" "No progress · defer"}
```

## Worked example

Free supply is (1,1). A holds (1,0) and needs (1,1). B holds (0,1) and needs (2,0). C holds (1,1) and needs (0,2). A can finish first, increasing work to (2,1). B then finishes and releases a scanner. C can now finish. If B receives one extra printer first, work becomes (0,1). A and B need a printer and C needs two scanners. Nobody qualifies.

## Implementation

Save as `banker.py` and run `python banker.py` with Python 3.11 or newer.

```python
def safe(free,held,maximum):
    work = list(free)
    order = []
    todo = list(held)
    while todo:
        for p in todo:
            need = [m-a for m,a in zip(maximum[p],held[p])]
            if all(0 <= n <= w for n,w in zip(need,work)):
                work = [w+a for w,a in zip(work,held[p])]
                order.append(p)
                todo.remove(p)
                break
        else:
            return None
    return order

held = {"A":(1,0),"B":(0,1),"C":(1,1)}
maximum = {"A":(2,1),"B":(2,1),"C":(1,3)}
before = safe((1,1),held,maximum)
after = safe((0,1),dict(held,B=(1,1)),maximum)
print(before,after)
assert before == ["A","B","C"] and after is None
```

```text
['A', 'B', 'C'] None
```

## Reading the result

The example uses validated, equal-length resource vectors. A general admission routine must also reject negative requests, excessive claims and requests exceeding available resources. Perform the tentative check on a consistent snapshot and commit only if it remains current. Scanning up to n rows on each of n passes over m coordinates costs O(n²m).

## A second case · Deadlock and safe allocation

A deadlock ties up resources because each participant waits for another to release something. The banker’s safety test simulates completion using declared maximum claims. Find a job whose remaining demand fits the free pool, let it finish, return its allocation and repeat until all finish or none qualifies.

A and B each hold one unit and need two and three more respectively. With two free units, give both to A. It returns those two plus the one it already held, so three are available for B. After B completes, all four are free. Starting with one free unit gives no guaranteed order.

An unsafe state means completion cannot be guaranteed under maximum demands. Actual jobs might still finish if they request less.

## Interview questions

### Can choosing the wrong qualifying client spoil a safe order?

Completion only increases available work. A client that could have finished before the choice remains feasible afterwards.

### Why not enforce this for every lock?

General programs often cannot declare their future maximum resource needs. The cost of global admission and conservative blocking may outweigh the benefits.

### When should a deferred request be reconsidered?

Resource releases or changed claims can change feasibility. Recheck under synchronization and use an explicit fairness rule for repeatedly deferred requests.

## Revision

Check claims and availability, simulate the grant, then look for a full completion order. Release the old allocation into Work exactly once.
