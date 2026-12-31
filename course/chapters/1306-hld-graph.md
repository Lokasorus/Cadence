{"id": "hld-graph", "p": "system", "g": "Databases", "title": "Graph", "level": "Intermediate", "tags": ["Trace a course's prerequisites without counting shared work twice", "Databases"], "prerequisites": "Sets, directed graphs and traversal", "related": ["hld-relational", "structures"], "sources": {"Graph database concepts - Getting Started": "https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/", "Understand Data Models - Azure Architecture Center | Microsoft Learn": "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview"}, "date": "2026-12-31"}

## Trace a course's prerequisites without counting shared work twice

A planning app shows which courses a student must complete before taking Distributed Systems. That course requires both Databases and Networks. Both depend on Programming. A tree expansion displays Programming twice, which is helpful when explaining each path but wrong when counting how many courses remain. A graph preserves one identity for each course and several relationships to it.

Represent each course as a node and a REQUIRES edge from a course to its prerequisite. A one-hop query gives direct requirements. Repeated traversal discovers indirect requirements. A graph database can store nodes, relationships and their properties directly. A relational edge table can also answer these queries with indexes and recursive operations. Compare the depth and frequency of traversals against write and operational costs.

```dot
"Distributed Systems" -> {"Databases" "Networks"}
"Databases" -> "Programming copy A"
"Networks" -> "Programming copy B"
```

## Distinguish revisiting from a cycle

Use `course(id,title)` and `requires(course,prerequisite)` with unique directed pairs. `GET /courses/{id}/plan` expands dependencies and filters completed courses for the authorized student. `PUT /courses/{id}/requires/{other}` is restricted to curriculum editors. Reject the change if the proposed prerequisite already reaches the course. Concurrent edits must be validated against a consistent graph revision. Two individually safe edges can form a cycle together.

During depth-first traversal, mark a node active while exploring its prerequisites and finished after all of them have been processed. Reaching a finished node is safe. Reaching an active node means the current path leads back to itself. Append each course on exit to place all prerequisites before the courses that need them. This is a valid order, not necessarily the shortest number of semesters.

```dot
"Distributed Systems" -> {"Databases" "Networks"}
"Databases" -> "Programming"
"Networks" -> "Programming"
"Programming" -> "Intro"
```

## Worked example

Start at Distributed Systems. Explore Databases, then Programming, then Intro. Append Intro first. Return through Programming and Databases. Networks now reaches the already finished Programming node and skips it. If Intro is complete, remove it from the displayed plan. Adding a requirement from Intro back to Distributed Systems must fail.

A catalog with 100,000 nodes and 600,000 edges at 48 bytes per edge needs 28.8 MB of raw edge records. At 150 requests/s and 100 visited edges each, expect about 15,000 edge visits/s. Returning 20 entries of 120 bytes per request uses 360 KB/s. Broad high-degree subjects can dominate actual traversal work.

## Implementation

Save as `hld-graph.py` and run `python hld-graph.py` with Python 3.11 or newer.

```python
def plan(graph, target, completed):
    active, finished, order = set(), set(), []
    stack = [(target, False)]
    while stack:
        node, leaving = stack.pop()
        if leaving:
            active.remove(node)
            finished.add(node)
            if node not in completed:
                order.append(node)
            continue
        if node in finished:
            continue
        if node in active:
            raise ValueError("cycle at " + node)
        if node not in graph:
            raise KeyError(node)
        active.add(node)
        stack.append((node, True))
        for child in reversed(graph[node]):
            stack.append((child, False))
    return order

courses = {"Systems":["DB","Networks"], "DB":["Programming"],
           "Networks":["Programming"], "Programming":["Intro"], "Intro":[]}
result = plan(courses, "Systems", {"Intro"})
print(result)
assert result == ["Programming","DB","Networks","Systems"]
trial = dict(courses, Intro=["Systems"])
try:
    plan(trial, "Systems", set())
except ValueError as exc:
    print(exc)
assert courses["Intro"] == []
```

```text
['Programming', 'DB', 'Networks', 'Systems']
cycle at Systems
```

## Reading the result

The stack pushes an exit marker before the children. Reversing the child list preserves the input order under last-in-first-out processing. The planner includes the requested target if still unfinished. It traverses even through completed nodes because this policy audits all required credits. A curriculum granting exemptions might instead stop at completed nodes.

Over the reachable subgraph, traversal takes O(V+E) time with expected constant set operations. The explicit stack can hold O(V+E) entries because adjacent edges are scheduled before being explored. Limit visited edges and report an incomplete result explicitly if a request exceeds budget. Publish validated graph snapshots, retain the previous revision for rollback and cache generic prerequisite closures by curriculum version. Apply private completion data only after authorization.

## Interview questions

### Why does one visited set fail as a cycle detector?

An edge into an already completed subtree is common in a valid graph. A cycle requires a path back into the active ancestry. The two states distinguish those cases.

### How would you recommend courses that can be taken now?

For each unfinished course check whether all direct prerequisites are complete. A reverse index from prerequisite to dependent courses lets you update eligibility when a new credit arrives.

### Could you precompute all prerequisites?

Yes, if the graph changes rarely. Materialized reachability can approach quadratic storage. An edge change can invalidate many ancestors. Compare that maintenance cost with bounded on-demand traversal and versioned caching.

## Revision

Choose the edge direction explicitly. Preserve one identity for shared nodes, use active ancestry for cycles and append on exit for prerequisite-first ordering.
