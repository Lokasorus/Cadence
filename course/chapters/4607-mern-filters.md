{"id": "mern-filters", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Filtering and search endpoints", "level": "Intermediate", "tags": ["Specify which searches select the same tasks", "Express and API design"], "prerequisites": "Express query parameters and array filters", "related": ["mern-cursor", "mern-task-filter"], "sources": {"5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "Basic usage | Zod": "https://zod.dev/basics", "URLSearchParams - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams"}, "date": "2027-01-01", "project": true}

## Specify which searches select the same tasks

Two planner screens send different requests for open coding tasks. One sends done=false and the other omits done. The server coerces the string false to true and the screens disagree. A search contract must define the meaning of an absent parameter, an explicit value, a repeated parameter and text that normalizes to empty.

This API accepts one optional query string q, one optional completion selector and zero or more tag parameters. The title comparison is a case-insensitive substring after trimming. Whitespace alone means no title restriction. A task must contain every requested tag. Tags are exact lowercase tokens. Missing done accepts either state. Explicit false selects open rows. Unknown filter names fail so mistakes do not silently broaden a request.

## Normalize before evaluating

The simple query parser represents a repeated key as an array. Accept that shape only for tag. Validate scalar types before calling string methods and bound lengths and counts before scanning the catalogue. Convert the completion token using an explicit comparison. Combine independent filters with logical AND. A filtered empty list is still a successful result.

```dot
"Query string" -> "Validate shape" [label="allowed keys"]
"Validate shape" -> "400" [label="repeated done"]
"Validate shape" -> "Normalize" [label="trim and decode"]
"Normalize" -> "Open tasks" [label="done false"]
"Open tasks" -> "Matching titles" [label="literal text"]
"Matching titles" -> "Result IDs" [label="all tags"]
```

## Worked example

Search for padded C++ with done=false and both code and exam tags. The fixture has two matching titles. The second is complete and does not qualify. The remaining task has both tags, so only ID 1 returns. Asking for just code returns all three. Supplying the text dot-star is a literal substring search and produces no matches. Repeating done is rejected before the filter executes.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-filters`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
q=+C%2B%2B+&done=false&tag=code&tag=exam [1]
```

## Reading the result

The encoded plus signs in the report preserve the programming language name. Appending raw text to a URL could turn them into spaces. The contract also separates a repeated tag from an unexpected array in a scalar field. Correctness depends on testing the actual parser configuration used in deployment.

The fixture scans every task. A production query should apply the learner's scope first, then the validated predicates, then a stable sort and page boundary. Arbitrary substring matching may require a different search index from exact tag filtering. Inspect representative plans and define locale rules before promising equivalent results across storage engines.

## Interview questions

### How would any-tag semantics change this?

Use some for a nonempty selection and explicitly accept an empty selection. Document whether a repeated tag counts twice. Membership alone should not increase ranking.

### Why reject a misspelled filter?

Ignoring it can quietly return a much broader list. An extensible API can allow documented optional parameters but should preserve a clear policy for names it does not understand.

### How do filters interact with cached pages?

Equivalent unordered tag sets can share a normalized key. Include the user scope, search text, filters, order and boundary in the cache identity. Reset pagination when a filter changes.

## Revision

Define absence and repetition before coercion. Validate the parsed query, combine predicates explicitly and test real encoding and empty results.
