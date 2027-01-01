{"id": "mern-snapshot", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Events and state snapshots", "level": "Intermediate", "tags": ["Explain why a click records the previous count", "React fundamentals"], "prerequisites": "Closures, state and JSX event handlers", "related": ["mern-components", "mern-closures"], "sources": {"State as a Snapshot – React": "https://react.dev/learn/state-as-a-snapshot", "Responding to Events – React": "https://react.dev/learn/responding-to-events", "useState – React": "https://react.dev/reference/react/useState"}, "date": "2027-01-01", "project": true}

## Explain why a click records the previous count

A study counter has a Record button. A developer increments the count, then reads count on the next line to log the new value. The log is always one behind. Adding a timeout does not fix the underlying issue because the callback still refers to the same render's variable.

A state hook supplies the value visible during one render and a setter for scheduling updates. The component invocation creates event handlers that close over that value. A later invocation gets a fresh binding. Calling a setter does not rewrite the binding inside the currently executing handler. Thinking of each render as a snapshot explains why even delayed callbacks can refer to older values.

## Define the meaning of the record

Suppose the audit entry should capture how many tasks existed immediately before this click. The older value is precisely the right input. If the requirement instead asks for the resulting count, compute that number once from the current snapshot and pass it to both setters for this single increment. The difference is a product decision about time.

```dot
"Render zero" -> "Click handler" [label="captures 0"]
"Click handler" -> "Count update" [label="request 1"]
"Click handler" -> "Audit update" [label="read 0"]
"Count update" -> "Next render" [label="count 1"]
"Audit update" -> "Next render" [label="record 0"]
```

## Worked example

At mount, count is zero and there is no record. The first click requests count one. The same handler then requests an audit value of zero. React processes those requests and shows both together. The second click runs a handler from the newer render. It sees one, requests two and records one. The diagram follows the first click. Both updates originate in one closure.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-snapshot`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Count 0, recorded none
```

## Reading the result

Use the button twice and compare the two numbers after each click. The nullish fallback distinguishes a missing entry from zero. Replacing it with logical OR would show none after the first click, making a correct audit look broken. Replacing the handler reference with a call would instead perform the update while rendering.

This program stores only the most recent prior count. If every click must survive, append records with stable operation IDs and choose a persistence boundary. If several updates must compose before another render, calculate from queued previous state or combine related fields in one reducer.

## Interview questions

### Would awaiting the setter return the new state?

A state setter does not return a promise for the next committed snapshot. The current closure still has the old count. Pass the computed next value directly when that is what the event needs.

### Why can a delayed message show the wrong learner?

A scheduled callback can capture the learner selected when it was created. Decide whether the message belongs to that learner or the latest selection. Cancel obsolete work when selection changes.

### When should the audit value be derived rather than stored?

If every action is exactly one increment, the prior count can be derived after the first click. Once resets or imported totals are allowed, the previous value carries independent information and deserves explicit state.

## Revision

Name the snapshot a handler reads. Decide whether the operation needs the prior value or the requested next value. Test the first transition where zero and absence differ.
