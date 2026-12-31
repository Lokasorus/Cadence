{"id": "relational", "p": "book", "g": "DBMS", "title": "Relational algebra", "level": "Intermediate", "tags": ["Translating a question into operators", "DBMS"], "prerequisites": "Sets and tables", "related": ["joins", "sql-basics"], "sources": {"Basic Operators in Relational Algebra - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/basic-operators-in-relational-algebra-2/", "SELECT": "https://www.sqlite.org/lang_select.html", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## Translating a question into operators

Which learners passed at least one database assessment? Separate the request into operations. Selection keeps rows meeting a predicate. Projection keeps chosen columns. A join pairs compatible rows. The result of one operation can feed the next, which lets an optimizer substitute equivalent plans.

Classical relational algebra treats relations as sets. SQL queries typically preserve duplicates unless a distinct operation removes them. Projecting learner IDs from passing attempts may therefore return the same learner several times. Decide whether the unit of the answer is an attempt or a person before adding DISTINCT.

A Cartesian product combines every left tuple with every right tuple. An inner equijoin can be described as a product followed by equality selection. A physical implementation can use indexes or a hash table without materializing the complete product.

```dot
"Attempts" -> "Select mark at least 60"
"Courses" -> "Select DBMS"
{"Select mark at least 60" "Select DBMS"} -> "Join on course" -> "Project learner" -> "Remove duplicates"
```

## Worked example

Ada passes DBMS twice. Bo fails DBMS but passes OS. Cy passes DBMS once. The join and filters retain three attempts. Projection produces Ada, Ada, Cy under SQL bag semantics. DISTINCT collapses the pair, giving two learners.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE course(id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE attempt(learner TEXT, course INTEGER, mark INTEGER);
INSERT INTO course VALUES(1,'DBMS'),(2,'OS');
INSERT INTO attempt VALUES
 ('Ada',1,60),('Ada',1,82),('Bo',1,59),('Bo',2,80),('Cy',1,91);
SELECT DISTINCT a.learner
FROM attempt a JOIN course c ON c.id=a.course
WHERE a.mark>=60 AND c.title='DBMS'
ORDER BY a.learner;
```

```text
Ada
Cy
```

## Reading the result

Filtering attempts before the inner join is valid because that predicate depends only on the attempt. Filtering the small course table can reduce work further. Dropping course from the intermediate projection too early would remove the join key. Duplicate removal may need sorting or a temporary set, so avoid it when a uniqueness guarantee already gives the intended result.

## A second case · Relational algebra and SQL filtering

Relational algebra describes a query through transformations on relations. Selection keeps rows satisfying a predicate, and projection keeps chosen attributes. Classical projection yields a set. SQL commonly uses bag semantics, so projecting a computed expression can preserve repeated values unless DISTINCT is present.

Filter the integers from 1 through 12 to those at least 8. The remaining five values give remainders 2, 0, 1, 2, 0 modulo three. Projecting with DISTINCT returns three values. Raising the threshold to 11 leaves just two.

Pushing a filter earlier can shrink intermediate results. Verify equivalence before moving it across an outer join or aggregation.

## Interview questions

### What is the difference between selection and SQL SELECT?

Algebraic selection filters rows and maps naturally to WHERE. The SQL SELECT list describes the projected columns and expressions.

### How do you find learners with no passing attempt?

Subtract the set of passing learner IDs from the full roster. SQL EXCEPT or a correctly correlated NOT EXISTS can express this without relying on nullable marks.

### Can every filter move across an outer join?

No. A WHERE predicate on the nullable side may discard unmatched rows. Placing that predicate in ON changes which rows qualify as matches while retaining the preserved side.

## Revision

Choose the result grain. Draw the operator tree, retain join keys until used and check where SQL preserves duplicates.
