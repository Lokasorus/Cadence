{"id": "mern-layers", "p": "mern", "g": "MERN full stack", "module": "Express and API design", "title": "Controllers services and repositories", "level": "Intermediate", "tags": ["Separate an HTTP decision from a task rule", "Express and API design"], "prerequisites": "Routes, validation and object composition", "related": ["mern-resources", "mern-problem"], "sources": {"Writing middleware for use in Express apps · Express.js": "https://expressjs.com/en/guide/writing-middleware.html", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "GitHub - forwardemail/supertest: 🕷 Super-agent driven library for testing nod": "https://github.com/forwardemail/supertest"}, "date": "2027-01-01", "project": true}

## Separate an HTTP decision from a task rule

The planner allows two unfinished tasks per learner in a small workshop. A second entry point imports tasks without going through the HTTP route. If the rule lives only inside the route, the importer bypasses it. Moving every responsibility into a large storage function makes the rule equally hard to test. Name the responsibilities and pass a small dependency into the operation.

A controller translates the request into an operation and maps the result to HTTP. A service owns the application policy. A repository exposes the data operations needed by the service and hides storage details. These roles do not require a framework or one class per role. Here closures provide the dependencies and each function has a small observable contract.

## Trace the decision

The controller supplies a fixed synthetic learner for this lab. The service normalizes the title before touching storage. It asks the repository how many tasks are open for that learner and enforces the workshop limit. The repository stores the accepted task and returns a record. The controller chooses a status and sends only public fields. No service method needs req or res.

```dot
"HTTP controller" -> "Create task" [label="learner and title"]
"Import fixture" -> "Create task" [label="same policy"]
"Create task" -> "Repository" [label="count open"]
"Repository" -> "Create task" [label="0, 1 or 2"]
"Create task" -> "Conflict" [label="at limit"]
"Create task" -> "Insert" [label="space remains"]
```

## Worked example

Invoke the service directly for learner A with Grid. The count moves from zero to one. Add Flex through the route and observe record two. A third valid request conflicts with the quota. A blank title still receives a validation error because that check precedes the count. Learner B can independently create a task because the repository filters by owner.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-layers`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
open 2 1
import at limit full
```

## Reading the result

The last direct call confirms that the import path obeys the same policy. Returning a copy keeps external changes to primitive fields from mutating the stored record. The repository count scans all rows, which is acceptable only for this fixture. The fixed learner models a trusted caller and provides no real authentication.

The count followed by insert is synchronous in this single process. Introducing database awaits makes it vulnerable to two writers both observing one free place. Move the quota reservation and insertion into a coordinated storage operation before using this design across processes.

## Interview questions

### Should a repository return HTTP statuses?

Storage should expose meaningful data outcomes that other entry points can reuse. Map the outcomes to HTTP at the controller. A command-line import could map the same outcome to a rejected-row report.

### How do you test the service without Express?

Supply a repository with a known count and an add function that fails if invoked after rejection. Check both the returned kind and whether the forbidden write happened.

### When does the separation become wasteful?

A trivial read with no policy may need only a small route and query function. Introduce a distinct service when it concentrates a real rule, coordinates operations or supports multiple callers.

## Revision

Translate protocols at the edge, keep business rules reusable and make storage guarantees explicit. Reconsider read-then-write logic when adding concurrency.
