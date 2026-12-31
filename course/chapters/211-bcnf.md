{"id": "bcnf", "p": "book", "g": "DBMS", "title": "BCNF", "level": "Advanced", "tags": ["Why a table can satisfy 3NF and still repeat a fact", "DBMS"], "prerequisites": "Third normal form and closure", "related": ["forms", "closure"], "sources": {"GeeksforGeeks · Normalization": "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/", "Lossless Decomposition in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/lossless-decomposition-in-dbms/", "Attribute Closure in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/functional-dependency-and-attribute-closure/"}, "date": "2026-12-31"}

## Why a table can satisfy 3NF and still repeat a fact

Consider Registration(Student, Course, Instructor). Each student has at most one instructor for a given course. Each instructor teaches exactly one course, although a course can have several instructors. The rules are SC → I and I → C. Both SC and SI are candidate keys.

Every attribute is prime. The dependency I → C therefore passes the third normal form exception. But knowing an instructor does not identify a student. Boyce-Codd normal form requires every determinant of a nontrivial functional dependency to be a superkey. This relation violates it.

The repeated fact is the instructor's assigned course. A change to that assignment affects every registration for that instructor. Decompose into Teaching(I,C) and Assignment(S,I). Their intersection I determines Teaching. This makes the decomposition lossless for valid original data.

```dot
"Registration · S C I" -> {"Teaching · I C" "Assignment · S I"}
{"Teaching · I C" "Assignment · S I"} -> "Reconstruct S C I"
"Reconstruct S C I" -> "Check one instructor per S C"
```

## Worked example

Ivy and Jo both teach Databases. Ada is assigned Ivy. In the split tables we can also assign Ada to Jo. Each local key remains valid. The join now gives Ada two instructors for Databases, violating SC → I. Losslessness describes reconstruction of a legal instance. It does not guarantee that every combination of independently valid tables satisfies all original rules.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
PRAGMA foreign_keys=ON;
CREATE TABLE teaching(instructor TEXT NOT NULL PRIMARY KEY,course TEXT NOT NULL);
CREATE TABLE assignment(student TEXT NOT NULL,
 instructor TEXT NOT NULL REFERENCES teaching,PRIMARY KEY(student,instructor));
INSERT INTO teaching VALUES('Ivy','DB'),('Jo','DB'),('Kai','OS');
INSERT INTO assignment VALUES('Ada','Ivy'),('Ada','Kai'),('Bo','Jo');
INSERT INTO assignment VALUES('Ada','Jo');
SELECT student,course,COUNT(*) AS conflicting_assignments
FROM assignment JOIN teaching USING(instructor)
GROUP BY student,course HAVING COUNT(*)>1
ORDER BY student,course;
```

```text
Ada|DB|2
```

## Reading the result

Only Ada and DB appear. The audit is an explanatory query. Running it occasionally does not prevent a concurrent invalid assignment. Enforce the business rule transactionally or choose a dependency-preserving design. A grouped join can require sorting or hashing many rows, unlike a direct unique index on the original student-course columns.

## Interview questions

### Why is SI a candidate key?

Instructor determines course, so SI determines SCI. Dropping student loses the student identity. Dropping instructor loses the course and instructor. The pair is minimal.

### What would make the original relation BCNF?

If I also determined S, instructor would be a superkey. That would change the business rule dramatically, so it cannot simply be assumed to simplify the proof.

### When would you retain 3NF?

If preserving the student-course uniqueness rule through a local constraint matters more than eliminating the repeated assignment detail, a dependency-preserving 3NF design can be preferable.

## Revision

Compute every key before applying the prime exception. After a BCNF split check losslessness and dependency preservation separately.
