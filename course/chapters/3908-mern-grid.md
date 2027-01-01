{"id": "mern-grid", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Grid layouts", "level": "Beginner", "tags": ["Keep lesson columns aligned across multiple rows", "Web and frontend foundations"], "prerequisites": "Box dimensions and flexible layouts", "related": ["mern-flex", "mern-box"], "sources": {"Basic concepts of grid layout - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Basic_concepts", "Element: getBoundingClientRect() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect"}, "date": "2027-01-01"}

## Keep lesson columns aligned across multiple rows

A dashboard has four cards in two rows. The first card has a long heading and the next one contains a short number. With independently wrapped rows, their dividing lines can drift apart. A grid defines shared tracks so that items in different rows can agree on column positions.

A track is the space between adjacent grid lines. An explicit template defines the starting columns. Additional rows can appear automatically as the browser places items. A grid area may span multiple tracks, including the gap between them. DOM order still matters for keyboard navigation and reading order.

## Think of fractions as shares of remaining space

The fr unit distributes flexible space after fixed tracks, gaps and other sizing constraints. In the simple grid below both columns have a zero track minimum. One fraction receives a third of the remaining width and the two-fraction column receives two thirds. A plain flexible track can have an automatic minimum driven by its contents. A long unbroken identifier can then force unexpected overflow.

The minimum in minmax controls the track. A separate overflow-wrap rule gives long text an opportunity to break. Fixing the track without addressing its contents can leave text painting outside its intended cell.

```dot
"620 px grid" -> "20 px gap"
"20 px gap" -> "600 px shared space"
"600 px shared space" -> "column 1 = 200"
"600 px shared space" -> "column 2 = 400"
"column 1 = 200" -> "summary spans 620"
"column 2 = 400" -> "summary spans 620"
```

## Worked example

A 620-pixel report reserves twenty pixels for the column gap. Each fraction is 200 pixels. The second column begins 220 pixels after the left edge. A final summary spans from the first line to the last explicit column line. At 320 pixels the same rules leave exactly 300 pixels of flexible space.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Grid layouts</title>
<style>
main { display:grid; gap:12px 20px;
  grid-template-columns:minmax(0,1fr) minmax(0,2fr) }
main div { background:#e6f1e0; overflow-wrap:anywhere }
.total { grid-column:1 / -1 }
</style>
<main>
  <div>Queues</div><div>Read the implementation</div>
  <div>IndexDesignWithoutSpaces</div><div>Compare plans</div>
  <div class="total">Two topics</div>
</main>
<pre id="report"></pre>
<script>
const grid = document.querySelector("main");
const result = [620,320].map(width => {
  grid.style.width = width + "px";
  const [a,b,c,d,total] = [...grid.children].map(x => x.getBoundingClientRect());
  const aligned = a.left === c.left && b.left === d.left;
  return [a.width,b.width,total.width,aligned].join(" ");
});
grid.style.width = "100%";
document.querySelector("#report").textContent = result.join("\n");
</script>
</html>
```

```text
200 400 620 true
100 200 320 true
```

## Reading the result

Both widths produce aligned column starts. The summary includes the internal gap, so its measured width equals the container width. Setting two columns to 50 percent each would already consume the full width before adding the gap. In that case the layout can overflow by twenty pixels.

For a real dashboard, narrow screens may need one column to maintain legibility. Use a content-based breakpoint. If a layout displays records with headers that define the meaning of cells, consider a semantic table. CSS alignment alone cannot create the relationships that a table exposes to assistive technology.

## Interview questions

### Why use a negative line number?

Minus one points to the end of the explicit grid. Adding another explicit column still lets a spanning summary cover the full template.

### What if a fifth ordinary card appears?

Automatic placement can create another implicit row. Define grid-auto-rows when those rows need a controlled size and test long content.

### Why avoid visually reversing a pair of cards?

Keyboard and assistive reading order normally follow the document. Keep dependencies in logical source order and let visual placement reinforce them.

## Revision

Calculate widths after gaps. Share track definitions across rows, deliberately choose minimums and preserve meaningful reading order.
