{"id": "closure", "p": "book", "g": "DBMS", "title": "Attribute closure", "level": "Intermediate", "tags": ["Computing everything a key determines", "DBMS"], "prerequisites": "Functional dependencies and sets", "related": ["fd", "keys", "bcnf"], "sources": {"Attribute Closure in DBMS - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/functional-dependency-and-attribute-closure/", "GeeksforGeeks · Minimal superkeys": "https://www.geeksforgeeks.org/dbms/why-candidate-key-is-called-a-minimal-super-key/"}, "date": "2026-12-31"}

## Computing everything a key determines

Suppose a relation contains Student, Course, Instructor, Room and Grade. A student and course determine a grade. Each course has one instructor and each instructor has one room. Can the student-course pair identify the entire tuple even though the room never appears directly in the registration rule?

The attribute closure of X is every attribute implied by X under a set of dependencies. Start with X. Whenever a left side is contained in the known set, add its right side. Repeat until no rule contributes anything. Every added attribute has a justification. The algorithm terminates because the set only grows and the schema is finite.

A closure covering every column makes X a superkey. Test minimality by removing each member in turn. If any removal still reaches all columns, X contains an unnecessary attribute.

```dot
{"S" "C"} -> "G"
"C" -> "I" -> "R"
```

## Worked example

Use S for student, C for course, I for instructor, R for room and G for grade. Start with SC. Apply SC → G and C → I. Now I → R applies. The result is SCGIR. Starting from C alone reaches CIR and starting from S alone reaches S. Both parts are necessary.

## Implementation

Save as `closure.py` and run `python closure.py` with Python 3.11 or newer.

```python
rules = [("I","R"),("C","I"),("SC","G")]
schema = set("SCIRG")

def closure(seed):
    known = set(seed)
    while True:
        old = len(known)
        for left,right in rules:
            if set(left) <= known:
                known.update(right)
        if len(known)==old:
            return known

for seed in ["SC","C","S","SCI"]:
    print(seed,"".join(sorted(closure(seed))))
assert closure("SC")==schema
assert all(closure(x)!=schema for x in ("S","C"))
assert closure("SCI")==closure("SC")
```

```text
SC CGIRS
C CIR
S S
SCI CGIRS
```

## Reading the result

Room is deliberately checked before instructor. One pass misses it because I becomes known later. Repeating until stable makes the final answer independent of rule order. With a attributes and total rule width L, scanning all rules per round takes O(aL) time in the worst case. Counters of unsatisfied prerequisites can avoid repeated complete scans.

## A second case · Functional dependencies and closure

A functional dependency states a rule over every permitted table instance. Compute an attribute set’s closure by repeatedly applying rules whose left side is already known. Stop when a complete pass adds nothing. Reaching every attribute proves that the starting set is a superkey.

Let A be an employee ID, B a department ID, C a building and D a campus. Assuming one department per employee, one building per department and one campus per building, A determines all four. Beginning with B never recovers A.

Two rows agreeing by accident do not establish a dependency. Check whether the business permits counterexamples such as one department spanning buildings.

## Interview questions

### How do you test whether X implies Y?

Compute the closure of X and check that every member of Y appears. No enumeration of possible table rows is necessary.

### What if two dependencies form a cycle?

Once one side is known, the other may follow. A loop with neither side initially available contributes nothing. The fixed-point test prevents infinite repetition.

### Why is checking single removals enough?

Closure is monotone. If a smaller subset were a superkey, any larger subset containing it would also be a superkey. At least one single removal would succeed.

## Revision

Grow the known set to a fixed point. Test coverage for superkeys and irreducibility for candidate keys.
