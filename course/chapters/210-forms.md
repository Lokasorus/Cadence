{"id": "forms", "p": "book", "g": "DBMS", "title": "1NF to 3NF", "level": "Intermediate", "tags": ["Moving from repeating groups to third normal form", "DBMS"], "prerequisites": "Candidate keys and dependencies", "related": ["normalization", "bcnf"], "sources": {"GeeksforGeeks · Normalization": "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/", "Attribute Closure in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/functional-dependency-and-attribute-closure/"}, "date": "2026-12-31"}

## Moving from repeating groups to third normal form

A transcript starts as one row per student with a comma-separated list of subjects and marks. Extracting the grade for one subject now requires parsing. Under the intended relational design a grade is a separate fact. First normal form uses a single value from the chosen domain in each position, with no repeating group of course-grade pairs.

After expansion the candidate key is student plus course. Second normal form requires each nonprime attribute to depend on the whole of every candidate key. A prime attribute appears in at least one candidate key. Student name depends on student alone, so move it out. Course title and department ID depend on course alone, so move them out too.

Third normal form checks every nontrivial dependency X → A. Either X is a superkey or A is prime. In Course(code, title, department, departmentName), department determines a nonprime name without identifying the course. A separate Department table removes that transitive repetition.

```dot
"One row per student with lists" -> "1NF · one row per enrollment"
"1NF · one row per enrollment" -> {"Student" "Enrollment" "Course with department name"}
"Course with department name" -> {"Course" "Department"}
```

## Worked example

Ada takes OS and DB. Bo takes OS. Both courses belong to Computing. In the flat relation the department name appears three times. After the partial dependencies are removed it still appears twice. Removing the department dependency stores the name just once without losing any of the three marks.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
PRAGMA foreign_keys=ON;
CREATE TABLE student(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE department(id INTEGER PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE course(id TEXT NOT NULL PRIMARY KEY,
 dept INTEGER NOT NULL REFERENCES department);
CREATE TABLE mark(sid INTEGER NOT NULL REFERENCES student,
 cid TEXT NOT NULL REFERENCES course, score INTEGER,PRIMARY KEY(sid,cid));
INSERT INTO student VALUES(1,'Ada'),(2,'Bo');
INSERT INTO department VALUES(7,'Computing');
INSERT INTO course VALUES('OS',7),('DB',7);
INSERT INTO mark VALUES(1,'OS',90),(1,'DB',85),(2,'OS',78);
SELECT s.name,c.id,d.name,m.score
FROM mark m JOIN student s ON s.id=m.sid
JOIN course c ON c.id=m.cid JOIN department d ON d.id=c.dept
ORDER BY s.id,c.id;
```

```text
Ada|DB|Computing|85
Ada|OS|Computing|90
Bo|OS|Computing|78
```

## Reading the result

Start from mark because the desired output is one row per assessed enrollment. Follow each foreign key to one parent. Starting with an inner join also omits students without marks. Use an outer join from student for a complete roster. The normalized representation adds lookups but keeps the cost of a department rename independent of student enrollment count.

## A second case · 1NF, 2NF, 3NF and BCNF

First normal form gives each attribute a single domain value. In second normal form, nonprime attributes depend on whole candidate keys. Third normal form permits a non-superkey determinant only when its nontrivial dependent attribute belongs to a candidate key. BCNF removes even that exception.

In Enrollment(student, course, title, grade), the key is student plus course. Course alone determines title. Extract Course(course, title), leaving grade with the pair. Renaming a course taken by 80 students now changes one row instead of 80.

Check that joining the new tables reconstructs the original facts. Also ask whether each dependency can still be enforced within one table.

## Interview questions

### Does adding an artificial primary key automatically fix 2NF?

No. A business candidate key may still be composite and have partial dependencies. Check all candidate keys, including alternate ones.

### Can a table with single-attribute candidate keys violate 3NF?

Yes. An employee ID may determine department ID, which determines a nonprime department address. The second dependency can violate 3NF.

### Why is the prime attribute exception important?

Overlapping candidate keys can let a dependency satisfy 3NF despite having a determinant that is not a superkey. BCNF removes that exception.

## Revision

Use the intended domain for 1NF, check proper subsets of candidate keys for 2NF and test every nontrivial dependency for 3NF.
