{"id": "mern-server-form", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Server validation in client forms", "level": "Intermediate", "tags": ["Return a duplicate-title conflict to the right field", "Full stack integration"], "prerequisites": "React forms and request schemas", "related": ["mern-form-errors", "mern-shared"], "sources": {"<input> – React": "https://react.dev/reference/react-dom/components/input", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", "5.x API Reference · Express.js 5.x": "https://expressjs.com/en/5x/api.html", "User Notification | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/forms/notifications/"}, "date": "2027-01-01", "project": true}

## Return a duplicate-title conflict to the right field

Two learners can enter the same task title before either sees the other's work. Checking a local list can give helpful early feedback, but the browser cannot know which names the server has accepted since the last read. Treat a submission as an attempt. The server is authoritative about whether the title is available.

Separate malformed input from a conflict with current state. This API uses 422 for an unusable name and 409 for an existing normalized title. Both carry a field name and a stable code. The browser maps known codes to guidance and keeps the draft. Unexpected responses produce a general error because the browser cannot safely guess which field is wrong.

## Keep one submission in flight

The form disables its controls while waiting. This simpler interaction means a slow result cannot erase newer typing. When a failure arrives, React enables the field and commits its explanation. A focus effect then moves to the field. On success clear the draft and announce the stored spelling. Clearing during submission would lose work on every failed attempt.

```dot
"Submit draft" -> "Server check" [label="trim and normalize"]
"Server check" -> "409 taken" [label="grid exists"]
"409 taken" -> "Focus draft" [label="preserve input"]
"Focus draft" -> "Server check" [label="correct title"]
"Server check" -> "201" [label="save Promises"]
"201" -> "Clear draft"
```

## Worked example

The service starts with Grid already present. Enter lowercase grid. The server compares the lowercase key and returns a title conflict. The input still contains grid and is focused after the error. Replace it with Promises. The next response is 201 and the status reads Saved Promises. Submitting an empty title exercises the format error independently.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-server-form`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
Ready
```

## Reading the result

The initial conflict is repeatable because the fixture seeds one name. Restarting the service resets all other accepted names. The code stores normalized keys only. A durable implementation should preserve the display title and enforce a unique normalized key within the relevant workspace using a database constraint. Translate that constraint's collision into the same field response.

An unexpected timeout is not proof of failure. Preserve the draft, reconcile using an operation identifier and offer a safe retry. If editing must remain possible while waiting, attach a submission version to every response and clear only the version that was saved.

## Interview questions

### Why send a code instead of a full sentence?

Codes let clients choose localized text and field placement. A server may also provide safe explanatory text, but clients should not branch on its exact wording.

### Why focus after rendering?

A disabled field cannot receive focus. The effect waits for the committed enabled control and associated message. Test keyboard correction after rejection.

### What if titles can repeat in different courses?

Define the uniqueness key as workspace, course and normalized title. Apply the identical rule when editing and document how moving between courses handles conflicts.

## Revision

Let the server decide shared invariants. Preserve rejected drafts, connect known errors to the right field and clear only a confirmed submission.
