{"id": "mern-callbacks", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Functions callbacks and this", "level": "Intermediate", "tags": ["Keep a method's receiver when passing it as a callback", "JavaScript fundamentals"], "prerequisites": "Functions, objects and lexical scope", "related": ["mern-closures", "mern-scope"], "sources": {"this - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this", "Functions - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions", "Array.prototype.map() - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map"}, "date": "2027-01-01"}

## Keep a method's receiver when passing it as a callback

A catalogue formatter works as `catalogue.label("SQL")`. Passing the same function to Array.map fails while reading the catalogue prefix. The function body has not changed. Its invocation has. A callback is a function another piece of code calls according to its own calling convention.

A normal method call supplies the object before the dot as the receiver. Inside a regular function, this can refer to that receiver. Evaluating the property separately retrieves the function value without binding it permanently to the original object. A plain call in an ES module uses undefined for this unless a receiver is supplied. Reading a property of undefined then raises a TypeError.

## Choose where the receiver comes from

A wrapper arrow such as `name => catalogue.label(name)` performs a method call every time the wrapper runs. An explicit bind constructs a function associated with the current receiver and target function. Array.map also accepts a second argument that supplies this to regular callbacks. Arrow functions use the enclosing lexical this, so passing a different receiver cannot change their this binding.

A second mismatch can arise from arguments. Array.map supplies an element, index and the array. A function that accepts an optional second parameter can accidentally interpret the index as a configuration value. A one-argument wrapper expresses which value should cross the boundary.

```dot
"catalogue.label" -> "function value"
"function value" -> "plain callback" -> "missing receiver"
"function value" -> "bind catalogue" -> "read prefix"
"wrapper" -> "method invocation" -> "read prefix"
```

## Worked example

The initial prefix is Core. Format two topics with each approach, then change the prefix to Review. The bound function keeps the original object reference and observes the new property. Finally replace the method itself. The wrapper and the bound function now select different implementations.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
const catalogue = {
  prefix: "Core",
  label(name) { return this.prefix + " / " + name; }
};
const names = ["SQL", "OS"];
const bound = catalogue.label.bind(catalogue);
const wrapped = name => catalogue.label(name);
assert.throws(() => names.map(catalogue.label), TypeError);
assert.deepEqual(names.map(bound), names.map(catalogue.label, catalogue));
console.log(names.map(wrapped).join(", "));
catalogue.prefix = "Review";
console.log(bound("SQL"));
catalogue.label = name => name.toLowerCase();
assert.equal(bound("OS"), "Review / OS");
assert.equal(wrapped("OS"), "os");
assert.deepEqual([].map(bound), []);
console.log(bound("OS"), wrapped("OS"));
```

```text
Core / SQL, Core / OS
Review / SQL
Review / OS os
```

## Reading the result

The failed call happens only when map invokes the callback. An empty list performs no invocation and can hide the defect. A nonempty fixture is essential. Mutation of the prefix is visible through a bound object, while replacement of the method leaves the original bound function intact.

Mapping n titles calls the callback n times for this dense array and allocates a result array. Binding once provides a stable function identity. This matters for listener removal, since a new call to bind creates a different function. Retain the original bound reference for cleanup.

## Interview questions

### Why does destructuring a method cause similar trouble?

It retrieves the function without the method-call receiver. Supply a wrapper or bind the receiver explicitly.

### Can an arrow method read its object through this?

An arrow defined in an object literal takes this from its surrounding scope. Use a regular method when callers should choose the receiver.

### When is a wrapper preferable to bind?

Choose a wrapper when invocation should look up a replacement method or adapt arguments. Binding suits a stable target with a fixed receiver.

## Revision

Identify the caller, receiver and argument list separately. Test a nonempty collection and keep stable callback identities when cleanup depends on them.
