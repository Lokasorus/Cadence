{"id": "devops-boundaries", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Unit integration contract and end-to-end boundaries", "level": "Beginner", "tags": ["Pick the smallest test that can reveal a failure", "Integration testing"], "prerequisites": "JavaScript functions and HTTP responses", "related": ["mern-unit", "mern-api-tests", "mern-journey"], "sources": {"session middleware · Express.js": "https://expressjs.com/en/resources/middleware/session.html", "GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest", "Assert | Node.js v26.15.1 Documentation": "https://nodejs.org/api/assert.html"}, "date": "2027-01-01", "project": true}

## Pick the smallest test that can reveal a failure

A learner clicks Complete twice. The first request finishes the task. The second must leave it complete. One test asserts that a function returns true. Another opens a browser, signs in, searches and clicks through four screens. Both can pass while a response shape change breaks a different client. Choose tests by the failures they can actually observe.

A unit test exercises a small decision with controlled inputs. An integration test exercises a connection between parts, such as the HTTP parser, router and service. A contract test checks promises at a boundary, including field names, types and error responses. An end-to-end test follows a meaningful outcome through the deployed pieces in scope. These labels can overlap. A real HTTP request can check a contract while also exercising several components.

## Draw the boundary first

The diagram shows the interfaces crossed by one completion. Test the state transition directly, then send a request through Express with Supertest. Inspect the returned JSON and query the application again. The test repository here is an in-memory map. It can expose an incorrect key or a forgotten write. It cannot establish database durability, process isolation or transaction behavior.

Reserve a smaller set of browser journeys for risks such as incorrect button behavior, broken cookies or a stale list after navigation. The MERN planner's two-account test is an example of a broader user journey. A failing journey should supply a concrete symptom that can be reproduced at a narrower boundary.

```dot
"Button" -> "HTTP route" [label="PUT"]
"HTTP route" -> "Transition" [label="old record"]
"Transition" -> "Map" [label="persist"]
"Map" -> "Response" [label="id and done"]
"Response" -> "Contract check"
```

## Worked example

Start with task a and done set to false. Applying complete once returns a copy with true. Applying it again leaves the same observable values. A PUT request should return 200 and a JSON boolean. The next GET must still say true. Changing the boolean to the string true would fool some truth tests. The explicit contract rejects it.

Use a missing key as a negative case. A 404 with a stable error field should leave the map size at one. In a browser version check the completion label after a reload to exercise the read path too.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/devops-boundaries`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
unit transition stable
HTTP readback passed, string rejected
```

## Reading the result

The malformed row is injected into the checker as a negative control. If removing the type assertion makes this case pass silently, the control catches the weakened check. The HTTP readback covers a different failure. Returning the computed value without storing it would pass a response-only test.

More integration gives stronger evidence about wiring at a cost in setup, speed and diagnostic precision. Keep multiple tests when they address distinct risks. A browser run for every possible input can become slow without adding useful coverage.

## Interview questions

### Is a contract test always an integration test?

A saved response can be checked without any server. Add a live provider check when drift between fixture and implementation is a risk.

### Why repeat PUT and then GET?

The repeat checks stable behavior while GET checks stored state. If completion also awards points, verify that side effect separately because an unchanged response could hide duplicate awards.

### Where would you reproduce a bug visible only after reloading?

Start with the real browser and capture the write and subsequent read. If the read is wrong, move to repository integration. If the read is correct, isolate client state restoration and rendering.

## Revision

Name the risk, name the real components and name the substitutes. Check the response and durable effect. Use a negative control to prove a contract can fail.
