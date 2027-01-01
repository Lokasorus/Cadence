{"id": "mern-typed-client", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Build a typed API client", "level": "Advanced", "tags": ["Give the planner a typed HTTP boundary", "TypeScript and tooling"], "prerequisites": "Promises, generics, narrowing and HTTP responses", "related": ["mern-validation", "mern-generics", "mern-fetch"], "sources": {"TypeScript: Documentation - Generics": "https://www.typescriptlang.org/docs/handbook/2/generics.html", "TypeScript: Documentation - Narrowing": "https://www.typescriptlang.org/docs/handbook/2/narrowing.html", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"}, "date": "2027-01-01"}

## Give the planner a typed HTTP boundary

A task list calls Fetch, assumes success and casts the response to an array. A missing endpoint becomes a parsing error, a timeout looks like an empty list and a server returning the wrong fields crashes rendering. The caller needs to distinguish a genuine zero-result search from a failed request while staying independent of HTTP details.

Separate three responsibilities. A transport sends a URL and returns a Response. A generic request function checks the HTTP outcome and parses the body as unknown. An endpoint-specific decoder checks the value and supplies the result type. The request function's type parameter comes from the decoder. A caller cannot obtain a trustworthy Task array by merely naming a type.

## Define a small failure vocabulary

The client represents outcomes with a discriminated union. Failures before a Response are transport failures. A non-success response preserves its status. A body that cannot be read as a usable task list is a payload failure. This coarse policy deliberately groups parsing and schema errors for the UI. A diagnostic system could separate them while avoiding raw payload logging. The success path assumes a JSON body even when there are no matches.

```dot
"Search term" -> "URL parameters" [label="encode"]
"URL parameters" -> "Transport" [label="GET"]
"Transport" -> "Network failure" [label="reject"]
"Transport" -> "Check status" [label="response"]
"Check status" -> "HTTP failure" [label="non-success"]
"Check status" -> "Task decoder" [label="JSON"]
"Task decoder" -> "Typed list" [label="validated"]
```

## Worked example

Search for C++ followed by a space and an ampersand. Building the URL by concatenation can change plus signs to spaces or split the query into parameters. The test transport reads the decoded query back and verifies it matches the original. It returns one valid task first, then an empty list, status 503, an invalid row and a rejected promise. Follow the different return paths in the diagram. A final malformed JSON case checks the body reader itself.

## Implementation

Save as `demo.mts` in a fresh directory. Use Node.js 26.7 and npm 11. Run `npm install --save-dev --save-exact typescript@7.1.2` then `npx tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target es2023 --module nodenext demo.mts`. A clean check prints nothing. Run `node demo.mts` for the result. Remove the lab directory after use.

```typescript
type Task = {id:number; title:string};
type Result<T> =
  | {kind:"ok"; data:T}
  | {kind:"http"; status:number}
  | {kind:"network" | "payload"};
type Send = (url:URL) => Promise<Response>;

async function get<T>(url:URL, decode:(body:unknown) => T,
                      send:Send = fetch): Promise<Result<T>> {
  let response: Response;
  try { response = await send(url); }
  catch { return {kind:"network"}; }
  if (!response.ok) return {kind:"http", status:response.status};
  try {
    const body: unknown = await response.json();
    return {kind:"ok", data:decode(body)};
  } catch { return {kind:"payload"}; }
}

function tasks(body:unknown): Task[] {
  if (!Array.isArray(body)) throw Error("list");
  return body.map((row:unknown) => {
    if (typeof row !== "object" || !row ||
        !("id" in row) || typeof row.id !== "number" ||
        !Number.isSafeInteger(row.id) || row.id < 1 ||
        !("title" in row) || typeof row.title !== "string" ||
        !row.title.trim()) throw Error("bad row");
    return {id:row.id, title:row.title.trim()};
  });
}

const fixtures: [Send,string][] = [
  [async () => Response.json([{id:1,title:" Grid "}]), "Grid"],
  [async () => Response.json([]), "empty"],
  [async () => new Response(null,{status:503}), "HTTP 503"],
  [async () => Response.json([{id:1,title:false}]), "payload"],
  [async () => { throw Error("offline"); }, "network"],
  [async () => new Response("{"), "payload"]
];
for (const [send, expected] of fixtures) {
  const query = "C++ &";
  const url = new URL("/tasks","https://planner.invalid");
  url.searchParams.set("q",query);
  let observed = "";
  const result = await get(url, tasks, async request => {
    observed = new URL(request.href).searchParams.get("q") ?? "";
    return send(request);
  });
  const label = result.kind === "ok" ? result.data[0]?.title ?? "empty"
    : result.kind === "http" ? "HTTP " + result.status : result.kind;
  if (observed !== query || label !== expected) throw Error(expected);
  console.log(label);
}
```

```text
Grid
empty
HTTP 503
payload
network
payload
```

## Reading the result

All six calls inject a local transport. They exercise real URL encoding and Response decoding without contacting a server. The HTTP branch runs before JSON parsing, so the 503 with no body still reports its status. An invalid row rejects the entire list. This avoids displaying a misleading partial count.

Validating every row costs linear time and a second list of normalized objects. Bound page sizes for large results. A real client also needs a timeout, explicit cancellation semantics and a retry policy. Catching every decoder exception here can conceal a programming error. During development preserve the original cause and distinguish known validation failures.

## Interview questions

### Why accept a decoder instead of returning a generic cast?

The decoder supplies runtime evidence and determines the inferred success type. A cast alone cannot check fields that arrived from a different deployment.

### How should a 204 response behave?

This endpoint promises a JSON array, so a missing body produces a payload failure. For a delete endpoint use a separate no-content contract and check the allowed success status.

### What integration bugs can these fixtures miss?

A real server may use another parameter name, send incorrect headers or enforce permissions differently. Add a local API test covering actual routes and an in-browser journey for browser credential and origin behavior.

## Revision

Encode queries through URL APIs. Keep transport, HTTP and payload outcomes distinct. Infer successful data from a decoder and state which boundaries the fixture bypasses.
