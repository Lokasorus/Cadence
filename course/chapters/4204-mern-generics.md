{"id": "mern-generics", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Generic functions and constraints", "level": "Intermediate", "tags": ["Build an index that remembers the original row type", "TypeScript and tooling"], "prerequisites": "Interfaces, arrays and maps", "related": ["mern-interfaces", "mern-collections"], "sources": {"TypeScript: Documentation - Generics": "https://www.typescriptlang.org/docs/handbook/2/generics.html", "TypeScript: Documentation - Object Types": "https://www.typescriptlang.org/docs/handbook/2/objects.html"}, "date": "2027-01-01"}

## Build an index that remembers the original row type

A task lookup needs the deadline. A course lookup needs the department. Both loop over rows, check for duplicate IDs and populate a Map. Copying the loop means fixing duplicate handling twice. Giving the loop a single input type with just an ID makes it difficult for callers to recover their extra fields safely.

A generic function declares a type parameter. At a call site the compiler can infer that parameter from the argument. Reusing the parameter in the return type preserves a relationship between input and output. A constraint limits what may be supplied and gives the implementation a minimum set of operations it can safely use.

## Connect the key to the row

The constraint below says each row has an id that is a string or number. The indexed access type `T["id"]` retrieves that property type from the particular T. For tasks it resolves to number. For courses it resolves to string. Both calls share one JavaScript implementation. The diagram shows the type information flowing into two distinct lookup results.

```dot
"Task with day" -> "indexById" [label="numeric id"]
"Course with dept" -> "indexById" [label="string id"]
"indexById" -> "Task map" [label="number to task"]
"indexById" -> "Course map" [label="string to course"]
```

## Worked example

Insert task 8 with due day 3. Looking up number 8 yields the entire task, including day. Looking up 9 yields undefined. The course index maps CS to a department string inside its record. A second task with ID 8 would overwrite the first in an ordinary Map. Test membership before inserting and reject the ambiguous dataset.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
function indexById<T extends {id:string | number}>(
  rows: readonly T[]
): ReadonlyMap<T["id"], T> {
  const result = new Map<T["id"], T>();
  for (const row of rows) {
    if (result.has(row.id)) throw Error("duplicate " + row.id);
    result.set(row.id, row);
  }
  return result;
}
const tasks = indexById([{id:8, day:3}]);
const courses = indexById([{id:"CS", dept:"Computing"}]);
if (false) {
  // @ts-expect-error Wrong key type.
  tasks.get("8");
  // @ts-expect-error No identifying field.
  indexById([{day:1}]);
}
console.log(tasks.get(8)?.day, courses.get("CS")?.dept);
console.log(tasks.get(9) ?? "missing");
if (indexById<{id:number}>([]).size !== 0) throw Error("empty index");
let error = "";
try { indexById([{id:8}, {id:8}]); }
catch (e) { if (e instanceof Error) error = e.message; }
if (error !== "duplicate 8") throw Error("lost duplicate");
console.log(error);
```

```text
3 Computing
missing
duplicate 8
```

## Reading the result

An empty array gives the checker little information, so the empty case supplies a type argument explicitly. The result exposes a read-only map API. It still points at the original rows. Changing an ID through an alias makes the stored key inconsistent with the record. Treat identifiers as stable or rebuild the index after changes.

Building a typical hash index takes expected linear time and one entry per row. For a single lookup a direct find avoids the allocation. Repeated lookups can justify the index. No generic type can prove uniqueness for these arbitrary arrays, so keep the runtime check.

## Interview questions

### Why avoid returning just the constraint?

The constraint mentions only id. A return value typed that way hides day and department. Use the actual T to retain them.

### Why does get still require a missing branch?

The type restricts the kind of key, not which values have been inserted. A lookup that must succeed can wrap get and throw a descriptive error on absence.

### What if another collection uses slug as its key?

Accept a selector from T to a second parameter K and return a map from K to T. Keep the duplicate policy explicit and document whether keys are normalized before indexing.

## Revision

Constrain only what the implementation needs. Preserve the caller's row and key types in the result. Enforce data invariants during execution.
