{"id": "mern-immutable", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "References and immutable updates", "level": "Intermediate", "tags": ["Keep yesterday's task board intact", "JavaScript fundamentals"], "prerequisites": "References, nested objects and arrays", "related": ["mern-arrays", "mern-values"], "sources": {"Spread syntax (...) - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax", "Array - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array", "const - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const"}, "date": "2027-01-01"}

## Keep yesterday's task board intact

A user checks a task, taps Undo and sees the check mark stay put. The history does contain two different arrays. Opening either array in the debugger shows the same completed item. To explain this, distinguish a container from the values in its slots.

An object value identifies an object. Copying that value puts the same identity in another slot. Two ways to reach one object are called aliases. Spreading an array creates fresh slots and copies each value into its new slot. This is a shallow copy. A write through one alias changes what every other alias can observe. Declaring the array with `const` protects the binding from reassignment and leaves the contents writable.

## Trace a write back to its owners

Start at the property you intend to change. Here it belongs to a progress record. Create a replacement record, replace the enclosing task and replace the array that contains the task. Any unrelated task can safely remain shared if every writer obeys the same rule. This technique is called structural sharing. Follow the two routes to B in the diagram. Their convergence represents an intentional saving. The two routes to A must end at different records.

```dot
"Earlier list" -> "A before" [label="slot 0"]
"A before" -> "done false" [label="progress"]
"Earlier list" -> "Shared B" [label="slot 1"]
"Later list" -> "Shared B" [label="slot 1"]
"Later list" -> "A after" [label="slot 0"]
"A after" -> "done true" [label="progress"]
```

## Worked example

Assume unique IDs. A is open with two attempts. B is open with zero. A shallow experiment copies both slots and writes true into A's progress. Reading the original yields true, proving the fault. Start again with clean inputs. Find A at index zero, copy its two fields and override only done. The new A still has two attempts. B stays identical. Checking A a second time should return the same list because the requested state is already present.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

const board = () => [
  {id:"A", progress:{done:false, tries:2}},
  {id:"B", progress:{done:false, tries:0}}
];

const lost = board();
const shallow = [...lost];
shallow[0].progress.done = true;
console.log("history changed", lost[0].progress.done);

function complete(rows, id) {
  const i = rows.findIndex(row => row.id === id);
  if (i === -1) throw new RangeError("unknown task");
  const task = rows[i];
  if (task.progress.done) return rows;
  const result = [...rows];
  result[i] = {...task, progress:{...task.progress, done:true}};
  return result;
}

const old = board();
const next = complete(old, "A");
assert.deepEqual(old, board());
assert.notEqual(next[0].progress, old[0].progress);
assert.equal(next[0].progress.tries, 2);
assert.equal(next[1], old[1]);
assert.equal(complete(next, "A"), next);
assert.throws(() => complete(next, "C"), /unknown task/);
console.log("undo", next[0].progress.done, old[0].progress.done);
```

```text
history changed true
undo true false
```

## Reading the result

The first log deliberately reproduces the bug on disposable data. The second reads two versions in reverse chronological order. Notice that the override follows the spread. Reversing them copies the obsolete value back. Moving only the outer spread into a helper would still leak changes to the nested record.

Index lookup and copying the slots both take linear time in the number of tasks. Each successful update keeps another array alive while history retains it. Limit the number of snapshots or store reversible edits on very large boards. Try adding a labels array under progress. Appending to it requires copying one more level.

## Interview questions

### Why test B with identity equality?

Equal fields alone would pass even after an expensive deep clone. Identity demonstrates reuse. If B also acquires a new deadline in the transaction, expect a replacement there too.

### Why can a new list still fail to refresh a row?

A row renderer may skip work when it receives its previous task reference. Compare that reference first. If it changed, inspect nested memoized children for the same mistake.

### How would you update an author displayed on twenty tasks?

Store authors once by ID and let tasks point to that ID. Replace one author and the lookup container. If a historical task must retain the original byline, model a separate snapshot explicitly.

## Revision

Locate aliases. Copy every owner along the modified path. Test old values, new values, untouched identities and repeated edits separately.
