{"id": "structures", "p": "book", "g": "Computer architecture", "title": "Data structures and algorithms", "level": "Beginner", "tags": ["Choosing a queue for shortest paths", "Computer architecture"], "prerequisites": "Lists, sets and loops", "related": ["complexity", "routing"], "sources": {"DSA Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dsa/dsa-tutorial-learn-data-structures-and-algorithms/", "collections — Container datatypes — Python 3.15.3 documentation": "https://docs.python.org/3/library/collections.html"}, "date": "2026-12-31"}

## Choosing a queue for shortest paths

A study map connects concepts with unweighted links. Find the fewest links from a starting topic to a target and recover an actual route. The graph stores the relationships. The algorithm determines what order to explore them in. The data structures must support that order efficiently.

Breadth-first search puts discovered vertices in a first-in, first-out queue. Removing from the front processes earlier discoveries before later ones. All vertices at distance one are discovered before expanding distance two. Thus the first discovery of a vertex gives its minimum edge count in an unweighted graph.

A parent dictionary doubles as the visited set. Marking a vertex when it enters the queue prevents several incoming links from inserting duplicate work. Store just one predecessor per vertex and reconstruct the path backward once the destination is reached.

```dot
"Start" -> {"OS" "DBMS"}
"OS" -> "Paging" -> "Storage"
"DBMS" -> "Storage"
"Storage" -> "Start" [label="cycle"]
```

## Worked example

Starting with Start, enqueue OS and DBMS. Expanding OS adds Paging behind DBMS. Expanding DBMS reaches Storage in two steps. The longer chain through Paging cannot overwrite its parent. Following Storage to DBMS to Start and reversing gives the shortest route.

## Implementation

Save as `structures.py` and run `python structures.py` with Python 3.11 or newer.

```python
from collections import deque

def shortest(graph, source, target):
    todo = deque([source])
    parent = {source: None}
    while todo:
        node = todo.popleft()
        if node == target:
            path = []
            while node is not None:
                path.append(node)
                node = parent[node]
            return path[::-1]
        for nxt in graph.get(node, []):
            if nxt not in parent:
                parent[nxt] = node
                todo.append(nxt)
    return []

graph = {"Start":["OS","DBMS"], "OS":["Paging"],
         "DBMS":["Storage"], "Paging":["Storage"], "Storage":["Start"]}
path = shortest(graph,"Start","Storage")
print(path)
assert path == ["Start","DBMS","Storage"]
assert shortest(graph,"OS","OS") == ["OS"]
assert shortest(graph,"Start","Missing") == []
```

```text
['Start', 'DBMS', 'Storage']
```

## Reading the result

Each reachable vertex enters the deque at most once and each outgoing edge is inspected at most once. With expected constant dictionary operations, time is O(V + E) and extra storage is O(V). The example reserves None as a sentinel. A Python list with front removal shifts elements repeatedly, losing the intended queue efficiency.

## Interview questions

### Would a stack produce the same guarantee?

Depth-first exploration can reach a target along a longer path first. It is useful for other tasks such as reachability.

### What if several routes tie?

Neighbor iteration order breaks ties. Sort adjacency lists in advance when a consistent ordering policy matters.

### What if edges carry different travel times?

Fewest edges may no longer minimize cost. Use a method such as Dijkstra's algorithm for nonnegative weights and update distances when a cheaper route is discovered.

## Revision

Match the structure to the operation. FIFO establishes distance order, the parent map prevents revisits and reverse traversal recovers the route.
