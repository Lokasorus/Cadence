{"id": "mern-unit", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Unit testing domain logic", "level": "Intermediate", "tags": ["Test the review rule independently of the database", "MERN testing and projects"], "prerequisites": "Pure functions, references and assertions", "related": ["mern-task-filter", "mern-immutable"], "sources": {"Assert | Node.js v26.15.1 Documentation": "https://nodejs.org/api/assert.html", "Test runner | Node.js v26.15.1 Documentation": "https://nodejs.org/api/test.html"}, "date": "2027-01-01"}

## Test the review rule independently of the database

The planner marks a task overdue on the morning it is due. A browser test catches the red label, but the team cannot tell whether a timezone conversion, a query or the comparison itself caused it. Start by writing the business rule as a function with every relevant input explicit. A unit test exercises one such behavior with controlled inputs and an observable expectation.

For this exercise days are integer offsets in one agreed calendar. A completed task is never overdue. A task with no due day is unscheduled. A task due today belongs in today's queue. Only a strictly earlier due day counts as overdue. Convert real timestamps to this calendar elsewhere. Inject today's day number so no test depends on when the machine happens to run.

## Partition the input space

A representative example inside the overdue range cannot distinguish a strict comparison from an inclusive one. Place cases immediately below, on and above the threshold. Add the missing-date and completion branches. Distinguish a legitimate zero from absence. Test invalid domain values separately so callers know whether failure means unusable input or an ordinary unscheduled task.

```dot
"Validated task" -> "Complete" [label="done"]
"Validated task" -> "Unscheduled" [label="no day"]
"Validated task" -> "Compare days" [label="open and dated"]
"Compare days" -> "Overdue" [label="earlier"]
"Compare days" -> "Today" [label="equal"]
"Compare days" -> "Later" [label="greater"]
```

## Worked example

Set today to 10. Due days 9, 10 and 11 should map to overdue, today and later. A completed day-9 task instead maps to complete. Day zero is earlier and therefore overdue. Null is unscheduled. The string 10 is outside the contract and should throw. The table below names every expected result before running the implementation.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function bucket(task,today) {
  if (!Number.isSafeInteger(today) || typeof task.done !== "boolean" ||
      (task.due !== null && !Number.isSafeInteger(task.due)))
    throw TypeError("invalid task day");
  if (task.done) return "complete";
  if (task.due === null) return "unscheduled";
  if (task.due < today) return "overdue";
  return task.due === today ? "today" : "later";
}
const cases = [
  [9,false,"overdue"],[10,false,"today"],[11,false,"later"],
  [9,true,"complete"],[0,false,"overdue"],[null,false,"unscheduled"],
  [null,true,"complete"]
];
for (const [due,done,expected] of cases) {
  const task = Object.freeze({due,done});
  assert.equal(bucket(task,10),expected,JSON.stringify(task));
  assert.equal(bucket(task,10),expected);
}
for (const due of ["10",NaN,undefined])
  assert.throws(() => bucket({due,done:false},10),TypeError);
assert.throws(() => bucket({due:1,done:false},1.5),TypeError);
console.log(cases.length,"valid cases, 4 invalid cases");
```

```text
7 valid cases, 4 invalid cases
```

## Reading the result

Temporarily change the strict comparison to less than or equal. The day-10 example now fails and names its fixture. Restore the operator. This small mutation tells you that the test suite can detect the original defect. Freezing the task also exposes a write to its fields because ES modules run in strict mode.

Repeated calls with unchanged inputs should agree. These checks say nothing about whether a stored timestamp was converted to the correct day. Add separate integration cases for that boundary. The rule itself takes constant space and time and can run hundreds of times without starting a server.

## Interview questions

### Why validate completed records before checking done?

This contract rejects malformed records even when another branch could hide the invalid field. A tolerant importer might instead quarantine invalid dates and retain completion separately. Test the policy you choose.

### Should the test mirror every conditional statement?

Start from observable rules. Several implementations can produce the same correct answers. A test that repeats the exact comparison can copy its bug instead of detecting it.

### What if tomorrow depends on a user's timezone?

Derive a local calendar day through a dedicated adapter, then pass the result into the pure rule. Test that adapter around midnight and daylight-saving transitions independently.

## Revision

Make time explicit, test both sides of each boundary and state precedence rules. Mutate one comparison to confirm the suite detects the fault.
