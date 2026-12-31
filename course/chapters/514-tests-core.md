{"id": "tests-core", "p": "book", "g": "Computer architecture", "title": "Testing", "level": "Intermediate", "tags": ["Finding the off-by-one error that a happy path misses", "Computer architecture"], "prerequisites": "Functions, boundaries and exceptions", "related": ["engineering", "lifecycle"], "sources": {"unittest — Unit testing framework — Python 3.15.3 documentation": "https://docs.python.org/3/library/unittest.html", "Introduction to Software Engineering - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-engineering-introduction-to-software-engineering/"}, "date": "2026-12-31"}

## Finding the off-by-one error that a happy path misses

A library allows a renewal strictly before the due minute, up to two renewals, provided nobody is waiting. A single successful example cannot distinguish a correct implementation from one that also renews overdue items or ignores the waiting list. Choose observations that separate plausible mistakes.

Partition the input into groups with common behavior. For time, test one minute before, exactly at and one minute after the deadline. For the count, test the last valid number and the first blocked number. Vary one constraint at a time so that a failure identifies the rule responsible. Invalid data can have a separate outcome from a valid but refused request.

A unit test checks this policy in isolation. An integration test would verify the stored due time and waiting list. An end-to-end test would check what a user sees after pressing Renew. Each catches different faults at a different execution cost.

```dot
"Request" -> "Valid count?"
"Valid count?" -> "Error" [label="no"]
"Valid count?" -> "Before deadline and below limit?" [label="yes"]
"Before deadline and below limit?" -> "Waiting list empty?" [label="yes"]
"Waiting list empty?" -> "Approve" [label="yes"]
{"Before deadline and below limit?" "Waiting list empty?"} -> "Refuse" [label="no"]
```

## Worked example

Fix the deadline at 100. With one renewal and no hold, minute 99 succeeds. Minute 100 must fail. Changing a strict comparison to an inclusive one would cause exactly that case to fail. A separate test at 99 with a waiting reader detects an omitted hold check without confounding it with the time boundary.

## Implementation

Save as `tests-core.py` and run `python tests-core.py` with Python 3.11 or newer.

```python
import unittest

def renew(now, due, used, waiting):
    if used < 0:
        raise ValueError("negative count")
    return now < due and used < 2 and not waiting

class Renewal(unittest.TestCase):
    def test_policy(self):
        cases = [(99,1,False,True), (100,1,False,False),
                 (101,1,False,False), (99,2,False,False),
                 (99,1,True,False), (99,0,False,True)]
        for now, used, waiting, expected in cases:
            with self.subTest(now=now, used=used, waiting=waiting):
                self.assertEqual(renew(now,100,used,waiting), expected)

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            renew(99,100,-1,False)

suite = unittest.defaultTestLoader.loadTestsFromTestCase(Renewal)
result = unittest.TestResult()
suite.run(result)
print(result.testsRun, len(result.failures), len(result.errors))
assert result.wasSuccessful(), (result.failures, result.errors)
```

```text
2 0 0
```

## Reading the result

The report counts two test methods. The first covers six named subcases. Checking the result ensures a failed assertion inside the runner also fails the surrounding example. Each decision takes constant time, so running k independent cases takes O(k). A separate concurrency test is needed if another reader can place a hold between the decision and the database update.

## Interview questions

### Can full statement coverage miss the equality bug?

Yes. Both comparisons execute the same statements. A case exactly on the boundary distinguishes them.

### What makes this test deterministic?

It receives fixed times and data and uses no live clock, network or shared database.

### How could you test two simultaneous renewals?

Run competing transactions against an isolated store and check the committed count and user-visible outcomes. A unit test of a pure function alone cannot verify isolation.

## Revision

Derive cases from the promise. Exercise boundaries, invalid inputs and competing rules. Choose the test layer that can actually observe the failure.
