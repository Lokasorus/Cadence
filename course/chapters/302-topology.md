{"id": "topology", "p": "book", "g": "Networks", "title": "Topologies", "level": "Beginner", "tags": ["Which connections survive a failure?", "Networks"], "prerequisites": "Links and network nodes", "related": ["net-basics", "lan-switching"], "sources": {"Network Topology - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/types-of-network-topology/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Which connections survive a failure?

A campus has four buildings. A star connects each building to a central switch. A ring connects neighbors in a cycle. A full mesh directly connects every pair. A tree aggregates branches through parent links. A shared bus uses one common medium and can couple failures across many endpoints.

Physical topology describes wires and radios. Logical topology describes which paths the network actually permits. A redundant physical link might be idle until a failure triggers reconvergence. Conversely, several logical paths may depend on the same buried conduit and fail together.

|Topology|Link count under stated assumptions|Failure to examine|
|---|---|---|
|Star with n leaves and one hub|n|Hub loss|
|Ring of n nodes, n at least 3|n|Two cuts|
|Full mesh of n nodes|n(n−1)/2|Common power or control plane|

```dot
"North" -> "East" -> "South" -> "West" -> "North" [dir=none]
```

## Worked example

Cut the North-East link. Traffic can still travel the long way around the ring. Now cut South-West as well. North and West form one component while East and South form another. A direct neighbor count alone cannot prove end-to-end reachability.

## Implementation

Save as `topology.py` and run `python topology.py` with Python 3.11 or newer.

```python
from collections import defaultdict

def reachable(edges,start):
    graph = defaultdict(list)
    for a,b in edges:
        graph[a].append(b)
        graph[b].append(a)
    seen,stack = {start},[start]
    while stack:
        for node in graph[stack.pop()]:
            if node not in seen:
                seen.add(node)
                stack.append(node)
    return sorted(seen)

ring = [("N","E"),("E","S"),("S","W"),("W","N")]
print(reachable(ring[1:],"N"))
print(reachable([ring[1],ring[3]],"N"))
assert len(reachable(ring[1:],"N"))==4
assert reachable([],"N")==["N"]
```

```text
['E', 'N', 'S', 'W']
['N', 'W']
```

## Reading the result

The routine builds an undirected graph from an invented fixture. Each vertex is expanded once and each edge examined twice. Time and storage are O(V + E). Reachability gives a necessary condition for service. The remaining path may have inadequate capacity or a policy preventing actual forwarding.

## Interview questions

### Why divide the mesh link count by two?

Each endpoint sees n−1 neighbors. Counting from both endpoints counts each undirected link twice.

### Can a star tolerate an individual leaf cable failure?

Other leaves remain connected through the center. A failure at the shared center affects every leaf unless there is a separate redundant path.

### How would you justify extra links?

Identify the failure domains they bypass, measure traffic on surviving links and account for convergence time. A parallel cable sharing the same conduit may add capacity without protecting against excavation.

## Revision

Draw the physical graph, identify shared dependencies, remove a component and test both reachability and remaining capacity.
