{"id": "mern-refs", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Refs and DOM integration", "level": "Intermediate", "tags": ["Move focus when an editor appears and disappears", "React fundamentals"], "prerequisites": "Controlled inputs and effect timing", "related": ["mern-controlled", "mern-effects"], "sources": {"Manipulating the DOM with Refs – React": "https://react.dev/learn/manipulating-the-dom-with-refs", "useRef – React": "https://react.dev/reference/react/useRef", "Synchronizing with Effects – React": "https://react.dev/learn/synchronizing-with-effects"}, "date": "2027-01-01", "project": true}

## Move focus when an editor appears and disappears

A keyboard user activates Edit. The title turns into an input, but keyboard focus disappears because the old button was removed. Calling focus immediately after setting editing to true can also fail. The input described by the next render may not exist in the DOM yet.

A ref is a stable object whose current property can hold a value across renders. Assigning a ref to a host element lets React populate current with its DOM node during commit and clear it when the node is removed. Mutating a ref does not schedule a render. Use state for visible values and refs for imperative operations such as focus.

## Coordinate two lifetimes

The edit button and input are mutually exclusive. After a committed change of mode an effect focuses the element that now exists. The first page load should leave focus alone, so record whether the user requested the transition. A validation failure stays in edit mode. Because there is no mode change to trigger the effect, focus the already mounted input directly from that event.

```dot
"Edit button" -> "Editing" [label="click"]
"Editing" -> "Input focused" [label="after commit"]
"Input focused" -> "Input focused" [label="blank save"]
"Input focused" -> "Read mode" [label="valid save"]
"Read mode" -> "Edit button" [label="restore focus"]
```

## Worked example

The initial title is Grid. Choose Edit and type spaces. Save should announce Title required and return focus to the field, preserving the text for correction. Replace it with a padded DOM and save. The title becomes DOM, the input unmounts and the newly mounted Edit button receives focus. Tab navigation can now continue from a predictable location.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-refs`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Grid
```

## Reading the result

Only one element owns the target ref in any commit. This is why sharing it here is safe. Attaching it to several simultaneously mounted rows would leave one current value where the application needed several. Use an ID-to-node map or row-local refs for that case.

A timeout chosen to guess when rendering finishes introduces a race and can steal focus after the user moves. Tie the operation to the committed transition. Browser focus checks can verify the active element. They do not establish how every screen reader announces the change.

## Interview questions

### Why is draft state instead of a ref?

Its value drives the controlled field. React must re-render on edits. A field read only at submit time could instead use an uncontrolled input.

### Why not focus on every render?

Typing, validation or parent updates can cause additional renders. Refocusing repeatedly can interrupt keyboard navigation. Limit focus to an explicit user transition.

### What if the editor opens after asynchronous loading?

Focus once the actual field mounts and the request still owns the editor. If the user already closed it, cancel the pending focus action and restore the opener instead.

## Revision

Keep visual state in state and DOM handles in refs. Focus after mount, handle failed validation in place and verify restoration on exit.
