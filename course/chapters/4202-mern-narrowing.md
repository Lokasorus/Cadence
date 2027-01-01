{"id": "mern-narrowing", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Unions and narrowing", "level": "Beginner", "tags": ["Preserve a legitimate zero estimate", "TypeScript and tooling"], "prerequisites": "Basic annotations and equality", "related": ["mern-inference", "mern-values"], "sources": {"TypeScript: Documentation - Narrowing": "https://www.typescriptlang.org/docs/handbook/2/narrowing.html", "TypeScript: Documentation - Everyday Types": "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html"}, "date": "2027-01-01"}

## Preserve a legitimate zero estimate

A task duration may arrive as a number from the local store, a string from an input, or null when the user has no estimate. A truthiness test labels a zero-minute reminder as missing. Converting everything first also loses information because Number converts null to zero. Preserve the alternatives until the program knows which case it has.

A union describes a value that can belong to one of several types. Before a check, only operations valid for all remaining possibilities are safe. Narrowing means using evidence from control flow to exclude possibilities. A return in the null branch removes null from all later paths. A typeof check then permits string operations in just one branch. These checks are ordinary JavaScript and remain useful after type syntax disappears.

## Specify the input language

The product accepts whole minutes from zero through 480. The text form allows surrounding spaces and digits only. Decimal strings, exponent notation and negative signs are rejected even if JavaScript could convert some of them to integers. The number branch can contain NaN or Infinity and must be checked separately. Both paths converge on the same integer and range rule in the diagram.

```dot
"Input" -> "Unplanned" [label="null"]
"Input" -> "Trim digits" [label="string"]
"Input" -> "Integer check" [label="number"]
"Trim digits" -> "Integer check" [label="convert"]
"Integer check" -> "Display" [label="0 through 480"]
"Integer check" -> "Reject" [label="out of range"]
```

## Worked example

Start with null. The early return chooses unplanned. Numeric zero bypasses the text parser and passes the range check. The padded text 045 becomes 45. Empty text fails before conversion. A numeric 481 is an integer but exceeds the maximum. The tests include NaN because its typeof result is number even though it is unsuitable for a schedule.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
type Estimate = number | string | null;

function label(raw: Estimate): string {
  if (raw === null) return "unplanned";
  let n: number;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!/^\d+$/.test(text)) return "invalid";
    n = Number(text);
  } else {
    n = raw;
  }
  if (!Number.isInteger(n) || n < 0 || n > 480) return "invalid";
  return n + " min";
}

const cases: [Estimate, string][] = [
  [null,"unplanned"], [0,"0 min"], [" 045 ","45 min"],
  ["","invalid"], [481,"invalid"], [NaN,"invalid"],
  ["1e2","invalid"], [480,"480 min"]
];
for (const [input, expected] of cases) {
  const result = label(input);
  if (result !== expected) throw Error("bad case " + String(input));
  console.log(String(input).trim() || "(empty)", result);
}
```

```text
null unplanned
0 0 min
045 45 min
(empty) invalid
481 invalid
NaN invalid
1e2 invalid
480 480 min
```

## Reading the result

The declaration for n has no initial value. The compiler can see that every path reaching the integer check assigns it. Remove the else assignment to reveal a possible read before assignment. The tuple annotation on the cases also preserves the roles of the two positions, so a null expectation fails at compile time.

This routine assumes an earlier boundary has limited input to the declared union. If an API may supply arbitrary objects, begin with unknown and reject unsupported types. Text processing scans the input, so put a length limit on large imported fields.

## Interview questions

### Why compare against null directly?

It represents one specific state. A falsy check also matches zero and empty text. If undefined also meant missing, handle both intentionally and keep their meaning documented.

### Why can a narrowing disappear after assignment?

The new value may belong to another member of the union. Capture the checked value in a local constant before an asynchronous callback if later writes could change the original variable.

### How would you support half minutes?

Change both the accepted text grammar and numeric rule. Convert to integer seconds for storage and test boundaries such as 479.5 and 480.5. Keep the original missing-value rule.

## Revision

List input variants and assign each an explicit meaning. Narrow with runtime evidence. Make every valid branch reach the same domain checks.
