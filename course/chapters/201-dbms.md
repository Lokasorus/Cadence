{"id": "dbms", "p": "book", "g": "DBMS", "title": "DBMS and RDBMS", "level": "Beginner", "tags": ["Who keeps related facts consistent?", "DBMS"], "prerequisites": "Files and records", "related": ["models", "keys"], "sources": {"DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/", "InterviewBit · DBMS": "https://www.interviewbit.com/blog/web-stories/dbms-interview-questions-for-beginners-to-experts/", "Query Language Understood by SQLite": "https://sqlite.org/lang.html", "SQLite Foreign Key Support": "https://www.sqlite.org/foreignkeys.html"}, "date": "2026-12-31"}

## Who keeps related facts consistent?

A planner stores one file per course. Renaming a course now means finding every copied name, and two editors can overwrite each other's changes. A database management system provides organized storage, access operations and a way to coordinate changes. A relational DBMS describes data through relations and integrity rules. A relational system is one member of the broader DBMS family.

A relation has named attributes and a set of tuples. An SQL table approximates that model but can contain duplicate rows unless constraints prevent them. A primary key identifies one row. A foreign key records a reference to an allowed parent. Querying through those keys lets the application store a name once and combine facts when needed.

The data model is independent of deployment. SQLite is an embedded engine in the application process. PostgreSQL commonly serves several client processes over a connection. Both can express relational constraints. The operational trade-offs include deployment effort, concurrent writers, backup and who controls access.

```dot
"Course" -> "Enrollment" [label="course ID"]
"Learner" -> "Enrollment" [label="learner ID"]
"Enrollment" -> "Progress report"
```

## Worked example

Ada studies two subjects and Bo studies one. If the name of course 10 changes, a single update changes the text of both corresponding report rows. The three enrollment facts stay intact. The primary key on the pair prevents the same learner entering the same course twice.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
PRAGMA foreign_keys=ON;
CREATE TABLE course(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE learner(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE enrollment(
 learner_id INTEGER NOT NULL REFERENCES learner,
 course_id INTEGER NOT NULL REFERENCES course,
 PRIMARY KEY(learner_id,course_id)
);
INSERT INTO learner VALUES(1,'Ada'),(2,'Bo');
INSERT INTO course VALUES(10,'OS'),(20,'DBMS');
INSERT INTO enrollment VALUES(1,10),(1,20),(2,10);
UPDATE course SET name='Operating systems' WHERE id=10;
SELECT l.name,c.name
FROM enrollment e JOIN learner l ON l.id=e.learner_id
JOIN course c ON c.id=e.course_id
ORDER BY l.id,c.id;
```

```text
Ada|Operating systems
Ada|DBMS
Bo|Operating systems
```

## Reading the result

The join follows each enrollment to exactly one learner and course. A query returning every enrollment must at least emit every matching row. Indexes can help find parents without scanning both parent tables for each row. SQL is declarative. The engine can choose a different physical join order while preserving the result.

## Interview questions

### Does storing JSON disqualify a relational database?

No. A column may store a structured document while keys and relationships still govern the rows. Decide which document fields need independent queries and constraints.

### Why enable foreign keys explicitly here?

SQLite connections can differ in their enforcement settings. Enabling them before the transaction makes the example's referential assumption explicit.

### When might a file still suffice?

An immutable configuration read by one application may need neither concurrent updates nor relational queries. Weigh the cost of maintaining integrity, migration and recovery code yourself.

## Revision

Distinguish the database manager, the logical model and the deployment. Use one source of truth per fact and express relationships with constrained keys.
