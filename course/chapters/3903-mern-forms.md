{"id": "mern-forms", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Forms labels and native validation", "level": "Beginner", "tags": ["Capture a valid study duration without losing the learner's input", "Web and frontend foundations"], "prerequisites": "HTML elements, attributes and DOM access", "related": ["mern-landmarks", "http"], "sources": {"Using HTML form validation and the Constraint Validation API - HTML | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation", "Labeling Controls | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/forms/labels/"}, "date": "2027-01-01"}

## Capture a valid study duration without losing the learner's input

A learner enters 900 minutes into a two-hour planning slot. The input looks like a number, so a check for blank text lets it pass. A second learner leaves the field empty and a conversion to Number quietly turns the empty string into zero. Define the allowed set before converting anything. This form accepts a whole number from 1 through 120.

A label tells the user what to supply. Its for attribute points to the input's ID, which also lets a click on the label focus the field. The name has another job. It becomes the key in submitted form data. A control can have an accessible label and still disappear from the payload if it lacks a name.

## Let the browser evaluate the constraints

The required flag rejects absence, min and max set inclusive boundaries and step determines which values are aligned to the step base. With a minimum of one and a step of one, 2.5 is halfway between permitted values. The validity object exposes reasons separately. Check validity before reading valueAsNumber, since an empty field can produce NaN.

For ordinary user submission the browser runs interactive validation before the submit handler. An invalid attempt may therefore never reach a listener registered on submit. Use the browser's feedback and persistent instructions beside the field. Keep the same rules on the server because other clients can send a request independently.

```dot
"labeled input" -> "required"
"required" -> "range and step"
"range and step" -> "keep value for repair" [label="invalid"]
"range and step" -> "submit event" [label="valid"]
"submit event" -> "read numeric minutes"
```

## Worked example

The test assigns an empty string, zero, a fractional duration, the upper boundary and a value one above it. The validity flags distinguish the four defects. After the checks, enter 30 and press Add session. The demonstration keeps the result local.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Forms labels and native validation</title>
<form>
  <label for="minutes">Minutes</label>
  <input id="minutes" name="minutes" type="number" required
         min="1" max="120" step="1" aria-describedby="help">
  <p id="help">Enter 1 to 120 whole minutes.</p>
  <button>Add session</button>
  <output></output>
</form>
<pre id="report"></pre>
<script>
const field = document.querySelector("input");
const lines = ["", "0", "2.5", "120", "121"].map(raw => {
  field.value = raw;
  const flags = field.validity;
  const reason = ["valueMissing","rangeUnderflow","stepMismatch","rangeOverflow"]
    .find(k => flags[k]);
  return (raw || "empty") + " " + (reason || "valid");
});
field.value = "";
document.querySelector("#report").textContent = lines.join("\n");
document.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  document.querySelector("output").value = field.valueAsNumber + " minutes";
});
</script>
</html>
```

```text
empty valueMissing
0 rangeUnderflow
2.5 stepMismatch
120 valid
121 rangeOverflow
```

## Reading the result

The boundary at 120 is accepted. An empty value fails independently of the lower bound. Removing required makes an empty number optional, so a minimum alone cannot enforce presence. When adapting this form for an API, explicitly convert the numeric field after validation. FormData ordinarily supplies its value as text.

The report inspects flags instead of comparing browser error messages, which vary by locale. Real forms should keep the attempted value visible after a server-side rejection, associate a field error with the input and move focus to the first issue if the user needs help finding it.

## Interview questions

### Why does the submit handler call preventDefault?

It prevents the normal navigation so the example can display its local result. A production client should also handle a failed asynchronous save.

### Why can the label work while the server receives no duration?

The label uses the ID. Submission uses the name and omits disabled controls. Inspect the serialized form data before diagnosing the API.

### How would you accept five-minute increments?

Use a step of five with a compatible base such as min five. Leaving min one would instead allow one, six and eleven.

## Revision

Separate the accessible name, submitted key and numeric value. Validate absence, bounds and alignment, and repeat the business checks at the API.
