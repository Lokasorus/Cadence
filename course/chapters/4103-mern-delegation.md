{"id": "mern-delegation", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "DOM updates and event delegation", "level": "Intermediate", "tags": ["Remove a newly inserted task with one listener", "Browser programming"], "prerequisites": "HTML buttons, DOM nodes and arrays", "related": ["mern-keyboard", "mern-reading-list"], "sources": {"Event bubbling - Learn web development | MDN": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling", "Element: closest() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Element/closest", "Button Pattern | APG | WAI | W3C": "https://www.w3.org/WAI/ARIA/apg/patterns/button/"}, "date": "2027-01-01"}

## Remove a newly inserted task with one listener

A list binds a click listener to every remove button when the page loads. Initial rows work. A newly inserted row looks identical but its button does nothing because it did not exist during binding. Rebinding every button after each insert can attach duplicate listeners. Instead give responsibility to the stable list that owns all rows.

When a click is dispatched, the event travels down an ancestry path to its target and normally bubbles back through ancestors. In a listener the target identifies the originating element, which could be a nested span. The current target is the node whose listener is executing. Delegation means interpreting a descendant's action at a shared ancestor.

## Define the action boundary

Checking for a button directly on the target fails when the user clicks the text inside a span. Walk upward with `closest` to find the nearest matching button. Verify that the button belongs to this list. This also prevents a nested list from forwarding its action into the outer controller. The diagram shows how a nested click becomes a task ID while a click on a plain label exits early.

```dot
"Text span" -> "Button" [label="closest"]
"Button" -> "List handler" [label="bubbling click"]
"Plain label" -> "List handler" [label="no action"]
"List handler" -> "Keep rows" [label="no button"]
"List handler" -> "Delete by ID" [label="owned button"]
```

## Worked example

Create row 7 before binding the handler. Add row 9 afterward. A click on row 9's label must leave both entries present. A click on its nested Remove span resolves the button, finds ID 9 and deletes just that entry. Keyboard activation of row 7's native button empties the list. The initial report below precedes those actions.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>DOM updates and event delegation</title>
<h1 tabindex="-1">Tasks</h1>
<ul></ul>
<p id="report" role="status"></p>
<script>
const list = document.querySelector("ul");
const tasks = new Map();
function count() {
  document.querySelector("#report").textContent =
    tasks.size + " remaining";
}
function append(id, title) {
  if (tasks.has(id)) throw Error("duplicate task");
  tasks.set(id, title);
  const row = document.createElement("li");
  row.dataset.id = id;
  row.textContent = title + " ";
  const button = document.createElement("button");
  button.setAttribute("aria-label", "Remove " + title);
  const span = document.createElement("span");
  span.textContent = "Remove";
  button.append(span);
  row.append(button);
  list.append(row);
  count();
}
append("7","Grid");
list.addEventListener("click", e => {
  if (!(e.target instanceof Element)) return;
  const button = e.target.closest("button");
  if (!button || button.closest("ul") !== e.currentTarget) return;
  const row = button.closest("li");
  if (!tasks.delete(row.dataset.id)) return;
  row.remove();
  count();
  (list.querySelector("button") || document.querySelector("h1")).focus();
});
append("9","Flex");
</script>
</html>
```

```text
2 remaining
```

## Reading the result

The data attribute holds a string. Numeric keys in the map would make deletion return false even when a matching-looking ID appears in the DOM. Keep key types consistent. Supplying titles through textContent prevents markup in a title from becoming a second control.

A single listener avoids setup per insertion. Each click now walks ancestors and performs a lookup. For longer lists prefer the nearest surviving neighbor for focus so a reader does not jump back to the start. If deletion is remote, define how to restore the row and announce a failed save.

## Interview questions

### Why keep a real button?

Native buttons provide focus and keyboard activation. If a form later wraps the list, set the button type explicitly to avoid unintended submission.

### Why does a parent miss some clicks?

A child can stop propagation before the bubble listener runs. Inspect the event path and handler order. If the child deliberately owns the event, define a separate parent notification.

### Would this work unchanged for focus events?

Focus does not bubble like click. Use a capture listener or the bubbling focusin event. Recheck containment when focus moves inside a composite control.

## Revision

Bind once to a durable owner. Resolve the nearest action, verify ownership, update state and DOM together and leave focus somewhere useful.
