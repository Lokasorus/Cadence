{"id": "mern-openapi", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "OpenAPI contracts and evolution", "level": "Advanced", "tags": ["Detect a response change before a client breaks", "Express and API design"], "prerequisites": "HTTP status codes, JSON schema and integration tests", "related": ["mern-schemas", "mern-resources"], "sources": {"OpenAPI Specification v3.1.1": "https://spec.openapis.org/oas/v3.1.1.html", "SwaggerParser class | swagger-parser": "https://apidevtools.com/swagger-parser/swagger-parser.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html"}, "date": "2027-01-01", "project": true}

## Detect a response change before a client breaks

The service starts returning numeric task IDs while a mobile client still expects strings. Both releases compile independently. The request succeeds with status 200, but lookup keys stop matching. An API contract makes this boundary reviewable before either release is shipped.

OpenAPI describes paths, operations, parameters and responses in a machine-readable document. A response declaration maps an HTTP status to a description and potentially one or more media types with schemas. An operation ID gives tooling a stable name for an operation. This exercise uses OpenAPI 3.0.3, a small JSON-compatible object and a local structural validator. Its features are intentionally limited to simple objects, strings and arrays.

## Verify the document and its implementation separately

A document validator can detect missing required specification fields. It does not call your application to establish that every real response conforms. Supertest therefore requests the documented endpoint. A small explicit assertion checks the two required fields and their primitive types. The diagram links the declared schema and the returned JSON at this assertion. It also tests a deliberately broken response fixture.

```dot
"OpenAPI document" -> "Validate structure" [label="parser"]
"Validate structure" -> "Declared item" [label="200 JSON"]
"Express route" -> "Observed item" [label="real GET"]
"Declared item" -> "Compare" [label="required strings"]
"Observed item" -> "Compare" [label="id and title"]
"Compare" -> "Reject drift" [label="numeric id"]
```

## Worked example

GET /v1/tasks returns one object with ID string 7 and title Grid. The contract requires both as strings. A new optional color property is tolerated by this consumer. Changing the ID to number 7 fails. Removing the title fails even if the ID is correct. Separately remove the mandatory info field from a copy of the specification. The document validator should reject it before any application response is considered.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-openapi`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
listTasks 200 [{"id":"7","title":"Grid"}]
missing field and changed type detected
```

## Reading the result

Empty arrays are legal here. Testing only an empty array would miss a changed item type, so retain a populated response. The helper is deliberately limited to this schema. It cannot enforce arbitrary nesting, references, nullable fields or numeric constraints. Use an appropriate response validator for a larger contract and cover documented errors as well as success.

The document version identifies the description release. A path prefix identifies the API family clients call. Changing a version string alone does not make a breaking change safe. Preserve old fields during migration, test existing consumers and communicate retirement separately.

## Interview questions

### Is adding a property always compatible?

This consumer ignores extra fields, so color works here. A strict client rejecting unknown properties may still break. Test representative real consumers before deciding.

### What does document validation miss?

A well-formed contract can describe the wrong status, content type or field values. Exercise the running handler and compare its output to the declared operation.

### How would you migrate a string ID to another representation?

Preserve the original contract while introducing a new field or version with explicit conversion rules. Test leading zeros and large values. Retire the old contract only after clients have migrated.

## Revision

Validate the specification itself, exercise the implementation and check compatibility with populated and malformed fixtures. Document exactly how much schema coverage the test provides.
