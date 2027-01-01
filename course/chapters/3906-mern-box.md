{"id": "mern-box", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Box model and sizing", "level": "Beginner", "tags": ["Find the extra pixels that make a card overflow", "Web and frontend foundations"], "prerequisites": "CSS declarations and element geometry", "related": ["mern-cascade", "mern-page"], "sources": {"box-sizing CSS property - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/box-sizing", "Element: getBoundingClientRect() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect"}, "date": "2027-01-01"}

## Find the extra pixels that make a card overflow

A 300-pixel card inside a 300-pixel column looks like an exact fit. Add padding for readability and a border for contrast and horizontal scrolling appears. The word width can refer to two different boundaries. Identify the boundary before changing the parent.

The content box contains text or child layout. Padding creates space around it. A border surrounds that padding. A margin creates external separation. Under content-box, the declared width normally sizes the content and the browser adds the two horizontal padding and border values. Under border-box, the declared width includes those additions. Margins remain external in both cases.

## Measure the same boundary you calculated

The bounding rectangle gives the border box for the ordinary untransformed single-box elements in this example. Its width can be fractional. The client width includes padding while excluding the border and any vertical scrollbar. A parent with scrollWidth greater than clientWidth suggests horizontal overflow. A clipped label or a transform can require further inspection.

Use border-box as a predictable default for components that should fit their containing column. A tiny declared width still cannot make content width negative. Large padding alone can force the resulting box to grow beyond an impossible target.

```dot
"300 px declared" -> "content box" -> "300 + 32 + 4"
"300 + 32 + 4" -> "336 px outer"
"300 px declared" -> "border box" -> "300 minus 36"
"300 minus 36" -> "264 px content"
```

## Worked example

The two cards have identical 16-pixel padding on each side and two-pixel borders. The column has 300 pixels available. For the first card the outer width is 336. The second card moves 36 pixels of decoration inside the 300-pixel budget. A third measurement demonstrates the zero-content lower bound.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Box model and sizing</title>
<style>
section { width:300px }
.card { width:100%; border:2px solid; padding:16px }
.fit { box-sizing:border-box }
.tiny { width:20px; padding:16px; border:2px solid; box-sizing:border-box }
</style>
<section>
  <div class="card">Overflow</div>
  <div class="card fit">Fits</div>
  <div class="tiny"></div>
</section>
<pre id="report"></pre>
<script>
const column = document.querySelector("section");
const widths = [...column.children].map(el => el.getBoundingClientRect().width);
const excess = column.scrollWidth - column.clientWidth;
document.querySelector("#report").textContent =
  widths.join(", ") + "\noverflow " + excess;
</script>
</html>
```

```text
336, 300, 36
overflow 36
```

## Reading the result

The empty third box has a width of 36 even though the declaration says 20. Its content reaches zero before the decorations can fit. The first card still sets the column's overflow to 36. Give the first card the fit class and reload. Its width becomes 300 and horizontal excess drops to zero.

A common workaround subtracts a fixed number of pixels in calc. That calculation drifts when a theme changes padding or border widths. A sizing rule expresses the intended boundary directly. If overflow remains after the fix, inspect margins, fixed-width descendants and unbreakable content. Hiding overflow can conceal interactive controls.

## Interview questions

### Why does width 100 percent overflow?

With content-box the percentage already consumes the containing width before borders and padding are added. Include them using border-box when the outside edge must fit.

### Does border-box include a horizontal margin?

No. Two adjacent components can still overflow because of their combined margins or a parent gap. Reserve that space in the surrounding layout.

### Why could the bounding rectangle differ from the declared border-box width?

A transform can change the visible rectangle without changing normal layout. Check the transform and inspect layout dimensions separately before blaming the box calculation.

## Revision

Name the boundary, account for both sides and measure overflow at the parent. Check the minimum size when decorations alone exceed the target.
