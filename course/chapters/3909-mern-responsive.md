{"id": "mern-responsive", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Responsive layouts and media queries", "level": "Intermediate", "tags": ["Choose a breakpoint from the content budget", "Web and frontend foundations"], "prerequisites": "Column tracks, source order and CSS sizing", "related": ["mern-grid", "mern-flex", "mern-page"], "sources": {"<meta name=\"viewport\"> HTML attribute value - HTML | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport", "Using media queries - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using", "Basic concepts of grid layout - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Basic_concepts"}, "date": "2027-01-01"}

## Choose a breakpoint from the content budget

A planner has a reading queue and a summary. On a phone the cards become so narrow that lesson names wrap after every word. Picking a breakpoint because it matches a popular phone model gives no reason to trust it when a learner rotates the device or opens the app in split screen. Work backward from the space each card needs.

The layout viewport is the area CSS uses for layout. A viewport declaration with device-width and an initial scale of one helps mobile browsers use an appropriate initial layout width. CSS pixels represent layout units. A device can use multiple physical pixels to draw one CSS pixel. Leave user zoom available.

## Start from the narrow layout

Let the default style be a single column in logical reading order. A min-width media query adds a second column when the available viewport can afford it. The condition is inclusive, so test the exact boundary as well as one pixel below it. Avoid reading window width once during startup and leaving the result stale after resize.

A viewport query is appropriate when the section spans the window. In a nested dashboard, the component can be narrow even when the viewport is wide. A container query or intrinsic grid sizing may then better reflect the space that actually belongs to the component.

```dot
"viewport width" -> "reserve 32 px padding"
"reserve 32 px padding" -> "one column" [label="below 600"]
"reserve 32 px padding" -> "subtract 16 px gap" [label="600 or more"]
"subtract 16 px gap" -> "two equal columns"
```

## Worked example

Budget 276 pixels per card, a 16-pixel gap and sixteen pixels of padding at both edges. The threshold is 276 times two plus 48, or 600 pixels. At 599 there is one card per row. At 600 each receives 276 pixels. At 800 each receives 376. Resize the browser to watch the values change.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Responsive layouts and media queries</title>
<style>
body { margin:0 }
main { display:grid; padding:16px; gap:16px; grid-template-columns:minmax(0,1fr) }
section { background:#e8effa; overflow-wrap:anywhere }
@media (min-width:600px) {
  main { grid-template-columns:repeat(2,minmax(0,1fr)) }
}
</style>
<main>
  <section><h2>Queue</h2><p>Index organization and search</p></section>
  <section><h2>Progress</h2><p>4 of 12 chapters</p></section>
</main>
<pre id="report"></pre>
<script>
const grid = document.querySelector("main");
function report() {
  const tracks = getComputedStyle(grid).gridTemplateColumns;
  document.querySelector("#report").textContent = tracks;
}
report();
window.addEventListener("resize", report);
</script>
</html>
```

```text
376px 376px
```

## Reading the result

The output describes the resolved tracks at an 800-pixel viewport. The automated browser check also inspects 320, 599, 600 and 900 pixels and compares document width with viewport width. Change the gap to forty without updating the breakpoint. The boundary now yields 264 pixels per column, violating the original readability budget even though the page may still fit.

The resize handler exists for observation. CSS performs the actual reflow. Validate the assumption about 276 pixels with long translated labels, large text and real touch targets. A page free of horizontal scrolling can still be difficult to read.

## Interview questions

### Why avoid testing only two named phone models?

A bug can exist at a single transition width. Boundary tests and intermediate widths expose the range where the rules disagree.

### How would you handle a wide data table?

Keep meaningful header relationships and place the table in an explicitly labeled scrollable region when necessary. Prevent the whole page from becoming wider than the viewport.

### Why might the layout fail inside a sidebar?

The viewport can exceed the media threshold while the panel is only 300 pixels wide. Base that component's columns on the containing box or a minimum track size.

## Revision

Derive the threshold from content, padding and gaps. Use a narrow default and check both sides of every transition.
