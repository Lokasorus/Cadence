{"id": "rag-graph", "p": "ai", "g": "Generative AI", "title": "Graph RAG", "level": "Advanced", "tags": ["Follow relationships across documents without losing the supporting passages", "RAG"], "prerequisites": "Graph traversal, retrieval and source citation", "related": ["rag-advanced", "rag-citations", "vec-semantic"], "sources": {"Edge et al. · From local to global with graph RAG": "https://arxiv.org/abs/2404.16130", "Gao et al. · Retrieval-augmented generation for large language models": "https://arxiv.org/abs/2312.10997"}, "date": "2027-01-01", "module": "RAG"}

## Follow relationships across documents without losing the supporting passages

Which lab uses the simulator maintained by the robotics club? One inventory page links Lab A to a simulator. A club handbook names the maintainer. Neither document alone contains the full answer. A graph can represent each relationship explicitly, allowing the retriever to connect the two pieces and recover their source passages.

## Construct a graph with provenance

Use stable entity IDs for labs, tools and groups. Store directed labeled edges such as uses and maintained by. Attach the source revision, supporting span, validity period and access information to each edge. Entity resolution matters. Treating two projects with the same short name as one node can create a convincing but entirely false path.

Graph-based RAG covers several designs. A local question can be handled by traversing a small neighborhood around an identified entity. Broader questions such as which issues recur across departments may need community detection, summaries of related entities and synthesis across several communities. A global summary can improve overview retrieval but can omit rare details. Retain links to the underlying evidence.

## Traverse a relation pattern

A path is meaningful only if the edge labels and directions implement the requested relation. A club that uses the simulator is not necessarily its maintainer. Constrain each hop and filter eligibility before traversing it. Bound depth, fan-out and repeated visits. The number of candidate paths can grow rapidly even for a graph with few distinct nodes.

```dot
"Lab A" -> "Sim 7" [label="uses"]
"Lab B" -> "Sim 9" [label="uses"]
"Sim 7" -> "Robotics" [label="maintained by"]
"Sim 9" -> "Design" [label="maintained by"]
"Robotics" -> "Sim 9" [label="uses"]
```

## Worked example

Create four relevant edges and a distracting relationship in the opposite direction. Search backward from Robotics through maintained-by and then uses. Collect the exact reference for each hop. Repeat with one required source removed from the visible set. The correct behavior is to report no supported path, even though both endpoint names remain in the graph.

## Implementation

Save as `rag-graph.py` and run `python rag-graph.py` with Python 3.11 or newer.

```python
from collections import defaultdict

edges = [
    ("Lab A", "uses", "Sim 7", "inventory@2/1"),
    ("Lab B", "uses", "Sim 9", "inventory@2/2"),
    ("Sim 7", "maintained by", "Robotics", "club@3/5"),
    ("Sim 9", "maintained by", "Design", "club@3/8"),
    ("Robotics", "uses", "Sim 9", "club@3/9")]

def labs(group, permitted):
    incoming = defaultdict(list)
    for src, relation, dst, citation in edges:
        if citation in permitted:
            incoming[dst, relation].append((src, citation))
    answers = []
    for tool, owner_ref in incoming[group, "maintained by"]:
        for lab, use_ref in incoming[tool, "uses"]:
            if lab.startswith("Lab "):
                answers.append((lab, tool, use_ref, owner_ref))
    return sorted(answers)

visible = {edge[-1] for edge in edges}
print(labs("Robotics", visible))
print(labs("Robotics", visible - {"club@3/5"}))
assert labs("Robotics", visible)[0][0] == "Lab A"
assert len(labs("Design", visible)) == 1
assert labs("Robotics", visible - {"inventory@2/1"}) == []
```

```text
[('Lab A', 'Sim 7', 'inventory@2/1', 'club@3/5')]
[]
```

## Reading the result

The result links Lab A to Sim 7 using one inventory citation and connects Sim 7 to Robotics using a second citation. Robotics also uses Sim 9, but that edge does not satisfy the maintainer relation. Removing either required source breaks the chain. Absence of an authorized path is not proof that the real relationship does not exist.

The code uses a naming convention for lab nodes. A real graph would use typed entity records. Building the adjacency map costs linear work in visible edges. The query then touches matching incident edges and emitted paths. A high-degree group can still cause substantial expansion. Rank candidates using confidence, source quality and relevance, and verify each edge before stating the composed claim.

## Evaluate graph retrieval

Test entity resolution, relation direction, temporal validity and complete-path support separately. Include same-name entities and cases that change one edge. Compare graph retrieval with a simpler multi-query text baseline. For broad questions evaluate whether community summaries cover minority topics and whether their claims can be traced back to underlying passages.

## Interview questions

### Why cite every hop?

A single document may support only one relation. The composed conclusion depends on the whole chain and fails if any necessary edge is unsupported.

### Can a generic shortest-path algorithm answer the question?

It can find a short connection with the wrong relation or direction. Constrain the relation pattern and permitted entity types before comparing path lengths.

### How should a source deletion propagate?

Remove or invalidate edges supported only by that source and refresh derived summaries or caches. Retain an edge only when independent eligible evidence still supports it.

## Revision

Resolve entities, traverse the requested relations under current access rules and retain evidence for each hop. Choose local traversal or global synthesis according to the question.
