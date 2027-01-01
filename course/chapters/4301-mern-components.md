{"id": "mern-components", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Components JSX and props", "level": "Beginner", "tags": ["Reuse a lesson card without sharing a selection", "React fundamentals"], "prerequisites": "Functions, object destructuring and HTML buttons", "related": ["mern-vite", "mern-callbacks"], "sources": {"Your First Component – React": "https://react.dev/learn/your-first-component", "Passing Props to a Component – React": "https://react.dev/learn/passing-props-to-a-component", "Writing Markup with JSX – React": "https://react.dev/learn/writing-markup-with-jsx", "createRoot – React": "https://react.dev/reference/react-dom/client/createRoot"}, "date": "2027-01-01", "project": true}

## Reuse a lesson card without sharing a selection

A study page has two cards. The first opens Grid. The second represents a lesson whose title has not been supplied. Copying markup and changing a few strings seems easy until someone updates the first button's accessible label and forgets the second. A component centralizes the rule that produces the heading, button name and availability together.

A React function component describes part of the screen from its inputs, called props. JSX is syntax that a build tool transforms into JavaScript expressions that describe elements. A lowercase name such as button describes a host element. A capitalized name such as Lesson refers to a component. Curly braces let an expression contribute a value to that description.

## Trace the data in both directions

App owns the selected title. Each Lesson receives a title and a function it may call when activated. A child should treat its props as read-only. Rendering computes what should appear for the current inputs. Responding to a click happens later in an event handler. Calling the setter schedules another render so the parent can show a new status. React commits the necessary changes to the DOM. The upward arrow in the diagram is a callback invocation, not a child rewriting its parent.

```dot
"App" -> "Lesson A" [label="Grid and callback"]
"App" -> "Lesson B" [label="blank title"]
"Lesson B" -> "Disabled" [label="no choice"]
"Lesson A" -> "App" [label="choose Grid"]
"App" -> "Status" [label="selected title"]
```

## Worked example

The first render supplies a title with spaces around Grid. Trimming leaves four letters. The other title becomes an empty string. The visible fallback is Untitled, and its button is disabled so the fallback cannot become a fake selection. Activate Open Grid and the status changes from Choose a lesson to Selected Grid. The second card stays unavailable.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-components`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Choose a lesson
```

## Reading the result

The HTML entry supplies a mounting point. The root call connects React to that node. Passing an arrow function defers selection until a click. Replacing it with an immediate call runs the setter while rendering a child and can cause a render-phase update warning or repeated renders. Check when the expression executes before investigating the button.

The example assumes both titles are strings and that titles identify choices for display only. Real lessons can share titles. Send a stable ID in the callback and derive the display title from current data when selection must survive renaming.

## Interview questions

### Why capitalize Lesson?

JSX treats local component references differently from host tag names. A lowercase lesson would target a DOM element and never invoke this function.

### Can the child remember its own selected flag?

It can own independent state, but two local flags permit two simultaneous selections. For a single choice keep the selected ID in their common owner and derive each flag.

### How would you show why a button is unavailable?

Provide visible explanatory text associated with the control and keep the heading meaningful. A disabled native button may be skipped during keyboard navigation, so a hover-only explanation is insufficient.

## Revision

Build markup from props, keep selection in its owner and invoke callbacks only on the intended event. Test both usable and unavailable inputs.
