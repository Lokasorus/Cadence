{"id": "normalization", "p": "book", "g": "DBMS", "title": "Normalization", "level": "Intermediate", "tags": ["Separating facts with different lifetimes", "DBMS"], "prerequisites": "Functional dependencies and joins", "related": ["forms", "bcnf"], "sources": {"GeeksforGeeks · Normalization": "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/", "Lossless Decomposition in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/lossless-decomposition-in-dbms/", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## Separating facts with different lifetimes

A course title appears in every registration row. Renaming it requires a multirow update. Before the first registration there is no row in which to record the title. Removing the last student deletes the only copy. These are update, insertion and deletion anomalies. They all follow from storing two kinds of fact at one granularity.

Normalization uses dependencies to choose relation boundaries. A fact about a course belongs with its course identifier. A fact about an enrollment belongs with the pair of student and course. Decomposition should be lossless, so joining the pieces reconstructs exactly the original valid records, and preferably dependency-preserving, so individual tables can enforce the original rules locally.

In a binary split governed by functional dependencies, a useful lossless-join test is whether the common attributes determine all columns in at least one part. The shared identifier then pairs a row with a single correct parent.

```dot
"Registration with repeated title" -> {"Course · ID and title" "Enrollment · student, course, grade"}
{"Course · ID and title" "Enrollment · student, course, grade"} -> "Join by course ID"
```

## Worked example

Three registrations include two for SQL and one for OS. Split the data into two courses and three grades. A join on the course key returns exactly three rows. If we split into Student-Course and Student-Grade, one student taking two subjects could receive both grades on both subjects. This creates spurious rows.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
PRAGMA foreign_keys=ON;
CREATE TABLE course(code TEXT PRIMARY KEY NOT NULL,title TEXT NOT NULL);
CREATE TABLE enrollment(
 learner TEXT NOT NULL, code TEXT NOT NULL REFERENCES course,
 grade INTEGER, PRIMARY KEY(learner,code)
);
INSERT INTO course VALUES('SQL','Databases'),('OS','Systems');
INSERT INTO enrollment VALUES('Ada','SQL',81),('Bo','SQL',78),('Ada','OS',90);
UPDATE course SET title='Relational databases' WHERE code='SQL';
SELECT learner,code,title,grade
FROM enrollment JOIN course USING(code)
ORDER BY learner,code;
```

```text
Ada|OS|Systems|90
Ada|SQL|Relational databases|81
Bo|SQL|Relational databases|78
```

## Reading the result

The SQL rename changes one stored title while both report rows reflect it. The foreign key prevents an enrollment with no course. The primary key prevents several title rows for one code. Joining requires work at read time, so compare query plans and index frequently traversed references. Normalization does not require a separate table for every attribute.

## Interview questions

### How can you demonstrate a lossy decomposition?

Construct two valid tuples sharing the proposed join key but disagreeing on attributes in both projections. If recombining adds false pairings, the split is lossy.

### Can a lossless split still be inconvenient?

Yes. A dependency spanning the pieces may require a join or additional coordination to check during updates. Losslessness and preservation answer different questions.

### Why keep a normalized write model for a read-heavy dashboard?

A derived summary can accelerate reads while the base relations remain authoritative. The summary needs an explicit refresh or repair policy.

## Revision

Identify each row's meaning, list determinants and examine insert, update and delete behavior. Prove reconstruction before replacing the old schema.
