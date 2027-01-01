{"id": "mern-contract-test", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Consumer and provider contract tests", "level": "Advanced", "tags": ["Turn a consumer assumption into a provider regression test", "MERN testing and projects"], "prerequisites": "OpenAPI, schemas and API integration tests", "related": ["mern-openapi", "mern-api-tests"], "sources": {"When to use Pact | Pact Docs": "https://docs.pact.io/getting_started/what_is_pact_good_for", "Basic usage | Zod": "https://zod.dev/basics", "GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest"}, "date": "2027-01-01", "project": true}

## Turn a consumer assumption into a provider regression test

The planner's list view reads string IDs and nonempty titles. The API team starts returning a more compact numeric identifier. The endpoint still returns 200 and an array, so its own smoke test passes. A contract test makes the consumer's actual assumptions executable against the provider.

A consumer uses another component's public interface. A provider owns that interface. Their contract describes an interaction, including request, status, media type and the minimum response the consumer needs. Stable guarantees should be strict. Fields the client never reads can often be ignored so adding metadata does not require simultaneous releases.

## Verify the same expectation twice

Write a reusable decoder representing the view's requirements. First exercise it on controlled examples to prove it detects missing and mis-typed fields. Then send a real request to a local provider seeded for a known workspace and apply the decoder to the response. Include the expected missing-resource outcome. This is a small executable consumer contract. It does not require a contract broker or a third-party hosted service.

```dot
"View assumptions" -> "Decoder" [label="string id and title"]
"Good fixture" -> "Decoder" [label="extra color"]
"Broken fixture" -> "Reject" [label="numeric id"]
"GET tasks" -> "Decoder" [label="provider response"]
"Decoder" -> "Rendered label" [label="checked fields"]
```

## Worked example

The summary view formats ID 7 and Grid as one label. The server also supplies color. The decoder accepts the extra property and strips it from the selected result. An empty list is valid. Substituting a numeric ID or omitting title fails the contract. A missing workspace must return 404 with a stable error code. These cases establish both the success and failure language used by the view.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-contract-test`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
compatible provider passed
numeric id rejected by consumer
```

## Reading the result

The final check deliberately runs the same verifier against a breaking provider. The test passes only when the consumer catches the change. An assertion on exact raw JSON would instead fail on the harmless color difference. A status-only assertion would miss the numeric ID. Choose strictness according to demonstrated dependencies.

In separate repositories publish a versioned expectation from the consumer's release and run it against the candidate provider build with reproducible provider state. Keep compatibility with still-deployed consumers. Editing both sides together in one change can hide a breaking release.

## Interview questions

### Why test an empty and a populated result?

An empty response can satisfy an array schema even when every real row has changed. A populated fixture checks field types and an empty one checks product behavior when no rows qualify.

### Can a passing contract prove the provider selected the correct owner?

Only if the fixtures and assertions test that rule. Add isolation cases with two owners and inspect denied operations. A shape check alone cannot establish authorization.

### How would you retire an old field?

Add the replacement, let consumers migrate and verify both contract versions during the overlap. Remove the old field after identifying and retiring all dependent releases.

## Revision

Express the consumer's minimum requirements and run the same checks against real provider responses. Include a known breaking variant and preserve expectations for deployed clients.
