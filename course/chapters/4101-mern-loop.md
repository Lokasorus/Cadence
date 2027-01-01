{"id": "mern-loop", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Event loop tasks and microtasks", "level": "Intermediate", "tags": ["Predict when a saved badge changes", "Browser programming"], "prerequisites": "Callbacks and synchronous execution", "related": ["mern-callbacks", "mern-page"], "sources": {"Using microtasks in JavaScript with queueMicrotask() - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide", "JavaScript execution model - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model", "Using promises - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises"}, "date": "2027-01-01"}

## Predict when a saved badge changes

A save handler switches a label to Saving, queues a promise callback to mark it Saved and schedules an audit with a zero-delay timer. A learner expects the timer to win because it was registered first. Another expects to see both labels on screen. To evaluate either prediction we need to distinguish running JavaScript from displaying pixels.

A task is a unit of work the browser can select, such as running a timer callback or dispatching input. While synchronous calls are running on this thread, a ready timer cannot interrupt the current stack of function calls. Registering a timer with delay zero merely makes it eligible for later scheduling once timer conditions are met.

## Inside a checkpoint

Promise reactions on settled promises and functions submitted through `queueMicrotask` use the microtask queue. At a microtask checkpoint the browser runs queued microtasks in order until the queue empties, including newly enqueued work. This happens when the script finishes here, before another task runs. A rendering opportunity can then occur. The browser has discretion over when to draw, so two label writes in this interval may produce just one visible state. The diagram follows the log, with each node naming the next observable action.

```dot
"Script" -> "Saving" [label="synchronous"]
"Saving" -> "Save reaction" [label="stack empties"]
"Save reaction" -> "Observer" [label="already queued"]
"Observer" -> "Nested audit" [label="added by reaction"]
"Nested audit" -> "Timer" [label="queue empty"]
```

## Worked example

Write start. Register the timer, then queue the reaction and the observer. Immediately change the label to Saving and log it. The reaction writes Saved and adds a nested audit behind the waiting observer. The observer reads Saved. Only after the nested audit can the timer publish the log. The guard fails if a refactor moves the label change to a later timer.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Event loop tasks and microtasks</title>
<p id="badge">Idle</p>
<pre id="report"></pre>
<script>
const badge = document.querySelector("#badge");
const log = ["start"];
setTimeout(() => {
  const result = log.concat("timer").join(" ");
  if (result !== "start Saving commit Saved audit timer")
    throw Error("unexpected order " + result);
  document.querySelector("#report").textContent = result;
}, 0);

Promise.resolve().then(() => {
  badge.textContent = "Saved";
  log.push("commit");
  queueMicrotask(() => log.push("audit"));
});
queueMicrotask(() => log.push(badge.textContent));
badge.textContent = "Saving";
log.push(badge.textContent);
</script>
</html>
```

```text
start Saving commit Saved audit timer
```

## Reading the result

Try replacing the reaction's scheduling call with a second zero-delay timer. The observer still runs before either timer and reads Saving. The first timer now reports an incomplete log. Use the ordering contract to explain this failure before changing delays.

For one quick state update a microtask can combine synchronous changes before observers run. Thousands of recursively queued microtasks can instead keep the queue nonempty and delay input and drawing. Split large batches into bounded tasks or move computation to a worker. A timer used here to observe order would be a poor way to signal that a network write succeeded.

## Interview questions

### Is zero a deadline for a timer?

It requests a delay before eligibility. Long synchronous work or background throttling can postpone delivery. A smaller delay cannot interrupt a running calculation.

### How can the audit run after the observer even though the reaction began first?

The reaction appends a separate job at the tail. Calling the audit synchronously inside the reaction would move its log before the observer.

### Would awaiting a resolved promise between chunks keep scrolling smooth?

Each continuation can enqueue the next one during the same checkpoint. Yield to another task and measure responsiveness. If each chunk alone exceeds the frame budget, reduce its size too.

## Revision

Trace synchronous calls first. Drain microtasks including appended jobs. Then consider later tasks and possible rendering opportunities separately.
