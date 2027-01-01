{"id": "mern-hooks", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Custom hooks", "level": "Intermediate", "tags": ["Reuse a quota rule while keeping counters independent", "React fundamentals"], "prerequisites": "State hooks, functional updates and component rendering", "related": ["mern-batch", "mern-components"], "sources": {"Reusing Logic with Custom Hooks – React": "https://react.dev/learn/reusing-logic-with-custom-hooks", "useState – React": "https://react.dev/reference/react/useState"}, "date": "2027-01-01", "project": true}

## Reuse a quota rule while keeping counters independent

The planner lets a learner schedule two CSS reviews and one JS review per session. Copying the counter logic into both cards risks fixing an off-by-one error in just one copy. Moving the count into a module variable creates a different problem because both cards would share one mutable number.

A custom hook is a function whose name begins with use and which can call other hooks. It packages a stateful behavior behind a small interface. React associates hook state with the component instance and the position of the call. Two calls to the same hook can therefore use the same implementation while retaining independent values.

## Choose what the caller can do

Return a count for display, a derived full flag and operations for adding and clearing. Keep the raw setter private so a caller cannot accidentally set a negative count. Disabling a full control communicates the rule. Capping the updater also enforces the rule if several additions are queued before the next render. Limits in this exercise are fixed nonnegative integers for the lifetime of the screen.

```dot
"App" -> "Call one" [label="limit 2"]
"App" -> "Call two" [label="limit 1"]
"Call one" -> "CSS state" [label="0 to 1 to 2"]
"Call two" -> "JS state" [label="0 to 1"]
"CSS state" -> "CSS zero" [label="clear CSS"]
```

## Worked example

The first call reserves state for CSS and the second for JS. Add CSS twice. The CSS flag becomes full and the button is disabled. JS remains zero. Add JS once and both controls are full. Clear CSS. The CSS count returns to zero while JS remains one. For a zero limit, the initial count already meets the limit, so the add button must start disabled.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-hooks`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
CSS 0, JS 0
```

## Reading the result

The hook calls run unconditionally in a stable order. Hiding the first card by conditionally skipping its hook would change the call sequence. Keep the calls stable or move a hook into each keyed child. In the latter design unmounting a child resets its local count, which may or may not match the desired persistence.

A new object and callbacks are returned each render. This is inexpensive here. Introducing memoization without measuring can complicate dependencies. If a shared daily cap is added, independent counters alone cannot enforce it. Put that joint policy in a common owner.

## Interview questions

### Does the use prefix create shared storage?

It identifies a hook for readers and tooling. Storage comes from hooks called inside it. To share one count, call the hook once and pass its result to both consumers.

### Can you map over a variable array and call this hook directly?

The number and order of calls could change. Render a keyed child component per item and call the hook at its top level, or store a keyed collection in one reducer.

### What if a limit decreases below the current count?

Define whether existing reservations are grandfathered or must be cancelled. A disabled button prevents new additions but cannot reconcile old reservations. Apply an explicit transition when the policy changes.

## Revision

Extract behavior into a hook, decide where state should live and preserve call order. Check independent counters and enforce limits inside the transition.
