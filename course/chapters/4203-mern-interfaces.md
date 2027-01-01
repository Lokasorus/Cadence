{"id": "mern-interfaces", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Interfaces and structural typing", "level": "Intermediate", "tags": ["Let two screens share a renderer without sharing a model", "TypeScript and tooling"], "prerequisites": "Function signatures and object references", "related": ["mern-inference", "mern-immutable"], "sources": {"TypeScript: Documentation - Type Compatibility": "https://www.typescriptlang.org/docs/handbook/type-compatibility.html", "TypeScript: Documentation - Object Types": "https://www.typescriptlang.org/docs/handbook/2/objects.html", "TypeScript: Documentation - Everyday Types": "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html"}, "date": "2027-01-01"}

## Let two screens share a renderer without sharing a model

The planner stores tasks with private notes and due dates. A search endpoint returns just an ID and title plus a relevance score. Both screens need the same compact label. Requiring the entire planner record would force search to invent fields. Accepting an arbitrary object would give the renderer no guarantee that a title exists.

An interface names a required shape. TypeScript's structural compatibility generally allows a value wherever it supplies the required members with compatible types. The producer need not declare that it implements the interface. Make the label's input describe only what the renderer reads. Readonly prevents the renderer from assigning through those properties during type checking.

## Compatibility is different from projection

An object can satisfy a smaller interface and still carry extra runtime properties. Passing a private record to a public serializer under a narrower type can therefore disclose fields. To construct a smaller payload, create a fresh object containing only the selected values. In the diagram both full inputs can reach the label function directly, but only the explicit projection feeds the public payload.

```dot
"Private task" -> "Label function" [label="id and title"]
"Search hit" -> "Label function" [label="same shape"]
"Private task" -> "Projection" [label="copy two fields"]
"Projection" -> "Shared JSON" [label="no note"]
```

## Worked example

A task with ID 7 and a synthetic note satisfies the interface. So does hit 9 with a score. Both render. Serializing the task through a variable annotated as Summary still includes the note because no allocation occurred. The projection retains only ID 7 and its title. A blank title is structurally valid, so the renderer supplies a display fallback.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
interface Summary {
  readonly id: number;
  readonly title: string;
}
function label(row: Summary): string {
  return row.id + " " + (row.title.trim() || "Untitled");
}
function project(row: Summary): Summary {
  return {id:row.id, title:row.title};
}

const task = {id:7, title:"Queues", note:"local draft"};
const hit = {id:9, title:"Trees", score:0.8};
const view: Summary = task;
if (!("note" in view)) throw Error("unexpected copy");
const shared = project(task);
if ("note" in shared || shared === task) throw Error("projection failed");
if (false) {
  // @ts-expect-error A required member is misspelled.
  label({id:3, titel:"Grid"});
  // @ts-expect-error Direct literals get excess property checks.
  label({id:4, title:"Map", score:1});
}
console.log(label(task), label(hit));
console.log(label({id:0, title:" "}));
console.log(JSON.stringify(shared));
```

```text
7 Queues 9 Trees
0 Untitled
{"id":7,"title":"Queues"}
```

## Reading the result

Fresh object literals receive additional excess property checks in this context. A previously inferred variable like hit is checked for the required shape and passes. These rules can catch a typo during construction. They do not enforce exact runtime keys across every path.

The projection does constant work for these two primitive fields and creates a fresh record. If the title becomes a nested object, decide which subfields can leave the system. A shallow projection may still share nested values. Apply authorization in the service before selecting any fields for a caller.

## Interview questions

### Must the search team import Summary to create its results?

No. Independently defined values can be compatible. A shared contract can still help coordinate changes across teams.

### Why did adding an optional field change the display?

Reading an optional value can yield undefined. Define a fallback or narrow it before use. If an empty string is meaningful, use a nullish fallback rather than truthiness.

### How would you distinguish task IDs from equally shaped course IDs?

Include different literal tags in the respective ID objects or introduce branded types through checked constructors. Validate incoming IDs at runtime because type distinctions are erased.

## Revision

Design interfaces around consumer needs. Separate static compatibility, literal typo checks and explicit runtime selection of public fields.
