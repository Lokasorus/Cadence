{"id": "mern-scope", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Scope hoisting and the temporal dead zone", "level": "Beginner", "tags": ["Trace a name through nested scopes and initialization", "JavaScript fundamentals"], "prerequisites": "Variables, functions and control flow", "related": ["mern-values"], "sources": {"let - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let", "const - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const", "Functions - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions"}, "date": "2027-01-01"}

## Trace a name through nested scopes and initialization

A student setting is defined at module level. A function reads it successfully until someone adds a local customization near the bottom of the function. The earlier read now throws a ReferenceError. The local declaration changes which binding the name denotes throughout the block, even before the line that initializes it executes.

Scope is the region in which a binding can be referenced. JavaScript resolves a name by examining its lexical surroundings. A nearer binding shadows a more distant one. The lookup stops at that binding even when reading it is currently illegal.

## Separate creation from initialization

A let or const binding exists from entry into its block but remains uninitialized until the declaration runs. The interval before initialization is called the temporal dead zone. Reading a name then throws. A var declaration in a function instead creates a function-scoped binding initialized to undefined before ordinary statements run. Its later assignment still happens in sequence.

Hoisting is a convenient description for these observable differences. Imagining every declaration and assignment physically moving to the top predicts incorrect behavior. Ask which environment owns the name and what its initialization state is at the moment of access.

```dot
"enter block" -> "local limit exists"
"local limit exists" -> "early read" -> "ReferenceError"
"local limit exists" -> "run initializer"
"run initializer" -> "read 20"
```

## Worked example

The outer limit is 45. One function reads a shadowing const too early. Another observes a var on either side of assignment. The repaired function chooses a separate local name and a default parameter. Zero is retained when explicitly supplied, which makes it possible to disable reminders.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

const limit = 45;
function broken() {
  const current = limit;
  const limit = 20;
  return current + limit;
}
function legacy() {
  const before = interval;
  if (true) {
    var interval = 20;
  }
  return [before, interval];
}
function choose(requested = limit) {
  const local = requested;
  return local;
}

assert.throws(broken, ReferenceError);
try { broken(); } catch (e) { console.log(e.name); }
const [early, late] = legacy();
assert.equal(early, undefined);
assert.equal(late, 20);
console.log(early, late);
assert.equal(choose(0), 0);
console.log(choose(), choose(20), choose(0), limit);
```

```text
ReferenceError
undefined 20
45 20 0 45
```

## Reading the result

The outer 45 is never read by broken. Its own declaration controls resolution. Replacing const with var would change the symptom to an unexpected undefined and could produce NaN during addition. The fix expresses the dependency at the function boundary. Omitting the argument selects the module value. Passing zero keeps zero.

The program performs constant work. The practical benefit of a narrow scope is reducing how much code can observe or modify a value. Use const when the binding stays fixed. An object referenced by a const can still be mutated, so separate binding stability from data immutability.

## Interview questions

### Does typeof make an early read safe?

It can handle an undeclared name, but accessing a lexical binding still in its temporal dead zone through typeof throws.

### Can a function refer to a const declared below its definition?

Yes if the function is called after the initializer has run. Execution timing determines whether the reference is legal.

### Why do loop callbacks behave differently with let and var?

A let loop can establish a distinct binding for each iteration. A function-scoped var is shared, so delayed callbacks may all read the final value.

## Revision

Resolve the lexical owner first and the initialization state second. Name defaults and overrides separately when a local value depends on an outer one.
