{"id": "mern-form-errors", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Complex forms and accessible errors", "level": "Intermediate", "tags": ["Guide a keyboard user to the first invalid field", "Advanced React"], "prerequisites": "Controlled forms, refs and native labels", "related": ["mern-controlled", "mern-refs"], "sources": {"User Notification | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/forms/notifications/", "<input> – React": "https://react.dev/reference/react-dom/components/input", "Manipulating the DOM with Refs – React": "https://react.dev/learn/manipulating-the-dom-with-refs"}, "date": "2027-01-01", "project": true}

## Guide a keyboard user to the first invalid field

A study form rejects submission with a red border around two fields. A learner navigating by keyboard stays on the submit button and cannot tell what failed. Another implementation clears all values on error. A useful failure response preserves the draft, identifies each invalid control and tells the learner how to repair it.

Keep a record of raw values and a separate record of errors keyed by field. Validate the whole draft in one pass on submission. A persistent status announces the number of errors. Associate each field with its own explanation using aria-describedby and set aria-invalid for invalid values. Visible labels supply names. Color can reinforce the message but the correction must be available in text.

## Focus after the errors exist

An effect runs after React commits the new error elements. It focuses the first invalid input in form order. This sequencing lets the focused field reference a description that is already present. The diagram shows the second attempt skipping the repaired title and focusing duration. The form uses custom validation consistently rather than relying on different browser popup wording.

```dot
"Submit draft" -> "Validate both" [label="keep raw values"]
"Validate both" -> "Title focus" [label="title invalid"]
"Validate both" -> "Minutes focus" [label="only time invalid"]
"Validate both" -> "Schedule" [label="no errors"]
```

## Worked example

Submit empty fields. Both checks fail and focus goes to Title. Enter React and 121 minutes. The allowed range is one through 120 whole minutes, so only the duration error remains. Focus moves to Minutes. Replace 121 with 120 and submit. The success status reports React for 120 minutes and both descriptions disappear. The check rejects exponential text and decimal fractions before numeric conversion.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-form-errors`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Ready
```

## Reading the result

A fresh error object on each submission retriggers the focus effect even when the same invalid field remains. A successful attempt clears the entire previous error set. Error messages here describe the last submission. Clear or revalidate a corrected field during editing if stale messages are confusing.

Several simultaneous alerts may be noisy with assistive technology. For a long form consider one announced summary with links to ordinary inline descriptions. Verify actual speech and keyboard order with users. This lab checks focus, attributes and visible text in Chrome. Its successful result is local feedback without a server write.

## Interview questions

### Why keep minutes as text while editing?

Empty text is a meaningful intermediate value. Early coercion can turn it into zero. Parse only after checking the accepted grammar.

### What if the service rejects the time after local validation?

Map the service's field error to the same duration description. Preserve the draft and confirm the response still belongs to that submission before updating focus.

### How should a cross-field error work?

Explain the relationship and associate the message with the controls that can correct it. Focus the earliest relevant field and include the error in the summary once.

## Revision

Keep drafts on failure. Connect messages to fields, focus after commit and test repeated correction through the valid boundary.
