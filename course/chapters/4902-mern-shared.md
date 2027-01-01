{"id": "mern-shared", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Share schemas across boundaries", "level": "Intermediate", "tags": ["Share the request contract without bundling the server", "Full stack integration"], "prerequisites": "Zod validation, React forms and JSON", "related": ["mern-schemas", "mern-connect"], "sources": {"Basic usage | Zod": "https://zod.dev/basics", "Defining schemas | Zod": "https://zod.dev/api", "JavaScript modules - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules"}, "date": "2027-01-01", "project": true}

## Share the request contract without bundling the server

A title of thirty characters is accepted by the React form and rejected by the Express endpoint. Each team copied a length rule and only one copy was changed. Sharing a small data contract can remove that disagreement when both applications use JavaScript. Server validation remains essential because requests can come from other clients or older bundles.

A schema module is a file whose exports describe the accepted shape. It has no database connection, environment configuration, filesystem access or Express initialization. Both builds import it. Vite includes the browser-compatible schema in the client dependency graph. Node loads the same source module in its own process. They share a definition without sharing mutable memory.

## Validate both directions

The client parses its draft to provide immediate feedback. The API parses the incoming representation again before assigning an ID. A separate response schema describes what the server promises to return. Reusing the request's strict object for the response would reject the new ID. The diagram separates input normalization, the trusted write and the output check.

```dot
"Form" -> "Draft schema" [label="trim and check"]
"Draft schema" -> "POST" [label="valid title"]
"POST" -> "Server schema" [label="validate again"]
"Server schema" -> "201" [label="assign id"]
"201" -> "Result schema" [label="id and title"]
"Server schema" -> "422" [label="bad input"]
```

## Worked example

Submit spaces. The browser detects an empty trimmed title and avoids a request. Submit padded Grid and inspect the request body. It now contains only title Grid. The response includes ID 1. The browser parses it and displays Saved Grid. A direct request with a numeric title is independently rejected by the server even though the UI would normally submit text.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-shared`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Ready
```

## Reading the result

A direct API validation test is indispensable. Otherwise a passing invalid-form test could mean the server never saw any malformed data. The explicit output schema also detects an incompatible deployment. If the server committed before the client rejected the reply, the user needs reconciliation before retrying a non-idempotent creation.

Sharing a runtime validator adds browser code. For very small clients compare its cost with generated validators or narrow local checks plus a documented API. Keep sensitive rules such as workspace membership in the service. The schema only establishes the structure of the supplied data.

## Interview questions

### Does a shared file guarantee all clients use the same version?

An installed or cached bundle can predate the new service. Maintain backward compatibility during a rollout and test the old contract where needed.

### Why transmit parsed data instead of the raw draft?

Parsing applies normalization. Sending the original value could reintroduce spaces or unexpected fields. Reapply validation on the server even if the current client already normalized it.

### What if the response gains a harmless optional field?

This strict result can reject unfamiliar fields. Decide whether response consumers should ignore additions while keeping requests strict. Reflect the compatibility choice in both schema and tests.

## Revision

Share a small environment-independent contract, validate at the service and check returned data. Exercise both the browser and a direct caller.
