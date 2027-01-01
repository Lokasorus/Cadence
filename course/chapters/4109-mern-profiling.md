{"id": "mern-profiling", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Profiling web performance", "level": "Intermediate", "tags": ["Find the expensive phase in a catalogue update", "Browser programming"], "prerequisites": "DOM layout and array transformations", "related": ["mern-paint", "mern-task-filter"], "sources": {"Performance: measure() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Performance/measure", "Performance panel: Analyze your website's performance  |  Chrome DevTools  |  ": "https://developer.chrome.com/docs/devtools/performance/overview"}, "date": "2027-01-01"}

## Find the expensive phase in a catalogue update

Searching a long catalogue feels slow. One developer blames string matching. Another blames building list items. A single elapsed time around both cannot separate them. Instrument a reproducible interaction with known input and mark the points where responsibility changes.

The Performance API records named marks on a page's timeline. A measure spans two marks and reports a duration in milliseconds. Start with an isolated fixture and a known match count. Record a performance trace while reloading the page, then locate the named measures in the Timings track. Inspect the main thread below them for scripting, layout, paint and unrelated work.

## Define what the interval excludes

This lab separates filtering from constructing and inserting a bounded result list. The second interval ends when the DOM is updated. The browser may lay out and paint later. Calling this duration time to visible results would overstate the measurement. The dotted boundary in the diagram marks the remaining work. A forced geometry read could pull some layout into the interval and change what is being measured.

```dot
"Start" -> "Matches ready" [label="filter rows"]
"Matches ready" -> "DOM replaced" [label="build 20 nodes"]
"DOM replaced" -> "Visible pixels" [style=dashed,label="outside marks"]
```

## Worked example

Generate IDs zero through 999. Every fourth row is tagged css. Exactly 250 rows match, from 0 through 996. The visible cap of 20 means the last displayed ID is 76. Change the cap and keep the matching count fixed to isolate the cost of adding nodes. The report compares invariant counts and verifies the existence of two valid timing records. Inspect the console table for your own durations.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Profiling web performance</title>
<ol></ol>
<pre id="report"></pre>
<script>
const rows = Array.from({length:1000}, (_, id) => ({
  id, tag:id % 4 === 0 ? "css" : "js"
}));
function update(tag, cap) {
  if (!Number.isInteger(cap) || cap < 0) throw RangeError("bad cap");
  performance.mark("query-start");
  const hits = rows.filter(row => row.tag === tag);
  performance.mark("filtered");
  const nodes = hits.slice(0, cap).map(row => {
    const li = document.createElement("li");
    li.textContent = String(row.id);
    return li;
  });
  document.querySelector("ol").replaceChildren(...nodes);
  performance.mark("inserted");
  const measures = [
    performance.measure("matching","query-start","filtered"),
    performance.measure("insertion","filtered","inserted")
  ];
  console.table(measures.map(m => ({phase:m.name, ms:m.duration})));
  if (!measures.every(m => Number.isFinite(m.duration) && m.duration >= 0))
    throw Error("invalid timing");
  for (const mark of ["query-start","filtered","inserted"])
    performance.clearMarks(mark);
  for (const m of measures) performance.clearMeasures(m.name);
  return [hits.length, nodes.length];
}
const empty = update("sql", 20);
const full = update("css", 20);
if (empty.join() !== "0,0" || full.join() !== "250,20")
  throw Error("wrong rows");
let diagnostic;
try { update("css", -1); } catch (e) { diagnostic = e.message; }
document.querySelector("#report").textContent =
  full[0] + " matches " + full[1] + " shown\n" + diagnostic;
</script>
</html>
```

```text
250 matches 20 shown
bad cap
```

## Reading the result

Zero is a valid reported duration for very short work at limited timer precision. The example clears its entries after logging so repeated searches do not accumulate measurements. A negative cap needs a guard because slice with a negative end would quietly select nearly the entire list.

For a comparison, repeat the same query under the same CPU settings, separate cold from warmed runs and report a median and a slow percentile with sample size. Inspect slow traces for garbage collection or long layout work. A cap improves initial work but requires a way to reach later results. Never claim an improvement from the fixture's count alone.

## Interview questions

### Why use marks instead of subtracting wall-clock timestamps?

They share a monotonic performance timeline and can be correlated with the trace. For remote requests use request timing too and avoid subtracting unsynchronized server clocks.

### What does a short insertion measure miss?

Rendering may happen later. Follow the trace through the next paint and compare with the interval. If layout already appears inside the measure, look for a synchronous geometry read.

### How would overlapping queries corrupt these results?

Reusing mark names can pair one request's start with another's end. Tag marks by request or retain explicit timestamp values. Clear only entries owned by that request.

## Revision

Define the interaction, preserve a correctness check and name interval boundaries. Report measured durations separately from counts and distinguish DOM work from visible presentation.
