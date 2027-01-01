{"id": "mern-paint", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Rendering layout and paint", "level": "Intermediate", "tags": ["Resize a progress strip without repeatedly forcing layout", "Browser programming"], "prerequisites": "CSS sizing and browser event order", "related": ["mern-box", "mern-loop"], "sources": {"Rendering performance  |  Articles  |  web.dev": "https://web.dev/articles/rendering-performance", "Window: requestAnimationFrame() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame"}, "date": "2027-01-01"}

## Resize a progress strip without repeatedly forcing layout

A dashboard stretches every lesson bar to half its container. A loop changes one width, reads its new rectangle and repeats for the next bar. Each read asks for up-to-date geometry after a style mutation. As the dashboard grows, the browser may spend its time recomputing layout in the middle of the loop.

Style resolution determines which declarations apply. Layout determines sizes and positions. Painting produces drawing instructions for visible content. Compositing combines layers for presentation. A width change can affect neighboring boxes as well as the target. A geometry read after such a change can force pending style and layout work to finish synchronously.

## Schedule by dependency

The common track is the only input. Read it once, derive every width in memory and then perform all writes together. A requestAnimationFrame callback lets us place visual work near a rendering opportunity. Its timing depends on the browser and display. It does not make expensive JavaScript free. The diagram separates one read, three writes and a later verification read. The verification is test instrumentation and can be removed from the production update.

```dot
"Measure track" -> "240 CSS pixels" [label="one read"]
"240 CSS pixels" -> "Clamp ratios" [label="0 to 1"]
"Clamp ratios" -> "Write widths" [label="0, 120, 240"]
"Write widths" -> "Verify geometry" [label="next frame"]
```

## Worked example

Use a 240 pixel content area with no padding or border. Inputs represent fractions completed. A negative value is clipped to zero. Half produces 120 pixels. An import reporting 125 percent is clipped to the full track. For a ratio r and width W in CSS pixels the displayed width is

```math
w = W \min(1,\max(0,r))
```

Clipping is a presentation rule. Preserve the original invalid values for diagnosis. The program rejects non-finite inputs separately because clamping NaN still yields NaN.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rendering layout and paint</title>
<style>
#track { width:240px; background:#eee }
.bar { height:14px; margin:4px 0; background:teal }
</style>
<div id="track" aria-hidden="true">
  <div class="bar"></div>
  <div class="bar"></div>
  <div class="bar"></div>
</div>
<pre id="report"></pre>
<script>
const track = document.querySelector("#track");
const bars = [...track.children];
function width(total, ratio) {
  if (!Number.isFinite(ratio)) throw Error("missing progress");
  return total * Math.min(1, Math.max(0, ratio));
}
const values = [-0.1, 0.5, 1.25];
requestAnimationFrame(() => {
  const total = track.getBoundingClientRect().width;
  const sizes = values.map(r => width(total, r));
  bars.forEach((bar,i) => bar.style.width = sizes[i] + "px");
  requestAnimationFrame(() => {
    const actual = bars.map(b => b.getBoundingClientRect().width);
    if (actual.join() !== "0,120,240") throw Error("check box model");
    let reason = "";
    try { width(total, NaN); } catch (e) { reason = e.message; }
    document.querySelector("#report").textContent =
      actual.join(" ") + " CSS pixels\n" + reason;
  });
});
</script>
</html>
```

```text
0 120 240 CSS pixels
missing progress
```

## Reading the result

Add horizontal padding to the track and the rectangle now includes padding. A width based on that rectangle can overflow the available content area. Inspect computed styles and select a matching measurement or let CSS handle percentages directly. Real layouts may also produce fractional pixels. Compare with a tolerance when exact fractions are unrepresentable.

For static bars a CSS percentage with a bounded custom property is simpler. For repeated animation a transform about the left edge can change the visual fill while preserving layout. That changes visual geometry without making siblings reflow. Profile the actual device before assuming layer promotion.

## Interview questions

### Why can a read be expensive?

The browser may owe layout work from an earlier write. A second read with no intervening changes can reuse the result. Check the trace before attributing cost to the getter itself.

### Is the second callback proof the user saw the first frame?

It establishes a subsequent callback opportunity. Screens may drop frames and background tabs may pause callbacks. Test final geometry separately from perceived smoothness.

### How would you handle a responsive track?

Prefer percentage widths or observe container size changes and coalesce writes. Avoid resizing the observed container from its own measurement callback if that creates a feedback loop.

## Revision

Identify the geometry dependency. Batch reads and writes, choose matching box dimensions and verify the visual result independently of timing.
