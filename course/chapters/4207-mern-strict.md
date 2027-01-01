{"id": "mern-strict", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Strict compiler settings", "level": "Intermediate", "tags": ["Make missing rows and omitted fields visible during review", "TypeScript and tooling"], "prerequisites": "Optional properties, narrowing and array indexes", "related": ["mern-narrowing", "mern-interfaces"], "sources": {"TypeScript: TSConfig Option: strict": "https://www.typescriptlang.org/tsconfig/strict.html", "TypeScript: TSConfig Option: noUncheckedIndexedAccess": "https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html", "TypeScript: Documentation - Object Types": "https://www.typescriptlang.org/docs/handbook/2/objects.html"}, "date": "2027-01-01"}

## Make missing rows and omitted fields visible during review

A task editor assumes the first row always exists and that every patch contains a deadline. On an empty workspace it tries to read a property of undefined. Later a patch that changes only the title accidentally clears a deadline. Both failures arise from confusing absence with a real value.

Strict checking enables a family of checks including strict null handling and detection of implicit any in many contexts. Start there. Then turn on two additional options. Unchecked indexed access checking adds the possibility of undefined to ordinary array reads where a position might be missing. Exact optional property types distinguishes an omitted field from a field explicitly assigned undefined unless the declared type allows that value.

## Decide what omission means

The application contract gives a patch three choices. Leave the due field out to retain the old value. Send null to clear it. Send an integer day, including zero, to replace it. Checking property presence preserves these choices. A nullish fallback alone would lose the intentional clear. The diagram separates an absent task from an absent field on an existing task.

```dot
"Read row zero" -> "Empty workspace" [label="undefined"]
"Read row zero" -> "Patch" [label="task exists"]
"Patch" -> "Keep day" [label="omitted"]
"Patch" -> "Clear day" [label="null"]
"Patch" -> "Replace day" [label="number"]
```

## Worked example

Start with due day 4. Applying an empty patch returns 4. Clearing yields null. A value of zero means today and remains zero. With no row the patch cannot apply and the function returns undefined. The compiler-only probes deliberately try assigning undefined, assuming the first element exists and sending null into a required number.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
type Task = {due:number | null};
type Patch = {due?:number | null};

function update(rows:readonly Task[], patch:Patch): Task | undefined {
  const row = rows[0];
  if (!row) return undefined;
  if (!("due" in patch)) return row;
  return {due:patch.due};
}
function negativeChecks(rows:Task[]) {
  // @ts-expect-error noUncheckedIndexedAccess
  const first: Task = rows[0];
  // @ts-expect-error exactOptionalPropertyTypes
  const patch: Patch = {due:undefined};
  // @ts-expect-error strictNullChecks
  const day: number = null;
}
const rows = [{due:4}];
const kept = update(rows, {});
const clear = update(rows, {due:null});
const today = update(rows, {due:0});
if (kept !== rows[0] || clear?.due !== null || today?.due !== 0)
  throw Error("patch semantics changed");
console.log(kept?.due, clear.due, today.due);
console.log(update([], {}) === undefined ? "empty" : "unexpected");
```

```text
4 null 0
empty
```

## Reading the result

The probe function is checked even though it is never called. Omit the unchecked-index flag in a second compiler run. The first expected error becomes an unused directive, a diagnostic showing that the compiler now allows an unsafe read. Restore the original flags before treating the exercise as passed.

During migration, resolve missing-value errors at the boundary that knows the policy. A non-null assertion can silence the warning but leaves the empty input unchanged. A stricter build may take effort to adopt in existing code. Enable checks consistently in editors and CI to avoid disagreement.

## Interview questions

### What if the collection always has a first member?

Represent that requirement with a nonempty tuple type and validate incoming arrays before treating them as such. Ordinary arrays still need a guard.

### Does optional mean null is accepted?

An optional key can be absent. Null requires its own union member under strict null checks. In a JSON patch, missing and null can represent different commands.

### Why might a local check pass and CI fail?

Compare the compiler versions, project settings and files included. Run the same pinned compiler and explicit project in both places. Check that the editor opened the correct workspace.

## Revision

Separate absent rows, omitted fields and explicit clears. Keep strict checks reproducible and verify missing cases at runtime too.
