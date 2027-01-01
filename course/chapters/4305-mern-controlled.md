{"id": "mern-controlled", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Controlled inputs and forms", "level": "Intermediate", "tags": ["Keep an invalid task draft available for repair", "React fundamentals"], "prerequisites": "Native form submission and React state", "related": ["mern-forms", "mern-batch"], "sources": {"<input> – React": "https://react.dev/reference/react-dom/components/input", "Responding to Events – React": "https://react.dev/learn/responding-to-events", "useState – React": "https://react.dev/reference/react/useState"}, "date": "2027-01-01", "project": true}

## Keep an invalid task draft available for repair

A learner submits a blank title and the form clears. The same happens when the learner tries to add a duplicate. Clearing immediately after every click erases the input that would help them fix the problem. Treat typing, validation and successful creation as separate transitions.

An input is controlled when React supplies its current value. A change handler must promptly update the state that supplies that value. Without that update the next render restores the previous text and the field appears locked. Initialize a text field with a string and keep that representation throughout the input's lifetime.

## Validate on submission

The user may need spaces between words or temporarily leave a field empty while editing. Keep the raw draft during typing. At submit time derive a trimmed title and a comparison key. This exercise considers titles equivalent after trimming and lowercasing. A real planner might allow duplicates when tasks belong to different dates. Bind the operation to the form submit event so Enter and the button use the same checks.

```dot
"Input event" -> "Raw draft" [label="store text"]
"Raw draft" -> "Trim title" [label="submit"]
"Trim title" -> "Keep draft" [label="blank or duplicate"]
"Trim title" -> "Append task" [label="valid"]
"Append task" -> "Empty field" [label="success only"]
```

## Worked example

Submit three spaces. The trimmed value is empty, so the form announces Enter a title and leaves the draft alone. Replace it with padded Graphs and press Enter. Store the spelling Graphs, show one row and clear the input. Enter graphs in lowercase. The comparison finds the existing title, displays Already listed and leaves graphs in the field for correction.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-controlled`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Ready
```

## Reading the result

Preventing the browser's default navigation keeps this local state alive. The title serves as a key only because accepted titles are unique and cannot be edited here. Introduce an ID if renaming is added. The status is associated with the field and announced as a live update. For longer forms associate errors with individual fields and focus the first invalid one.

Each duplicate check scans the list. An indexed store can help for larger sets. A local check is still only feedback when multiple users or tabs can insert concurrently. Enforce the actual rule at the service and preserve drafts on server rejection too.

## Interview questions

### Why not trim inside onChange?

A trailing space may be the start of the next word. Transforming the value while typing can also disturb the caret. Normalize on submission unless live formatting is an explicit requirement.

### Why does pressing Enter reload the page?

A native submit can occur without the intended button handler owning the form behavior. Attach onSubmit to the form and prevent navigation there. Check button types for other actions.

### How do you avoid clearing newer input after a slow save?

Capture a submission version and clear only if that draft is still current. Alternatively disable editing while saving and explain the waiting state. Test typing during a delayed response.

## Revision

Store raw text, validate a derived value and clear only on success. Test keyboard submission, blank input, duplicate feedback and recovery.
