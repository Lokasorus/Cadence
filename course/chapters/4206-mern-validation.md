{"id": "mern-validation", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Runtime validation of external data", "level": "Intermediate", "tags": ["Turn untrusted JSON into a checked task", "TypeScript and tooling"], "prerequisites": "Narrowing, object shapes and JSON", "related": ["mern-interfaces", "mern-fetch"], "sources": {"TypeScript: Documentation - TypeScript 3.0": "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-0.html", "TypeScript: Documentation - Narrowing": "https://www.typescriptlang.org/docs/handbook/2/narrowing.html", "TypeScript: Documentation - More on Functions": "https://www.typescriptlang.org/docs/handbook/2/functions.html"}, "date": "2027-01-01"}

## Turn untrusted JSON into a checked task

A backend upgrade changes the done field from boolean false to the string false. A frontend assertion promises the response is a Task. The checkbox appears checked because a nonempty string is truthy. The compiler trusted the programmer. The network supplied a different value.

Treat the parsed value as unknown. This allows any incoming shape but prevents property use until evidence is available. Validate one layer at a time. Syntax determines whether the body is JSON. Shape determines whether it describes the required fields. Domain rules reject structurally correct values such as a blank title or an identifier outside the safe integer range.

## Return a value with a smaller surface

The decoder constructs a new Task after the checks. Extra response fields are ignored so a server can add optional information without breaking this consumer. A strict configuration file might reject unknown keys to catch misspellings. State the policy instead of accidentally forwarding everything. In the diagram a successful parse still has several opportunities to fail before the record enters the planner.

```dot
"JSON text" -> "Unknown value" [label="parse"]
"Unknown value" -> "Record" [label="exclude null and arrays"]
"Record" -> "Validated fields" [label="test types and ranges"]
"Validated fields" -> "Fresh task" [label="trim title"]
"Record" -> "Field error" [label="wrong done type"]
```

## Worked example

The first fixture contains ID 7, a padded title, boolean false and an extra internal field. Projection retains three fields, trims the title and leaves false unchanged. The second fixture quotes false, so the decoder must fail on done. Null cannot be a task. An incomplete opening brace fails before any field checks. The last fixture is structurally correct but has no usable title.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
type Task = {id:number; title:string; done:boolean};

function decode(text:string): Task {
  let item: unknown;
  try { item = JSON.parse(text); }
  catch { throw Error("bad JSON"); }
  if (typeof item !== "object" || item === null || Array.isArray(item))
    throw Error("expected record");
  if (!("id" in item) || typeof item.id !== "number" ||
      !Number.isSafeInteger(item.id) || item.id < 1)
    throw Error("invalid id");
  if (!("title" in item) || typeof item.title !== "string" ||
      !item.title.trim()) throw Error("invalid title");
  if (!("done" in item) || typeof item.done !== "boolean")
    throw Error("invalid done");
  return {id:item.id, title:item.title.trim(), done:item.done};
}

const task = decode('{"id":7,"title":" Grid ","done":false,"internal":1}');
if ("internal" in task || task.done || task.title !== "Grid")
  throw Error("bad projection");
console.log(JSON.stringify(task));
const failures: [string,string][] = [
  ['{"id":7,"title":"Grid","done":"false"}',"invalid done"],
  ["null","expected record"], ["{","bad JSON"],
  ['{"id":1,"title":" ","done":true}',"invalid title"],
  ['{"id":0}',"invalid id"]
];
for (const [input, expected] of failures) {
  let reason = "";
  try { decode(input); } catch (e) {
    if (e instanceof Error) reason = e.message;
  }
  if (reason !== expected) throw Error("missed " + expected);
  console.log(reason);
}
```

```text
{"id":7,"title":"Grid","done":false}
invalid done
expected record
bad JSON
invalid title
invalid id
```

## Reading the result

A typeof object test alone would admit null and arrays. Checking membership before reading each field lets the checker refine the type. The validation order determines which error is returned for a record with several problems. A bulk importer might collect all field errors and row numbers for correction instead.

JSON parsing allocates the full tree before these checks. Limit input size at the transport boundary. For dozens of endpoints a maintained schema validator can reduce duplicated rules. Track schema versions and test the specific transformations the consumer depends on.

## Interview questions

### Why choose unknown over any?

Unknown requires evidence before ordinary operations. Any permits unchecked property access that can propagate through later calculations. Narrow unknown once at the edge.

### Can a type predicate lie?

A manually written predicate can return true for the wrong input. Test malformed fixtures and keep the validation and returned type together. For conversions, return a new value explicitly.

### How would you support both numeric and string IDs during migration?

Define the accepted decimal grammar and reject unsafe conversions. Check whether leading zeros carry meaning. If they do, choose a canonical string representation before merging records.

## Revision

Separate syntax, shape and domain rules. Build a trusted task explicitly and test malformed, missing and misleading values.
