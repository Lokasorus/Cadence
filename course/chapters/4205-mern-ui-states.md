{"id": "mern-ui-states", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Discriminated unions for UI state", "level": "Intermediate", "tags": ["Keep loading, failure and content mutually consistent", "TypeScript and tooling"], "prerequisites": "Union narrowing and exhaustive branching", "related": ["mern-narrowing", "mern-cancel"], "sources": {"TypeScript: Documentation - Narrowing": "https://www.typescriptlang.org/docs/handbook/2/narrowing.html", "TypeScript: Documentation - Everyday Types": "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html"}, "date": "2027-01-01"}

## Keep loading, failure and content mutually consistent

A search screen uses loading, hasError and hasData booleans. A failed retry leaves all three true. One developer gives the spinner priority, another shows the old rows and a third displays only the error. The real disagreement is what states the product allows.

Three independent booleans can encode eight combinations. This first-load screen recognizes four states. Idle has no request. Loading remembers which request is active. Success owns a list that may be empty. Failure owns a message. A discriminated union gives each variant a common field with a different literal value. Checking that field tells the compiler which payload is present.

## Represent transitions explicitly

A render function describes one state. A transition function decides how a response changes that state. Checking only the tag cannot prevent an old request from completing a new load. Include the request ID in the loading variant and compare it with each incoming response. The loop in the diagram returns stale results to exactly the same state.

```dot
"Idle" -> "Loading 2" [label="start"]
"Loading 2" -> "Loading 2" [label="ignore result 1"]
"Loading 2" -> "Success" [label="rows for 2"]
"Loading 2" -> "Failure" [label="error for 2"]
"Failure" -> "Loading 3" [label="retry"]
```

## Worked example

Start with request 2 in flight. An earlier completion for request 1 contains an old title. The reducer returns its input untouched. A failure for request 2 produces a retry message. Starting request 3 replaces that message with loading. Its empty array is a successful response, so the UI reports no matches. A final independent success shows one title.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
type Result =
  | {kind:"success"; rows:readonly string[]}
  | {kind:"failure"; message:string};
type State = {kind:"idle"} | {kind:"loading"; id:number} | Result;

function finish(state:State, id:number, result:Result): State {
  return state.kind === "loading" && state.id === id ? result : state;
}
function view(state:State): string {
  switch (state.kind) {
    case "idle": return "Search";
    case "loading": return "Loading " + state.id;
    case "success": return state.rows.join(", ") || "No matches";
    case "failure": return "Retry " + state.message;
    default: {
      const impossible: never = state;
      throw Error("unknown state " + String(impossible));
    }
  }
}
const active: State = {kind:"loading", id:2};
const stale = finish(active,1,{kind:"success",rows:["Old"]});
if (active !== stale) throw Error("stale completion");
const failed = finish(stale,2,{kind:"failure",message:"offline"});
const retry: State = {kind:"loading",id:3};
const empty = finish(retry,3,{kind:"success",rows:[]});
const ready: State = {kind:"success",rows:["Grid"]};
for (const s of [active,failed,retry,empty,ready]) console.log(view(s));
if (false) {
  // @ts-expect-error A failure must explain itself.
  view({kind:"failure"});
}
```

```text
Loading 2
Retry offline
Loading 3
No matches
Grid
```

## Reading the result

Every case returns, so reaching the default should be impossible. Adding a new kind without updating the switch leaves a value that cannot be assigned to never. The resulting compiler error directs the developer to an unhandled state. A cast could conceal this problem.

This model assumes nonempty titles and intentionally clears old rows on retry. If the product needs results visible during refresh, add a refreshing variant with both previous rows and an active request ID. A second loading flag would recreate the original ambiguity.

## Interview questions

### Why model empty results as success?

The request succeeded and returned a valid list of length zero. If empty results have unique actions or reasons, give that state its own tag and handle it exhaustively.

### Does a discriminated union validate JSON?

External bytes can describe impossible combinations. Decode and validate the payload before constructing a Result. Treat a parse failure as a separate boundary error.

### How would pagination change the request guard?

Different pages can be valid simultaneously. Associate completions with both query generation and page identity. Reset the active page set whenever the query changes.

## Revision

Name valid states, attach only the needed payload, guard transitions by request identity and use never to detect incomplete rendering.
