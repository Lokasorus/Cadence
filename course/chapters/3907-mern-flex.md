{"id": "mern-flex", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Flexbox layouts", "level": "Beginner", "tags": ["Divide a toolbar's spare width without shrinking its controls away", "Web and frontend foundations"], "prerequisites": "Content width, padding and available space", "related": ["mern-box", "mern-cascade"], "sources": {"Controlling ratios of flex items along the main axis - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Controlling_flex_item_ratios", "Element: getBoundingClientRect() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect"}, "date": "2027-01-01"}

## Divide a toolbar's spare width without shrinking its controls away

A study toolbar contains a search field and a topic selector. The search field should receive twice as much extra space as the selector. Setting widths to 66 and 33 percent appears reasonable until a fixed gap and unequal starting widths enter the picture. A flex grow factor expresses a share of distributable free space. It does not by itself specify a final width.

Flexbox lays out items along a main axis. In a row with ordinary horizontal writing that axis is horizontal. Each item starts with a flex basis. The layout algorithm determines whether the line has surplus space or a deficit after accounting for items and gaps. Minimum and maximum sizes can freeze some items and force the remaining space to be redistributed.

## Positive and negative space use different weights

For a simple surplus with no clamps, allocate the leftover width in proportion to grow factors. For a deficit, scale each shrink factor by its base size. Equal shrink factors therefore remove more pixels from a larger starting item. An automatic minimum can prevent an item with long content from shrinking. Setting a deliberate minimum of zero allows the box to shrink, but the content still needs a wrapping or truncation policy.

```dot
"available width" -> "subtract gap and bases"
"subtract gap and bases" -> "growth shares" [label="surplus"]
"subtract gap and bases" -> "scaled shrink shares" [label="deficit"]
"growth shares" -> "apply limits"
"scaled shrink shares" -> "apply limits"
```

## Worked example

A 500-pixel toolbar has a 20-pixel gap and two 120-pixel bases. Distribute 240 extra pixels as 160 and 80. Next shrink the toolbar to exactly 260 pixels, then 200. In the last case sixty pixels must go. Equal bases and shrink factors remove thirty from each.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flexbox layouts</title>
<style>
.row { display:flex; gap:20px; background:#eee }
.row div { min-width:0; overflow-wrap:anywhere; background:#dceefa }
.search { flex:2 1 120px }
.topic { flex:1 1 120px }
</style>
<div class="row"><div class="search">Search</div><div class="topic">Topic</div></div>
<pre id="report"></pre>
<script>
const row = document.querySelector(".row");
const samples = [500,260,200].map(width => {
  row.style.width = width + "px";
  const sizes = [...row.children].map(x => x.getBoundingClientRect().width);
  return width + " -> " + sizes.join(" + ");
});
row.style.width = "100%";
document.querySelector("#report").textContent = samples.join("\n");
</script>
</html>
```

```text
500 -> 280 + 200
260 -> 120 + 120
200 -> 90 + 90
```

## Reading the result

The first result is 280 and 200. The widths are not in a two-to-one ratio because the initial 120 pixels were equal. At 260 the items retain their bases. At 200 each is ninety pixels wide. The gap remains twenty throughout.

Change the search item to a nonshrinking 220-pixel basis and repeat the smallest case. Even removing all space from the topic cannot make the line fit. Allow wrapping or stack the controls at a suitable breakpoint. Real inputs may have intrinsic minimum sizes and padding, so measure their actual outer boxes. The loop forces repeated layout to teach the calculation. Let CSS handle normal resizes.

## Interview questions

### What is the difference between basis and grow?

Basis supplies a starting main size. Grow determines the share of positive free space. For equal final widths, try equal grow factors and zero bases with compatible minimums.

### Why might an item ignore a large shrink factor?

A minimum size can clamp its result. Inspect min-width and intrinsic content before increasing the factor further.

### When would Grid suit this toolbar better?

If fields in several rows must share the same column boundaries, a shared grid defines those tracks. Wrapped flex lines distribute their space independently.

## Revision

Subtract fixed gaps and bases first. Distribute surplus by grow factors, deficit by scaled shrink factors, then check minimums.
