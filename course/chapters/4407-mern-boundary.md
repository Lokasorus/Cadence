{"id": "mern-boundary", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Error boundaries and loading states", "level": "Advanced", "tags": ["Keep an unsaved note when a details panel crashes", "Advanced React"], "prerequisites": "Component state, identity and conditional rendering", "related": ["mern-keys", "mern-ui-states"], "sources": {"Component – React": "https://react.dev/reference/react/Component", "Preserving and Resetting State – React": "https://react.dev/learn/preserving-and-resetting-state", "<Suspense> – React": "https://react.dev/reference/react/Suspense"}, "date": "2027-01-01", "project": true}

## Keep an unsaved note when a details panel crashes

An optional lesson panel receives an incomplete record and throws while rendering its title. The note editor beside it should keep working. Wrapping the JSX expression for the child in a parent's ordinary try block is insufficient because creating an element merely describes work React performs later. The failure occurs when React renders the descendant.

An error boundary is a component that can supply an alternative subtree when rendering below it fails. Here a class implements getDerivedStateFromError to request a fallback. Place it around the smallest region that can recover independently. It cannot catch an error thrown by its own fallback, so keep that fallback simple.

## Distinguish waiting from failure

A loading state means a valid operation is still pending. A missing required field after completion is a different condition. The lab delays delivery by one short timer to expose the waiting state, then supplies a broken record. Retry replaces the failed input with a known valid fixture and changes the boundary key. The new boundary starts clean while the sibling note input stays mounted.

```dot
"Workspace" -> "Note" [label="outside boundary"]
"Workspace" -> "Details" [label="load"]
"Details" -> "Waiting" [label="pending"]
"Waiting" -> "Fallback" [label="invalid title"]
"Fallback" -> "Fresh boundary" [label="retry valid data"]
"Fresh boundary" -> "Grid" [label="render"]
```

## Worked example

Write save me in Note and choose Load broken. During the delay the panel announces loading. The delivered row has a null title. The detail component throws before producing its normal paragraph. The fallback reports Details unavailable. Choose Retry. A new valid row and boundary restore Grid. The note still contains save me because its place in the tree never changed.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-boundary`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Grid
```

## Reading the result

The thrown error is deliberate and can appear in the developer console even though React recovered. Changing only the key without repairing the data would immediately throw again. A production retry might refetch, validate the response and update the key only after a successful read.

Use ordinary failure state for expected HTTP errors. Reserve boundaries for unexpected failures in rendering and related React work. A componentDidCatch handler can capture a sanitized diagnostic. Avoid recording the draft or raw personal data. A boundary per tiny element complicates recovery, while a single boundary around the entire workspace may sacrifice useful state.

## Interview questions

### Will this catch a rejected Fetch in a click handler?

An ordinary asynchronous rejection needs handling where the operation is awaited. Set a recoverable error state and keep the editor usable.

### Why can the note survive a failed render?

It is a sibling of the replaced subtree and retains its identity. Putting the key on the entire workspace would also replace the note input.

### What if the fallback itself fails?

The failure can reach a boundary above it. Keep a basic outer recovery view independent of the fragile data and test both the inner retry and an unrecoverable failure.

## Revision

Separate pending work from broken rendering. Place recovery around the failing region, correct the input and reset only the subtree that needs a fresh start.
