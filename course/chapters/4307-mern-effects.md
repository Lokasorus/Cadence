{"id": "mern-effects", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Effects and cleanup", "level": "Intermediate", "tags": ["Subscribe to exactly one study channel", "React fundamentals"], "prerequisites": "Subscriptions, closures and functional updates", "related": ["mern-batch", "mern-delegation"], "sources": {"Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects", "useEffect – React": "https://react.dev/reference/react/useEffect", "EventTarget: addEventListener() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener", "<StrictMode> – React": "https://react.dev/reference/react/StrictMode"}, "date": "2027-01-01", "project": true}

## Subscribe to exactly one study channel

A dashboard shows live notices for a selected course. After switching from CSS to JS and back, one incoming CSS notice increments the counter twice. The original subscription survived the switch. Rendering a different heading changed what the user sees but did nothing to disconnect the previous listener.

An effect synchronizes a committed component with something outside React. This lab uses a browser EventTarget as a local notice source. Setup registers a listener and returns a cleanup function. When a dependency changes, React runs the previous cleanup before the new setup. Unmounting releases the last subscription. Count updates belong to the event handler because they happen in response to actual deliveries.

## Match resource lifetime to dependencies

The active channel determines the event name. Capture that channel and the exact listener in the same effect so removal uses matching arguments. Keep the event source outside the component so normal renders reuse it. A functional setter reads the pending counts without reading a stale counts object inside the effect. Only the selected channel needs to restart this subscription.

```dot
"CSS setup" -> "CSS count 1" [label="CSS event"]
"CSS count 1" -> "Remove CSS" [label="switch"]
"Remove CSS" -> "Attach JS" [label="new setup"]
"Attach JS" -> "JS count 1" [label="JS event"]
"Attach JS" -> "Ignore CSS" [label="no listener"]
```

## Worked example

Send one CSS notice. The CSS count reaches one. Switch to JS and send another CSS notice. The JS view remains at zero. Send JS once and see one. Switch back to CSS and send CSS again. The result must be two. Checking only the JS view would miss an old CSS listener quietly altering a hidden count.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-effects`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
CSS 0
```

## Reading the result

Replace receive in the removal call with a newly created wrapper and the browser cannot find the original function. Returning to CSS now installs another listener. Restore the matching reference. Development Strict Mode can run an extra setup and cleanup cycle to reveal exactly this kind of leak. The supplied build exercises a production channel switch explicitly.

The local feed delivers events only to active listeners. A learner who must receive every message needs persistence or a replay mechanism beyond an effect. A channel change is a lifecycle boundary and cannot by itself guarantee delivery across a gap.

## Interview questions

### Why not subscribe during rendering?

React can render work that is never committed. That would attach listeners without a corresponding lifetime. Put external registration in an effect with cleanup.

### What breaks with an empty dependency array?

The closure remains tied to the initial channel while the heading changes. If the source also becomes a prop, include it so replacement reconnects correctly.

### Does removing a listener cancel an async callback already running?

No. An operation may have started before cleanup. Abort cooperative work or check a generation before publishing a late response. Test switching while the operation is suspended.

## Revision

Pair setup with the exact inverse. List values that identify the resource. Test switching away, sending an old event and switching back.
