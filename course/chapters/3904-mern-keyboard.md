{"id": "mern-keyboard", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Accessible keyboard navigation", "level": "Beginner", "tags": ["Make a bookmark work with Tab, Enter and Space", "Web and frontend foundations"], "prerequisites": "Buttons, DOM events and focus", "related": ["mern-landmarks", "mern-forms"], "sources": {"Developing a Keyboard Interface | APG | WAI | W3C": "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/", "Button Pattern | APG | WAI | W3C": "https://www.w3.org/WAI/ARIA/apg/patterns/button/", "HTMLElement: focus() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus"}, "date": "2027-01-01"}

## Make a bookmark work with Tab, Enter and Space

A bookmark drawn as a clickable star appears to work until a learner puts the mouse away. A span with a click listener normally has no place in the keyboard tab order. Adding a tabindex lets the learner reach it, but leaves the activation keys, accessible name and pressed state for the developer to implement.

Choose a native button for an action. The browser exposes the button role and translates ordinary keyboard activation to a click. The same click handler can serve keyboard, pointer and assistive input. A toggle button also needs a state. A stable name such as Bookmark paired with aria-pressed tells users whether the action is currently active.

## Follow the focus through a change

Focus identifies the control receiving keyboard input. Selection or pressed state identifies a choice that can outlive focus. After a bookmark changes, keep focus on the same button. Replacing that node by rebuilding the entire toolbar can drop focus onto the document and make the next Tab jump unexpectedly.

Visible focus styling must remain distinct from the saved appearance. A solid fill can express the pressed state while an outline shows the active keyboard target. Avoid a positive tabindex that creates a second order disconnected from the layout.

```dot
"Tab" -> "focus button"
"focus button" -> "Space or Enter"
"Space or Enter" -> "native click"
"pointer" -> "native click"
"native click" -> "toggle pressed state"
"toggle pressed state" -> "keep focus"
```

## Worked example

Start with pressed false. One activation reads false and writes true. The second reads true and writes false. The script first measures these transitions programmatically, returning the page to its initial state. Then press Tab, Space and Enter. Watch the visible label below the button as the state changes.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Accessible keyboard navigation</title>
<style>
button { padding:12px; color:#11213b; background:white }
button[aria-pressed="true"] { background:#18432c; color:white }
button:focus-visible { outline:3px solid #7831b0; outline-offset:4px }
</style>
<button type="button" aria-pressed="false">Bookmark</button>
<p id="state">Unsaved</p>
<pre id="report"></pre>
<script>
const control = document.querySelector("button");
const state = document.querySelector("#state");
const read = () => control.getAttribute("aria-pressed");
control.addEventListener("click", () => {
  const pressed = read() !== "true";
  control.setAttribute("aria-pressed", String(pressed));
  state.textContent = pressed ? "Saved" : "Unsaved";
});
const trace = [read()];
control.click();
trace.push(read());
control.click();
trace.push(read());
document.querySelector("#report").textContent = trace.join(" > ");
</script>
</html>
```

```text
false > true > false
```

## Reading the result

Both activations reach the same state transition. A second handler on keydown that also flips the flag would risk toggling twice on one key action. If Space appears ineffective, log the sequence of key and click events and remove the duplicate state change. Programmatic click alone cannot prove keyboard reachability, which is why the accompanying browser test sends actual Tab, Space and Enter inputs.

The toggle takes constant application work and retains the node. Persisted bookmarks need an additional policy for delayed saves. A server failure should restore the previous state or visibly explain that a change is pending. This demonstration resets on reload.

## Interview questions

### Why compare against the string true?

Attribute reads return strings. Both nonempty strings true and false are truthy in JavaScript, so Boolean conversion would report both as pressed.

### What if the action navigates to saved items?

Use a link with a real destination. A toggle button is appropriate for changing the current item's membership.

### How should focus move when removing an item deletes its button?

Choose a predictable nearby action, often the next item's button. If the list becomes empty, move to the add control or another clear continuation.

## Revision

Use a native control, preserve a stable accessible name and test focus independently from the pressed state.
