{"id": "vec-pgvector", "p": "ai", "g": "Generative AI", "title": "pgvector", "level": "Intermediate", "tags": ["Join relational eligibility with a vector nearest-neighbor query", "Vector search"], "prerequisites": "PostgreSQL, SQL ordering, vector metrics and indexes", "related": ["vec-metrics", "vec-ivf", "vec-hnsw"], "sources": {"pgvector · Vector search for PostgreSQL": "https://github.com/pgvector/pgvector", "Faiss · Metric types and distances": "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances"}, "date": "2027-01-01", "module": "Vector search"}

## Join relational eligibility with a vector nearest-neighbor query

A university already stores course visibility, note text and revision IDs in PostgreSQL. Adding a second search service would require keeping content and visibility changes synchronized across systems. The pgvector extension adds vector types and distance operators to PostgreSQL so that ordinary relational predicates and vector ranking can appear in the same query.

## Choose the type and operator together

A vector column declared with a dimension enforces the number of components. Separate incompatible encoder revisions even if their dimensions match. The L2 distance operator `<->` returns Euclidean distance. The cosine distance operator `<=>` returns one minus cosine similarity. The negative inner-product operator `<#>` allows ascending-order queries to retrieve large inner products. Name the returned score explicitly so an application knows its direction.

For a cosine search, order by the distance operator in ascending order and limit the number of rows. A readable similarity score can be computed separately in the projection. An ordinary where predicate describes eligibility. With an exhaustive scan this gives an exact filtered reference for comparing approximate index settings.

## Plan for updates

Store the source identity and encoder revision alongside the embedding. A transaction can change the visible text and its corresponding vector together. If embeddings are computed asynchronously, mark a record pending or keep the last consistent version visible until the replacement is ready. Prevent an older background job from overwriting a newer embedding.

```dot
"Course rows" -> "Course and revision filter"
"Query vector" -> "Cosine distance"
"Course and revision filter" -> "Cosine distance"
"Cosine distance" -> "Ascending top two"
"Ascending top two" -> "Join display fields"
```

## Worked example

Create two courses and four passages. An excluded course has an exact directional match. Another excluded row uses an older embedding revision. The best eligible point is (0.8,0.6) for a query of (1,0). Project its cosine similarity and ordinary L2 distance side by side. Round only for display and rank by the original distance.

## Implementation

Run in a fresh PostgreSQL database with the pgvector extension installed and permission to enable it. The example test uses PGlite with the vector extension.

```sql
-- PostgreSQL with pgvector
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE courses (
    id integer PRIMARY KEY,
    title text NOT NULL
);
CREATE TABLE passages (
    id integer PRIMARY KEY,
    course_id integer NOT NULL REFERENCES courses(id),
    revision integer NOT NULL,
    body text NOT NULL,
    embedding vector(2) NOT NULL
);

INSERT INTO courses VALUES (1, 'Graphs'), (2, 'Systems');
INSERT INTO passages VALUES
    (11, 1, 2, 'Queue', '[0.8,0.6]'),
    (12, 1, 2, 'Stack', '[0,1]'),
    (13, 2, 2, 'CPU', '[1,0]'),
    (14, 1, 1, 'Old queue', '[1,0]');

WITH ranked AS (
    SELECT id, course_id, body,
           embedding <=> '[1,0]'::vector AS distance,
           embedding <-> '[1,0]'::vector AS l2
    FROM passages
    WHERE course_id = 1 AND revision = 2
    ORDER BY embedding <=> '[1,0]'::vector, id
    LIMIT 2
)
SELECT c.title, r.id, r.body,
       round((1 - r.distance)::numeric, 3) AS similarity,
       round(r.l2::numeric, 3) AS euclidean
FROM ranked r JOIN courses c ON c.id = r.course_id
ORDER BY r.distance, r.id;
```

```text
Graphs|11|Queue|0.800|0.632
Graphs|12|Stack|0.000|1.414
```

## Reading the result

For Queue, one minus the cosine distance is approximately 0.8. The squared Euclidean distance is 0.04 plus 0.36, so the ordinary distance is about 0.632. Stack is perpendicular to the query and its Euclidean distance is the square root of two. Both excluded exact matches remain absent. The ID tie rule stabilizes the small reference query.

## Move from the baseline to an index

Choose an operator class matching the search metric, such as vector_cosine_ops for cosine with HNSW or IVFFlat. A transformed sorting expression or additional ordering constraints can affect the query plan. Inspect the plan with representative data. The tiny exercise intentionally uses no approximate index.

Selective filters can leave too few surviving results after an approximate scan. Compare against an exact filtered query. Consider relational indexes, partitioning, appropriate search breadth or supported iterative scans. Bind production parameters rather than interpolating user strings into SQL. Enforce course access with trusted policy beyond a UI selection.

## Interview questions

### Why return similarity but order by distance?

Distance is the direct operator the index can support for nearest-first ordering. Similarity may be more intuitive to display. Computing it separately preserves the distance expression.

### Can two encoders share one vector column?

Equal width permits storage but does not imply meaningful cross-model distances. Separate versions in the query and index strategy, especially during migrations.

### What does the SQL example actually test?

It executes real vector operators, a foreign key, filtering, ranking and a join in an isolated database. It does not establish an index plan, replication behavior or production latency.

## Revision

Keep source fields and vector versions consistent. Match operator, ordering and index type, then compare approximate filtered results with a known exact query.
