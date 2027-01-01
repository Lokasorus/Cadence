{"id": "mern-reading-list", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Build an accessible reading list", "level": "Intermediate", "tags": ["Build a reading list that keeps its place after deletion", "Web and frontend foundations"], "prerequisites": "Forms, keyboard activation, DOM updates and grid layout", "related": ["mern-forms", "mern-keyboard", "mern-responsive"], "sources": {"Understanding Success Criterion 4.1.3: Status Messages | WAI | W3C": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html", "Labeling Controls | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/forms/labels/", "HTMLElement: focus() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus", "Button Pattern | APG | WAI | W3C": "https://www.w3.org/WAI/ARIA/apg/patterns/button/"}, "date": "2027-01-01"}

## Build a reading list that keeps its place after deletion

A student wants to collect titles during a lecture without reaching for a mouse. Typing a title and pressing Enter should add one entry. A blank or repeated title should explain the problem. Removing the focused row should move focus to a predictable surviving control. A full page refresh should never be required just to hear the current count.

Use a real form for entry, a list for the collection and one removal button per title. The visible label Remove is repeated, so include the title in each button's accessible name. Give brief feedback through a persistent status region. This lets a screen reader announce the outcome without moving focus to a notification.

## Define identity and state transitions

The example treats trimmed, case-insensitive titles as unique. A Map associates the normalized title with its visible list row. This is appropriate for a tiny temporary shortlist. A shared library would need a stable book ID because different books can share the same title.

For an addition, normalize the value, reject invalid entries and append one row. For a deletion, choose the next row or previous row before detaching the target. If no row survives, focus the title field. Record the new size only after updating the collection. Creating the row with text nodes preserves punctuation as ordinary content.

```dot
"submit title" -> "normalize"
"normalize" -> "explain problem" [label="blank or duplicate"]
"normalize" -> "append and announce" [label="new"]
"append and announce" -> "remove row"
"remove row" -> "focus neighbor or input"
```

## Worked example

The initial list is empty. Enter two spaces, then Design twice and Databases once. Only the first Design and the Databases entry should appear. Delete Design and the next removal button receives focus. Delete the final book and the input receives focus. The output below shows the initial status before typing.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Build an accessible reading list</title>
<style>
body { max-width:36rem; margin:2rem auto; padding:0 1rem; font:1rem system-ui }
input, button { padding:.65rem; font:inherit; max-width:100%; box-sizing:border-box }
li { overflow-wrap:anywhere; margin:.5rem 0 }
:focus-visible { outline:3px solid #4132aa; outline-offset:3px }
</style>
<main>
<h1>Reading list</h1>
<form>
  <label for="title">Book title</label>
  <input id="title" required maxlength="80">
  <button>Add</button>
</form>
<p role="status" id="report">0 books</p>
<ul></ul>
</main>
<script>
const titles = new Map();
const input = document.querySelector("input");
const list = document.querySelector("ul");
const report = document.querySelector("#report");
function announce(message) {
  report.textContent = message + ". Total " + titles.size;
}
document.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  const title = input.value.trim();
  const key = title.toLowerCase();
  if (!key || titles.has(key)) {
    announce(key ? "Already listed" : "Enter a title");
    input.focus();
    return;
  }
  const row = document.createElement("li");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", "Remove " + title);
  remove.addEventListener("click", () => {
    const neighbor = row.nextElementSibling || row.previousElementSibling;
    titles.delete(key);
    row.remove();
    (neighbor?.querySelector("button") || input).focus();
    announce("Removed " + title);
  });
  row.append(title + " ", remove);
  titles.set(key, row);
  list.append(row);
  input.value = "";
  input.focus();
  announce("Added " + title);
});
</script>
</html>
```

```text
0 books
```

## Reading the result

A required text field accepts spaces, which explains the additional trim check. The duplicate branch retains the attempted value so the learner can correct it. New entries clear the input. The status after the first deletion reads Removed Design. Total 1. After the second deletion it reads Removed Databases. Total 0.

The browser test submits with Enter, exercises whitespace and duplicates, removes both entries and checks focus. A separate assistive technology pass should check announcements with actual screen reader settings. The collection consumes space proportional to the entries and their text. One listener per row is simple for this size. A large catalogue could delegate clicks to the list and render a bounded window.

The exercise stores no personal information outside the tab. Closing or reloading discards the list. Adding persistence later requires an explicit storage policy and an accessible explanation if saving fails.

## Interview questions

### Why keep the status element mounted?

Assistive technology can observe changes to a region already present. Replacing the whole region and its message at once can make announcements unreliable.

### How would you accept books with identical titles?

Use an edition or catalogue ID as the key and include author or edition information in the visible label and removal name.

### What happens if deletion requires a server request?

Track the pending item by stable ID, prevent duplicate submissions and preserve a recovery path. Restore focus and report the error if the operation fails.

## Revision

Model identity, validate normalized input and preserve a deliberate focus path. Test the empty list, duplicate entry and deletion of the final focused row.
