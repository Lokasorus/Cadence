{"id": "procedures", "p": "book", "g": "DBMS", "title": "Stored procedures", "level": "Intermediate", "tags": ["One database operation for a business rule", "DBMS"], "prerequisites": "Transactions, parameters and UPDATE", "related": ["triggers", "acid"], "sources": {"PostgreSQL: Documentation: 19: CREATE PROCEDURE": "https://www.postgresql.org/docs/current/sql-createprocedure.html", "PostgreSQL: Documentation: 19: CALL": "https://www.postgresql.org/docs/current/sql-call.html", "PostgreSQL: Documentation: 19: Part I. Tutorial": "https://www.postgresql.org/docs/current/tutorial.html"}, "date": "2026-12-31"}

## One database operation for a business rule

Two clients want to claim the last available seat. If both read a capacity of one and later store zero, both may report success. Move the eligibility check into the update that changes the row. A stored procedure gives callers a named operation and centralizes the error behavior.

A procedure lives in the database and is invoked explicitly with CALL in PostgreSQL. A function can participate in expressions and return values. A trigger reacts to a database event. Choosing a procedure makes the operation visible to the caller, but it also introduces a database-specific deployment and permission surface.

The important concurrency property here comes from the conditional UPDATE and transaction semantics. Wrapping arbitrary read-then-write code in a procedure would not by itself fix the race.

```dot
"CALL reserve" -> "Check requested quantity" -> "Update if capacity fits"
"Update if capacity fits" -> {"One row changed" "Raise business error"}
"One row changed" -> "Caller commits"
```

## Worked example

The workshop begins with three seats. Reserve two, leaving one. A second request for two fails and the test catches only the designated business error. The final row must retain one seat. If the invalid attempt unexpectedly succeeds the test raises a separate exception.

## Implementation

Run the block in a fresh PostgreSQL database with PL/pgSQL enabled. The example test uses PGlite.

```sql
-- PostgreSQL
CREATE TABLE session_seats(
 id integer PRIMARY KEY,
 remaining integer NOT NULL CHECK(remaining>=0)
);
INSERT INTO session_seats VALUES(7,3);
CREATE PROCEDURE reserve(p_id integer,p_qty integer)
LANGUAGE plpgsql AS $$
BEGIN
 IF p_qty IS NULL OR p_qty<=0 THEN
   RAISE EXCEPTION 'positive quantity required';
 END IF;
 UPDATE session_seats SET remaining=remaining-p_qty
 WHERE id=p_id AND remaining>=p_qty;
 IF NOT FOUND THEN
   RAISE EXCEPTION USING ERRCODE='P2001',MESSAGE='unavailable';
 END IF;
END;
$$;
CALL reserve(7,2);
DO $$
BEGIN
 CALL reserve(7,2);
 RAISE EXCEPTION 'unexpected success';
EXCEPTION WHEN SQLSTATE 'P2001' THEN
 NULL;
END;
$$;
SELECT id,remaining FROM session_seats;
```

```text
7|1
```

## Reading the result

FOUND reflects the immediately preceding update. The primary key bounds it to one row. The example chooses one response for absent and insufficient inventory. In a real reservation service also store a reservation identity in the same transaction. Otherwise a repeated successful call after a lost reply can consume capacity twice. A keyed lookup is usually logarithmic, but contention on a popular row can dominate latency.

## Interview questions

### Who owns the transaction here?

The procedure issues no commit. It participates in the caller's transaction, allowing the caller to combine capacity changes and reservation creation atomically.

### When is application logic preferable?

Frequent changes across multiple database engines or logic requiring substantial external I/O often favor a service layer. Preserve critical constraints in the database either way.

### Can a transaction still need a retry?

Concurrent updates can raise serialization or deadlock failures. Roll back the affected transaction and retry with bounded backoff and stable request identity.

## Revision

Choose the operation boundary explicitly. Validate input, combine eligibility with mutation, check affected rows and specify what retries mean.
