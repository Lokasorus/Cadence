{"id": "mern-prototypes", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Prototypes and classes", "level": "Intermediate", "tags": ["Explain how two task instances share behavior without sharing progress", "JavaScript fundamentals"], "prerequisites": "Objects, property lookup and method calls", "related": ["mern-callbacks", "mern-closures"], "sources": {"Inheritance and the prototype chain - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain", "Classes - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes"}, "date": "2027-01-01"}

## Explain how two task instances share behavior without sharing progress

A planner creates thousands of tasks. Each task needs its own completion flag, but all tasks follow the same transition rule. Defining a new function for every record is often unnecessary. JavaScript lets an object delegate missing property lookups to another object through its prototype chain.

A class provides syntax for creating instances and defining shared methods. Constructing a Task gives the instance its own data properties. A method declared in the class body normally lives on Task.prototype. When the engine evaluates task.finish, it checks the instance and then follows its prototype chain until it finds a property or reaches the end.

## Lookup and invocation answer different questions

Lookup identifies which function to call. Invocation determines which instance that function operates on. Two instances can find the very same function while passing different receivers. Assigning an own property with the same name hides the inherited value. Deleting the own property can reveal the inherited one again.

A subclass can specialize a transition while delegating common work with super. Use inheritance when a caller can sensibly treat the specialized object as the base type under the published contract. If the alternative behavior varies independently of the task, passing a policy object may be easier to test.

```dot
"task A" -> "Task.prototype"
"task B" -> "Task.prototype"
"Task.prototype" -> "shared finish method"
"task A" -> "own done = true"
"task B" -> "own done = false"
```

## Worked example

The transition returns whether it actually changed state. A second completion request is a valid no-op. The example then introduces an accidental own property called finish, reproducing a name collision that can occur when an unvalidated record is copied into an instance.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
class Task {
  constructor(name) {
    if (!name.trim()) throw Error("missing name");
    this.name = name;
    this.done = false;
  }
  finish() {
    if (this.done) return false;
    this.done = true;
    return true;
  }
}
const a = new Task("Read"), b = new Task("Write");
assert.equal(Object.getPrototypeOf(a), Task.prototype);
console.log(a.finish === b.finish, Object.hasOwn(a, "finish"));
console.log(a.finish(), a.finish(), b.done);
assert.equal(a.done, true);
assert.equal(b.done, false);
b.finish = "imported field";
assert.throws(() => b.finish(), TypeError);
delete b.finish;
assert.equal(b.finish(), true);
assert.throws(() => new Task(" "), /missing name/);
console.log(b.done, Object.hasOwn(b, "done"));
```

```text
true false
true false false
true true
```

## Reading the result

The equality test compares function identity. The second flag shows the method is absent from the instance's own keys. The next line reports a successful change, a repeated no-op and an untouched second instance. Restoring lookup on B changes only B.

Ordinary lookup conceptually visits up to the chain depth, though engines can optimize common shapes. Sharing a method reduces per-instance function allocation. Storing a mutable array on the prototype has the opposite consequence for isolation. Every instance can reach the same array until it shadows that property. Initialize mutable collections per instance and map imported fields explicitly.

## Interview questions

### How does Object.hasOwn differ from the in operator?

The first checks only the receiver's own properties. The second can find inherited properties too. An inherited method can therefore exist without appearing in the own keys.

### Why did deleting a property restore the method?

It removed the shadowing entry. The original method was still present on the prototype throughout the experiment.

### What changes after a JSON round trip?

Regular JSON preserves selected data values and loses the class prototype. Reconstruct a validated instance or use plain records with separate pure functions.

## Revision

Own data gives each task its state. Prototype lookup supplies shared methods and the call site identifies which instance changes.
