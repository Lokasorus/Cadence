{"id": "case-maps", "p": "system", "g": "Case studies", "title": "Google Maps", "level": "Advanced", "tags": ["Route around a closure without mixing map versions", "Case studies"], "prerequisites": "Directed graphs, priority queues and caching", "related": ["case-uber", "hld-invalidation", "hld-graph"], "sources": {"Google Maps Platform · Compute Routes": "https://developers.google.com/maps/documentation/routes/overview", "Google Maps Platform · Route optimization overview": "https://developers.google.com/maps/documentation/route-optimization/overview"}, "date": "2027-01-01"}

## Route around a closure without mixing map versions

A commuter asks for the fastest route to campus. A direct road is short but congested. A longer bypass is quicker until maintenance closes a ramp. Choosing the shortest geographic distance or blindly reusing a cached path can send a driver through an unusable edge. A route calculation needs a well-defined graph snapshot and an objective.

The Google Maps Routes API documents route requests and responses. The hypothetical backend below uses a directed graph with nonnegative travel-time weights and a versioned traffic overlay. It explains routing decisions without claiming Google's internal algorithm. Geocoding, satellite imagery and navigation voice instructions are outside scope. All distances and times are synthetic examples.

```dot
"Start" -> "A" [label="2 min"]
"A" -> "Campus" [label="9 min"]
"Start" -> "B" [label="4 min"]
"B" -> "Campus" [label="3 min"]
```

## Build a query snapshot before searching

Store `edge(id,from,to,baseSeconds,accessFlags)` in immutable regional graph builds. A traffic pipeline publishes `overlay(version,edge,seconds,closed)` using validated recent observations. `POST /routes` receives an origin, destination, departure bucket and permitted travel mode. Snap coordinates to eligible road positions. Pin the graph and overlay versions for the query so a mid-search update cannot change the cost of an edge that has already been finalized.

For fixed weights, Dijkstra's algorithm stores the best known cost to each vertex. Always expand the lowest-cost unsettled vertex. Because edge costs are nonnegative, a path discovered later cannot improve an already finalized destination. Relax each permitted outgoing edge by comparing the existing distance with the cost through the current vertex. Remember predecessors to reconstruct the route.

Return edge references, estimated duration and the snapshot version. Cache keys must include mode, restrictions, versions and relevant departure time. An urgent closure may require invalidating previously returned routes and triggering a fresh calculation. Turn restrictions can require representing the incoming edge as part of the search state.

```dot
"Map build" -> "Pinned graph"
"Traffic updates" -> "Versioned overlay"
"Pinned graph" -> "Route search"
"Versioned overlay" -> "Route search"
"Route search" -> "Path and ETA"
"New closure" -> "Recompute affected paths"
```

## Worked example

With edges as drawn, the A route takes 11 minutes and B takes seven. A connector from A to B costing one minute creates a six-minute path through both. Closing B to Campus removes both shortcuts, leaving 11. A route cache keyed only by endpoints would continue returning the old six-minute result.

At 8,000 peak queries/s and 4 KB each, outgoing route payload reaches 32 MB/s. Fifty million directed edges of 48 bytes occupy about 2.4 GB before geometry, indexes and overlays. A new 16-byte overlay record for one million changed edges costs 16 MB per update batch.

## Implementation

Save as `case-maps.py` and run `python case-maps.py` with Python 3.11 or newer.

```python
from heapq import heappop, heappush
from math import inf

roads = {"S": [("A", 2), ("B", 4)], "A": [("T", 9), ("B", 1)],
         "B": [("T", 3)], "T": []}
overlays = {1: {}, 2: {("B", "T"): None}, 3: {("A", "T"): None, ("B", "T"): None}}

def route(start, end, version):
    changes = overlays[version]
    best, parent = {start: 0}, {}
    queue = [(0, start)]
    while queue:
        cost, node = heappop(queue)
        if cost != best[node]:
            continue
        if node == end:
            path = [node]
            while path[-1] != start:
                path.append(parent[path[-1]])
            return cost, list(reversed(path))
        for target, base in roads[node]:
            minutes = changes.get((node, target), base)
            if minutes is None:
                continue
            if minutes < 0:
                raise ValueError("invalid cost")
            candidate = cost + minutes
            if candidate < best.get(target, inf):
                best[target], parent[target] = candidate, node
                heappush(queue, (candidate, target))
    return None

for version in overlays:
    print(version, route("S", "T", version))
assert route("S", "T", 1)[0] == 6
assert route("S", "T", 2)[0] == 11
assert route("S", "T", 3) is None
```

```text
1 (6, ['S', 'A', 'B', 'T'])
2 (11, ['S', 'A', 'T'])
3 None
```

## Reading the result

The first expansion offers B at four minutes. A later improves B to three, leaving an obsolete heap entry that the search skips. The third version returns no path. With duplicate heap entries the implementation costs O((V + E) log(E + 2)) time and O(V + E) auxiliary space in the worst case. Validate all edge weights before publishing a graph.

Large networks benefit from preprocessing, hierarchical search or an admissible A-star heuristic. Observe route latency, unreachable results, closure propagation and ETA error. Protect precise coordinates and minimize route history. Static weights cannot model a road changing speed during a long trip, so time-dependent routing needs its own assumptions.

## Interview questions

### Why keep directed edges for a two-way street?

Travel times, restrictions and closures can differ by direction. Two directed records represent those differences.

### When does straight-line distance help a fastest-path search?

Dividing it by a valid upper bound on travel speed yields a lower bound on remaining time. A heuristic that overestimates can lose optimality.

### How would you update traffic without rebuilding the entire road network?

Publish versioned edge overlays against compatible base maps. Pin one compatible pair per query and retire old versions after readers finish.

## Revision

Choose an objective, pin a graph and overlay, search eligible directed edges and bind cached routes to the assumptions that produced them.
