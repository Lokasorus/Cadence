{"id": "mern-batch", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Batching and functional updates", "level": "Intermediate", "tags": ["Apply two earned points in one event", "React fundamentals"], "prerequisites": "State snapshots and callbacks", "related": ["mern-snapshot", "mern-closures"], "sources": {"Queueing a Series of State Updates – React": "https://react.dev/learn/queueing-a-series-of-state-updates", "useState – React": "https://react.dev/reference/react/useState"}, "date": "2027-01-01", "project": true}

## Apply two earned points in one event

A review earns a base point and a bonus point. The handler calls the same setter twice. The score increases by only one. The browser registered the click and both calls executed. The problem is the meaning of the two requests in the queue.

Each handler sees the state from its render. Calling a setter with a value requests that value as a replacement. Calling it with an updater function asks React to apply a transformation to the pending state. Batching allows React to process several requests together instead of committing every intermediate screen. Batching itself does not discard the bonus. The replacement values were calculated from the same snapshot.

## Evaluate the queue on paper

Write down the initial score. For each replacement ignore the running subtotal and write the supplied value. For each updater feed the current subtotal through the function and record its return value. The diagram starts both branches from zero. The left branch replaces twice with the very same number. The right carries the first increment forward. Keep updater functions pure because React may invoke them again during development checks.

```dot
"Zero" -> "Replace with 1" [label="snapshot plus one"]
"Replace with 1" -> "Still 1" [label="replace with 1"]
"Zero" -> "Pending 1" [label="increment"]
"Pending 1" -> "Result 2" [label="increment again"]
```

## Worked example

Use the buttons in screen order. The first handler sees zero and queues two replacements with one. The screen displays one point. The second handler now starts with one and queues two increments. The pending values are two and three. The last handler replaces the current score with zero then increments the pending zero to one. Reversing those last two operations would end at zero.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-batch`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
0 points
```

## Reading the result

The controls deliberately expose the faulty and corrected patterns side by side. If the business rule always awards two points, a single updater adding two communicates it more directly. Two updaters help when independent rules contribute transformations that must compose. For a capped score apply the cap consistently and test the boundary.

Do not send a tracking request inside an updater. Re-evaluation could send duplicate events even when the final state appears correct. Keep the event side effect in the handler and give durable reward operations an independent request ID.

## Interview questions

### Why can two separate clicks each add one?

React handles distinct intentional clicks separately and the later handler normally sees the updated snapshot. Two calls in one handler can share the same old value.

### Would a functional updater solve an incorrect bonus rate?

It receives the latest pending score, but variables such as the rate still come from its closure. If both values must advance together, model the rule in a shared reducer.

### Does batching guarantee exactly one component invocation?

No. Rendering and committing are different activities. Test the resulting visible state and measure actual commits with profiling tools before relying on a performance assumption.

## Revision

Read each queued request as replacement or transformation. Trace in order, keep updaters pure and test a mixture of resets and increments.
