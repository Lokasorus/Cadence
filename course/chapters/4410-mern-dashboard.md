{"id": "mern-dashboard", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Build a revision dashboard", "level": "Advanced", "tags": ["Build a revision dashboard that can undo a disappearing row", "Advanced React"], "prerequisites": "Reducers, controlled inputs, stable keys and filtered views", "related": ["mern-reducer", "mern-derived", "mern-profile"], "sources": {"Choosing the State Structure – React": "https://react.dev/learn/choosing-the-state-structure", "Extracting State Logic into a Reducer – React": "https://react.dev/learn/extracting-state-logic-into-a-reducer", "Rendering Lists – React": "https://react.dev/learn/rendering-lists", "<input> – React": "https://react.dev/reference/react-dom/components/input"}, "date": "2027-01-01", "project": true}

## Build a revision dashboard that can undo a disappearing row

An open-only revision queue hides each finished lesson. A learner accidentally completes CSS. Its row disappears together with the only Undo button. The count is correct but the learner cannot recover without finding and clearing the filter. Design the interaction around that failure. Keep the last reversible command outside the filtered collection.

Use a fixed catalogue of two due lessons. In this exercise reviewing a lesson removes it from today's due queue. A reducer owns completion membership and the most recent review. Query text and the due-only preference are independent controls. Visible rows follow from the catalogue, completion set and those controls. The summary combines a global count with a filtered count and labels both explicitly.

## Define the undo contract

This dashboard offers one step of undo. A new successful review replaces the previous undo target. Repeated completion of an already finished lesson returns the same state. Search changes leave the target alone. Undo removes exactly that ID from the completed set, then clears the target. It cannot undo an unrelated task because a row changed position.

```dot
"Two due" -> "Complete CSS" [label="record id 7"]
"Complete CSS" -> "One visible" [label="enable due only"]
"Complete CSS" -> "Undo outside list" [label="retain id 7"]
"Undo outside list" -> "Two visible" [label="remove 7 from done"]
"Two visible" -> "No matches" [label="search none"]
"No matches" -> "Two visible" [label="clear filters"]
```

## Worked example

Review CSS before enabling Due only. The summary reports one done and two visible. Enable the filter and the count changes to one done and one visible. The external button still reads Undo CSS. Use it to restore zero done and two visible. Enter none to force an empty result. Clear filters and both lessons return. The diagram follows the membership and view changes separately.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-dashboard`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
0 done, 2 visible
```

## Reading the result

The last lookup scans all lessons. Changing it to search visible rows recreates the disappearing Undo bug. A review and its undo target change in one reducer transition, so intermediate inconsistent combinations cannot escape. The filter scan and membership copy are reasonable for this small local fixture. The records reset on reload.

To extend this screen for keyboard use, restore focus to a surviving row or the Undo control after the active row disappears. For a persistent application, scope completion to a learner and revision day. Treat undo as a new checked operation at the API and define the outcome if another device has already changed the task.

## Interview questions

### Why not keep the visible count in state?

It follows from the same rows that are rendered. A separate count would require updates on search, review, undo and filter changes. Compute it from the shared result instead.

### Can the count of done exceed the count visible?

Yes. The first covers the whole catalogue while the second covers the active view. If both counts should describe the filtered subset, define that population before applying the completion rule.

### How would you support several undos with a server?

Keep a bounded list of operation IDs and prior values. Reconcile each inverse with the current server version. A conflict requires a fresh read and an explicit decision about whether the inverse is still valid.

## Revision

Separate authoritative progress from display preferences. Keep recovery actions reachable outside disappearing rows and exercise the complete review, filter, undo and empty-state journey.
