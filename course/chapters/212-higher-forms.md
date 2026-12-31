{"id": "higher-forms", "p": "book", "g": "DBMS", "title": "4NF and 5NF", "level": "Advanced", "tags": ["Independent lists and three-way compatibility", "DBMS"], "prerequisites": "Lossless joins and BCNF", "related": ["normalization", "bcnf"], "sources": {"Lossless Decomposition in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/lossless-decomposition-in-dbms/", "GeeksforGeeks · Join dependencies": "https://www.geeksforgeeks.org/dbms/join-dependencies-in-dbms/", "GeeksforGeeks · Normalization": "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/"}, "date": "2026-12-31"}

## Independent lists and three-way compatibility

A tutor knows several languages and teaches several subjects. If every language can be used for every subject, the two lists vary independently for a given tutor. A table of triples repeats their Cartesian product. The multivalued dependency Tutor ↠ Language says that for a fixed tutor, changing the language can be combined with the remaining subject values independently.

Fourth normal form requires the determinant of every nontrivial multivalued dependency to be a superkey. Split the independent lists into TutorLanguage and TutorSubject. If the tutor teaches physics only in English, independence fails and the split would invent offerings. The business rule decides whether the join is legitimate.

Fifth normal form generalizes this concern to join dependencies. A relation satisfies 5NF when every nontrivial join dependency follows from candidate keys. A three-way split can be valid when all three pairwise compatibilities together are sufficient to establish a triple. Pairwise evidence alone cannot establish that rule.

```dot
"Valid triples" -> {"Tutor · subject" "Tutor · campus" "Subject · campus"}
{"Tutor · subject" "Tutor · campus" "Subject · campus"} -> "Join projections" -> "Check for extra triples"
```

## Worked example

Ada teaches DB at North and OS at South. Bo teaches DB at South. All three pairs needed to infer Ada teaching DB at South exist somewhere. That inferred triple is absent from the actual schedule. A three-projection join adds it unless the business explicitly defines pairwise compatibility as sufficient.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE teaches(tutor TEXT, subject TEXT, campus TEXT);
INSERT INTO teaches VALUES
 ('Ada','DB','North'),('Ada','OS','South'),('Bo','DB','South');
WITH ts AS (SELECT DISTINCT tutor,subject FROM teaches),
 tc AS (SELECT DISTINCT tutor,campus FROM teaches),
 sc AS (SELECT DISTINCT subject,campus FROM teaches)
SELECT ts.tutor,ts.subject,tc.campus
FROM ts JOIN tc ON tc.tutor=ts.tutor
JOIN sc ON sc.subject=ts.subject AND sc.campus=tc.campus
EXCEPT SELECT tutor,subject,campus FROM teaches;
```

```text
Ada|DB|South
```

## Reading the result

EXCEPT removes the genuine triples. The remaining row is a counterexample to that decomposition for these facts. A join of many-to-many projections can create a much larger intermediate relation than any input. Test a small adversarial example before trusting a decomposition that appears to compress a dataset.

## A second case · 4NF and lossless decomposition

A multivalued dependency arises when, for a fixed determinant, one set of values varies independently of another. Fourth normal form requires every nontrivial such dependency to have a superkey determinant. Splitting independent facts removes the need to update combinations individually.

A learner has three skills and speaks four languages. Storing every combination requires 12 rows. Two tables need three skill rows plus four language rows. Adding a fourth skill now takes one insert instead of four.

If each skill is taught only in particular languages, independence is false. Joining the two projections would invent teaching combinations that never existed.

## Interview questions

### Does BCNF prevent independent-list duplication?

No. A relation can have no nontrivial functional dependency but still require every combination of two independent sets.

### Why does an empty difference on one dataset prove little?

The data may coincidentally contain all implied triples. A valid dependency must hold across every allowed future state.

### How should a school record exceptional restrictions?

Keep the full offering relation or represent the explicit restrictions in a separate constraint model. Never reconstruct a timetable solely from pairs unless that is its defining rule.

## Revision

Use 4NF to reason about independent sets. Use 5NF to ask which projections jointly imply an actual fact. Test for invented combinations.
