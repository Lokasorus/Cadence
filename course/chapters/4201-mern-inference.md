{"id": "mern-inference", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Type inference and annotations", "level": "Beginner", "tags": ["Find a string in a total before the planner runs", "TypeScript and tooling"], "prerequisites": "JavaScript values, arrays and callbacks", "related": ["mern-values", "mern-arrays"], "sources": {"TypeScript: Documentation - Everyday Types": "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html", "Modules: TypeScript | Node.js v26.15.1 Documentation": "https://nodejs.org/api/typescript.html"}, "date": "2027-01-01"}

## Find a string in a total before the planner runs

A learner enters 15 and 20 minutes in two form fields. The dashboard displays 01520. JavaScript accepted both additions because the values were strings. A useful type boundary states that the total function accepts numbers and holds the form parser responsible for producing them.

TypeScript can infer a type from an initializer. It sees a number in a local accumulator initialized with zero. It also infers callback parameter types from context. In a map on an array of strings, the current item is a string. An annotation explicitly states a type. Annotating the input and result of a shared function documents what callers can rely on and catches unintended changes to that promise.

## Check and execute separately

Type checking examines possible uses before execution. Node can strip erasable TypeScript syntax when running this file. It does not perform the type check for you. The left path in the diagram is a call that must fail compilation. The right path does real conversion and still needs runtime rules because a negative or non-finite value belongs to the number type too.

```dot
"Text fields" -> "total" [label="type error",style=dashed]
"Text fields" -> "Parse minutes" [label="validate digits"]
"Parse minutes" -> "number array" [label="convert"]
"number array" -> "total" [label="accepted"]
"total" -> "35 minutes" [label="sum"]
```

## Worked example

For the valid case the parser trims the second string and verifies both contain decimal digits. Conversion produces 15 and 20. The accumulator advances from zero through 15 to 35. Empty input leaves it at zero. A blank field must fail before conversion because Number on whitespace would return zero. This exercise limits each session to a day and assumes a small list.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
function minutes(raw: string): number {
  const s = raw.trim();
  if (!/^\d+$/.test(s)) throw Error("expected digits");
  const n = Number(s);
  if (n > 1440) throw Error("over one day");
  return n;
}
function total(values: readonly number[]): number {
  let sum = 0;
  for (const value of values) sum += value;
  return sum;
}

const fields = ["15", " 20 "];
const values = fields.map(field => minutes(field));
if (false) {
  // @ts-expect-error Text fields need conversion.
  total(fields);
}
if (total([]) !== 0 || total(values) !== 35) throw Error("bad sum");
console.log("minutes", total(values));
for (const sample of [" ", "1441"]) {
  let message = "";
  try { minutes(sample); }
  catch (e) { if (e instanceof Error) message = e.message; }
  if (!message) throw Error("invalid field accepted");
  console.log(message);
}
```

```text
minutes 35
expected digits
over one day
```

## Reading the result

The unreachable call is a negative type test. Removing its directive reveals the string array mismatch. If someone weakens the parameter so the mistake compiles, the unused directive becomes an error. The runtime tests separately exercise bad values that are perfectly valid strings.

Reading the list twice for parsing and summation takes linear time and allocates a second array. Keep that array when later screens reuse converted values. For a streaming import, parse and accumulate in one pass. Avoid a type assertion as a shortcut because it would leave the strings untouched at runtime.

## Interview questions

### Why annotate a return value when it can be inferred?

An exported result is a contract. An accidental formatted string in one branch would otherwise broaden the inferred type. A short internal helper can rely on inference.

### Will readonly protect the original list from every change?

It prevents writes through this typed view. Another mutable alias could still change the array. Copy data when ownership must transfer independently.

### Can the checker distinguish minutes from seconds?

Both are numbers here. Introduce unit-bearing objects at boundaries and a named conversion. For values from JSON, validate the unit tag and amount before trusting that type.

## Revision

Annotate shared boundaries, infer local details and parse external text explicitly. Run the checker separately from the executable.
