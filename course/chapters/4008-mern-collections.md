{"id": "mern-collections", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Maps sets and iteration", "level": "Intermediate", "tags": ["Count distinct lessons per reader", "JavaScript fundamentals"], "prerequisites": "Array loops and reference identity", "related": ["mern-arrays", "mern-immutable"], "sources": {"Map - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map", "Set - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set", "Equality comparisons and sameness - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness"}, "date": "2027-01-01"}

## Count distinct lessons per reader

A retry sends the same completion event twice. Counting events inflates progress. Discarding every later event for that learner loses different lessons. Define the unit of uniqueness first. Here each reader earns credit once per lesson, regardless of the number of deliveries.

A Map associates one value with each key. A Set holds distinct members. Combine them by storing a separate set under each reader ID. For every event, locate its bucket and add the lesson. Adding a member that is already present changes neither the size nor the member's place in iteration. Updating an existing map entry also leaves its position intact. Traversal therefore gives us a first-seen report.

## Decide what counts as equal

Both collections use SameValueZero. Two NaN values compare as the same key and the two signed zeros collapse together. Objects compare by identity. A parser that constructs fresh objects on every delivery defeats deduplication if you insert whole events. Extract a stable primitive ID. Choose one type at the boundary because numeric 7 and string 7 are different keys. This example accepts nonempty canonical strings and rejects surrounding spaces.

```dot
"A reads CSS" -> "Bucket A" [label="create"]
"A retries CSS" -> "Bucket A" [label="already present"]
"B reads CSS" -> "Bucket B" [label="independent"]
"Bucket A" -> "CSS, JS" [label="add JS"]
"Bucket B" -> "CSS" [label="one credit"]
```

## Worked example

Read down the input in arrival order. The first insertion creates A with CSS. The next creates B with CSS even though the lesson has appeared elsewhere. The third reaches A's existing set and leaves its size at one. The fourth inserts JS into A. Iterating the outer map yields A then B. Iterating A's members yields CSS then JS. The diagram groups writes by destination so that the scope of each duplicate check is visible.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function report(events) {
  const groups = new Map();
  for (const {user, lesson} of events) {
    for (const id of [user, lesson]) {
      if (typeof id !== "string" || !id || id.trim() !== id)
        throw new TypeError("invalid ID");
    }
    if (!groups.has(user)) groups.set(user, new Set());
    groups.get(user).add(lesson);
  }
  return Array.from(groups, ([user, lessons]) =>
    [user, lessons.size, [...lessons]]);
}

const events = [
  {user:"A", lesson:"CSS"}, {user:"B", lesson:"CSS"},
  {user:"A", lesson:"CSS"}, {user:"A", lesson:"JS"}
];
assert.equal(new Set(events).size, 4);
const rows = report(events);
assert.deepEqual(rows, [["A",2,["CSS","JS"]],["B",1,["CSS"]]]);
assert.deepEqual(report([]), []);
assert.throws(() => report([{user:7, lesson:"JS"}]), /invalid ID/);
assert.equal(new Set([NaN, NaN, -0, 0]).size, 2);
for (const [user, count, list] of rows)
  console.log(user, count, list.join(","));
```

```text
A 2 CSS,JS
B 1 CSS
```

## Reading the result

The first assertion exposes the four distinct object identities. The nested representation produces three credits. If both readers suddenly show two lessons, inspect where `new Set()` runs. Creating one shared set outside the loop causes every map entry to accumulate everyone else's lessons. Creating a replacement unconditionally inside the loop forgets earlier progress.

With typical hash-based implementations the pass takes expected linear time in deliveries for bounded-length IDs. The language allows other implementations with sublinear average access. Memory follows the distinct pairs. A count alone cannot tell whether the next ID has appeared. For durable credit across restarts, enforce the pair's uniqueness in storage too.

## Interview questions

### Why use a Map over a plain object?

Map keeps first insertion order even for integer-like strings and exposes explicit membership. For a fixed record with known fields, a plain object is easier to serialize.

### How would you show the most recently touched learner last?

Retrieve the bucket, delete the key and insert it again. If the report also needs the first-seen order, keep a separate last-activity value instead.

### Can you merge two workers' summaries by adding counts?

A retry can cross workers. Union their per-user sets before counting. If workers partition strictly by user, each learner belongs to one worker and counts can be combined directly.

## Revision

Define the deduplication key, validate its type and allocate one independent bucket per group. Specify report order separately from membership.
