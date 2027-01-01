{"id": "mern-promises", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Promises and async control flow", "level": "Intermediate", "tags": ["Load independent dashboard panels without hiding partial results", "Browser programming"], "prerequisites": "Callbacks and the microtask queue", "related": ["mern-loop", "mern-closures"], "sources": {"Using promises - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises", "JavaScript execution model - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model"}, "date": "2027-01-01"}

## Load independent dashboard panels without hiding partial results

A dashboard requests tasks and optional recommendations. The first works, the second fails. Waiting for one request before starting the other wastes time. Treating the pair as a single indivisible result hides a perfectly useful task list. Start by deciding which results the page can use independently.

A promise represents the eventual outcome of an operation. It begins pending and can settle once, fulfilled with a value or rejected with a reason. An async function returns a promise. Throwing inside it rejects that promise. Awaiting a promise suspends that function's continuation and delivers its value or throws its reason when execution resumes. Other work on the thread can continue in the meantime.

## Choose a failure policy

Calling both producers starts both operations. Passing the resulting promises to `Promise.all` requests joint success. One rejection rejects the combined promise without cancelling siblings. Passing the same promises to `Promise.allSettled` instead waits for every outcome and keeps entries in input order. The diagram shows the same pair feeding two consumers. Attaching another consumer to an existing promise does not invoke the producer again.

```dot
"Start pair" -> "Tasks" [label="fulfill 2"]
"Start pair" -> "Suggestions" [label="reject"]
"Tasks" -> "All settled" [label="slot 0"]
"Suggestions" -> "All settled" [label="slot 1"]
"Suggestions" -> "All" [label="reject group"]
"All settled" -> "Partial page" [label="render both statuses"]
```

## Worked example

The in-memory data source records starts so an accidental retry is visible. Its task response contains two items. Its suggestions response throws offline after one suspension. The joint consumer reports offline. The tolerant consumer sees a two-item array and a rejection. We display a count for the first and an unavailable label for the second. Joining an empty selection should give an empty list.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Promises and async control flow</title>
<pre id="report"></pre>
<script type="module">
const starts = [];
async function load(name) {
  starts.push(name);
  await Promise.resolve();
  if (name === "suggestions") throw Error("offline");
  return ["CSS","JS"];
}
const panels = ["tasks","suggestions"];
const pending = panels.map(load);
const results = Promise.allSettled(pending);
let joint = "ok";
try {
  await Promise.all(pending);
} catch (error) {
  joint = error.message;
}
const outcomes = await results;
const labels = outcomes.map((entry, i) => {
  const value = entry.status === "fulfilled"
    ? entry.value.length : "unavailable";
  return panels[i] + " " + value;
});
if (joint !== "offline" || starts.length !== 2 ||
    (await Promise.allSettled([])).length !== 0)
  throw Error("unexpected requests");
document.querySelector("#report").textContent =
  [joint, ...labels].join("\n");
</script>
</html>
```

```text
offline
tasks 2
suggestions unavailable
```

## Reading the result

The catch handles the combined failure. The status check guards access to value because a rejected entry has a reason instead. A frequent bug is passing an array of functions directly to a combinator. Functions are accepted as plain values, so no work begins. The starts check exposes that error.

This demonstration uses a deterministic local source. With real requests, waiting for every outcome delays even a fast panel behind a slow one. Render each result as it arrives for progressive display. With hundreds of panels, bound concurrency and add deadlines. A promise that never settles prevents the tolerant join from finishing too.

## Interview questions

### Does await block the whole page?

It suspends the surrounding async function. Synchronous parsing before or after the suspension still occupies the thread. Move expensive parsing to a worker if it dominates.

### Why might a rejected request bypass a catch?

Starting an operation inside try and returning its promise without awaiting it can leave the try before rejection. Await inside the try when that scope owns recovery.

### What if recommendations require the user's course ID?

Await the identity first. Start tasks and recommendations together once their prerequisites are available. If the identity fails, avoid starting either dependent request and surface that failure separately.

## Revision

Draw dependencies before placing awaits. Start independent operations together. Choose joint success or per-result recovery and test both rejection and empty input.
