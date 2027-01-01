{"id": "mern-schemas", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Request schemas and validation", "level": "Intermediate", "tags": ["Validate a creation request before it reaches storage", "Express and API design"], "prerequisites": "JSON decoding and middleware order", "related": ["mern-validation", "mern-middleware"], "sources": {"Basic usage | Zod": "https://zod.dev/basics", "Defining schemas | Zod": "https://zod.dev/api", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html"}, "date": "2027-01-01", "project": true}

## Validate a creation request before it reaches storage

A mobile form sends minutes as the string 30. A batch importer sends a number. A third client includes an internal owner field by mistake. If the handler forwards the entire request body to storage, the stored shape depends on which client wrote it. Define one request contract and construct a smaller value for the service.

An HTTP body parser recognizes the media type and turns well-formed JSON into JavaScript values. It does not know the allowed task fields. A runtime schema describes those constraints. Zod's safeParse returns a success result with parsed data or a failure with issues. Use the validated data so transformations such as trimming actually reach the handler.

## Reject ambiguity at the edge

The contract accepts a title between one and eighty characters after trimming and an integer duration from one through 180 minutes. A strict object refuses unrecognized keys. The examples use an explicit media type check, a small JSON parser limit and a schema middleware. Different stages produce different statuses. A parser failure occurs before domain validation and should not be returned as a missing title.

```dot
"POST tasks" -> "Media check" [label="JSON required"]
"Media check" -> "Parser" [label="accepted"]
"Parser" -> "400" [label="broken syntax"]
"Parser" -> "Strict schema" [label="decoded value"]
"Strict schema" -> "422" [label="field errors"]
"Strict schema" -> "Create" [label="validated data"]
```

## Worked example

An input with padded Grid and numeric 30 becomes a clean title and number. Numeric 180 is accepted at the upper boundary. A blank title and a quoted duration produce two field errors. Supplying owner fails strict parsing even with valid visible fields. A raw left brace produces 400 and plain text produces 415. Verify that exactly two valid records reach the service.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-schemas`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
[{"title":"Grid","minutes":30},{"title":"JS","minutes":180}]
invalid fields title,minutes
```

## Reading the result

The final two assertions distinguish unsupported media from a malformed document. Changing the handler to use req.body would preserve the extra spaces and fail the successful-response assertion. Rejecting numeric strings here is intentional. For an HTML form boundary choose a documented conversion rule instead of applying broad coercion to every request.

Valid shape alone cannot establish that the caller is allowed to create tasks in a workspace. Resolve ownership from authenticated context and enforce it in the service. Size limits must also apply before large bodies are allocated. The in-memory array only records accepted calls for this test.

## Interview questions

### Why return field paths?

A form can associate each issue with its control. For nested arrays preserve indexes in the path and supply stable machine-readable error codes if clients need localized messages.

### When can strict unknown-key rejection be too rigid?

During a rolling upgrade newer clients may include optional fields unknown to an older server. Choose an explicit compatibility window or version the contract. Never blindly persist unfamiliar properties.

### Can a validated request still violate a uniqueness rule?

Another write can occur between validation and insertion. Put the uniqueness constraint at the authoritative data store and translate a collision into a documented conflict response.

## Revision

Check representation, parse syntax and validate the application contract in order. Consume only the validated result and prove invalid requests never reach storage.
