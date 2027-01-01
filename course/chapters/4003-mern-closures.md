{"id": "mern-closures", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Closures and private state", "level": "Intermediate", "tags": ["Give each study timer its own private running total", "JavaScript fundamentals"], "prerequisites": "Lexical scope and returned functions", "related": ["mern-scope", "mern-values"], "sources": {"Closures - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures", "Functions - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions"}, "date": "2027-01-01"}

## Give each study timer its own private running total

Two timer widgets share a global elapsed variable. Adding five minutes in the mathematics widget changes the coding timer too. Moving elapsed into the click handler creates the opposite problem because the value resets on every call. The desired lifetime is one widget instance across many operations.

A closure combines a function with access to the lexical environment in which it was created. When a factory returns several functions from a single call, those functions can access the same bindings. Calling the factory a second time creates a separate set of bindings. A caller can hold a method without holding a public property for every piece of internal state.

## Capture a binding or preserve a value

A function that reads elapsed later sees the current value of the captured binding. A snapshot taken by assigning the returned number to a new constant preserves the value at that instant. The distinction explains why delayed callbacks can appear to disagree with a log printed during setup.

Use this mechanism for small policies such as a per-session spending limit. Validate a proposed update before changing the captured value. A rejected action must leave all later reads consistent.

```dot
"factory call A" -> "elapsed A"
"add A" -> "elapsed A"
"read A" -> "elapsed A"
"factory call B" -> "elapsed B"
"add B" -> "elapsed B"
```

## Worked example

Create timers capped at twenty minutes each. Add five to A and record a snapshot. Extract its read function, add another fifteen and compare both observations. B stays empty. The service refuses an extra minute at the cap and rejects a negative change. Resetting B must have no effect on A.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function timer(cap) {
  if (!Number.isSafeInteger(cap) || cap < 0) throw RangeError("cap");
  let elapsed = 0;
  return {
    read: () => elapsed,
    add(n) {
      if (!Number.isSafeInteger(n) || n <= 0 || n > cap - elapsed)
        throw RangeError("duration");
      elapsed += n;
      return elapsed;
    },
    reset() { elapsed = 0; }
  };
}

const a = timer(20), b = timer(20);
a.add(5);
const snapshot = a.read();
const later = a.read;
a.add(15);
console.log(snapshot, later(), b.read());
assert.throws(() => a.add(1), RangeError);
assert.throws(() => b.add(-1), RangeError);
b.add(3);
b.reset();
assert.equal(a.read(), 20);
assert.equal(b.read(), 0);
console.log(a.read(), b.read(), Object.hasOwn(a, "elapsed"));
```

```text
5 20 0
20 0 false
```

## Reading the result

The saved number remains five while the extracted read function sees twenty. The read function does not require a receiver because its value comes from the captured environment. The missing public elapsed property confirms how the factory exposes state through operations. It provides encapsulation within this program, with no durable storage or access-control guarantee.

Every operation is constant time. Each live timer retains its state. A callback registered on a long-lived event source can keep that state reachable after a widget disappears. Remove unused listeners and release references when disposing of a timer. Returning a mutable object directly could allow changes outside the invariant. Return values or safe snapshots instead.

## Interview questions

### Why do add and read agree after the factory returns?

They close over the same elapsed binding created by that invocation. A separate invocation supplies a separate environment.

### Would moving elapsed outside the factory save memory?

It would collapse all instances onto one variable. That only makes sense for a deliberately shared total.

### How would you restore a timer after a reload?

Serialize the validated elapsed value and cap, then create a fresh instance with those initial values. Functions themselves are not a portable data format.

## Revision

Choose state lifetime by choosing where the binding is created. Test separate instances, rejected changes and the difference between live reads and snapshots.
