{"id": "hld-graphql", "p": "system", "g": "Communication", "title": "GraphQL", "level": "Intermediate", "tags": ["Resolve a nested course query without one database call per row", "Communication"], "prerequisites": "Typed fields, joins and request-scoped caching", "related": ["hld-rest", "hld-metrics"], "sources": {"Queries | GraphQL": "https://graphql.org/learn/queries/", "Performance | GraphQL": "https://graphql.org/learn/performance/"}, "date": "2026-12-31"}

## Resolve a nested course query without one database call per row

A mobile catalog needs course titles and instructor names. A desktop view also needs biographies. A GraphQL schema describes the fields and relationships a client may request. A query chooses a selection set. The server parses and validates the operation against the schema, then executes field resolvers to obtain values. The result follows the requested shape. A single network request can still produce many database queries.

Model `Course(id,title,teacher)` and `Teacher(id,name)`. Storage uses `course(id,title,teacher_id)` and `teacher(id,name)`. A root query returns three courses. If each nested teacher resolver independently loads its teacher, execution needs one course query and three teacher reads. This is the N+1 problem. Two courses can even repeat the same teacher lookup.

```dot
"courses query" -> {"Course 1" "Course 2" "Course 3"}
"Course 1" -> "Read teacher 7"
"Course 2" -> "Read 7 again"
"Course 3" -> "Read teacher 8"
```

## Move the join to a deliberate boundary

Collect the unique teacher keys and fetch them in a batch. Index the returned rows by ID and attach them in the original course order. A request-scoped loader can do this lazily across resolvers. Here the root resolver eagerly prepares the join to keep the example small. It can over-fetch teachers when the client requests only titles. A database join may be simpler for a relationship that always comes from one database.

Expose the graph through an authenticated endpoint. A mutation to change a title checks editor rights, validates the expected revision, commits the change and refreshes affected caches. GraphQL field selection does not authorize a caller. Apply access checks in the data layer and limit pagination, nesting, aliases and expensive field combinations according to estimated cost.

```dot
"Selected courses" -> "Collect teacher IDs"
"Collect teacher IDs" -> "One batch for 7 and 8"
"One batch for 7 and 8" -> "ID map"
"ID map" -> {"Course 1" "Course 2" "Course 3"}
```

## Worked example

With 200 operations/s and 25 courses per page, naive execution can issue 5,200 storage reads/s. One root and one teacher batch per operation reduce the call count to 400/s under the stated assumptions. The number of rows still matters. At 300 bytes per returned course the response payload is about 1.5 MB/s before the envelope. Storing 100,000 course summaries of that size needs 30 MB.

The program runs the same query through two resolvers using an actual GraphQL executor and local records. It also submits an invalid field and checks that validation prevents an extra storage call.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install graphql-core==3.2.6`.

Save as `hld-graphql.py` and run `python hld-graphql.py` with Python 3.11 or newer.

```python
# dependency graphql-core==3.2.6
from graphql import build_schema, graphql_sync

schema = build_schema("""
type Teacher { name: String! }
type Course { title: String!, teacher: Teacher! }
type Query { courses: [Course!]! }
""")
courses = [("OS",7), ("DB",7), ("AI",8)]
teachers = {7:{"name":"Ana"}, 8:{"name":"Ravi"}}
query = "{ courses { title teacher { name } } }"

def execute(batch):
    calls = []
    def load(keys):
        calls.append(tuple(keys))
        return {key:teachers[key] for key in keys}

    def resolve(root, info):
        calls.append("courses")
        table = load(sorted({key for _,key in courses})) if batch else None
        return [{"title":title,
                 "teacher":table[key] if batch else load([key])[key]}
                for title,key in courses]

    schema.query_type.fields["courses"].resolve = resolve
    result = graphql_sync(schema, query)
    assert not result.errors
    before = len(calls)
    assert graphql_sync(schema, "{ courses { missing } }").errors
    assert len(calls) == before
    print("calls", len(calls))
    return result.data

plain = execute(False)
joined = execute(True)
assert plain == joined
print([c["teacher"]["name"] for c in joined["courses"]])
```

```text
calls 4
calls 2
['Ana', 'Ana', 'Ravi']
```

## Reading the result

The result preserves Ana twice while storage reads fall from four to two. With n courses and u unique teachers, assembling the join takes expected O(n+u) time and O(u) extra lookup space. The fixture changes the schema between sequential tests. A deployed server installs stable resolvers once and keeps request-specific state in the execution context.

Monitor resolver spans, selected field cost and backend calls per operation. A non-null field error can propagate to the nearest nullable parent. Here a missing required teacher could null the entire result through the non-null list chain. Choose nullable relationships deliberately when a partial catalog remains useful. Bound slow dependencies with deadlines and surface errors alongside any usable data.

## Interview questions

### Does one GraphQL endpoint eliminate over-fetching?

It lets the client choose fields in the response. Eager database reads can still retrieve unnecessary objects. Measure backend work independently of payload size.

### Why avoid one global teacher loader?

Cached data can outlive an update or cross authorization contexts. Request scope bounds lifetime and lets repeated lookups share the same visibility rules. Shared caches need explicit invalidation and partitioning.

### How would you protect a nested query during a traffic surge?

Cap list sizes, estimate multiplicative fan-out, budget resolver time and enforce per-caller work limits. Batch eligible reads and track the slowest field paths before raising a limit.

## Revision

Treat the selection set as a response contract. Trace how resolvers obtain each field, batch repeated keys and verify output equality.
