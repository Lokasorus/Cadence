{"id": "mern-cancel", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Cancellation timeouts and stale responses", "level": "Intermediate", "tags": ["Prevent yesterday's response from winning today's search", "Browser programming"], "prerequisites": "Fetch and async functions", "related": ["mern-fetch", "mern-loop"], "sources": {"AbortController - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/AbortController", "AbortSignal - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"}, "date": "2027-01-01"}

## Prevent yesterday's response from winning today's search

A learner types C and then CSS. The CSS response arrives first. A slow earlier lookup eventually replaces it with C lessons. Both calls succeeded, yet the screen is wrong. Request order expresses intent. Completion order reflects scheduling and latency.

Two controls solve different parts of the problem. An AbortController owns a signal. Calling abort informs operations that honor the signal that their work is no longer wanted. A generation number identifies the latest intent. Before touching visible state, compare the captured number to the current generation. This protects against operations that ignore cancellation or have already completed their cancellable work.

## Treat expiry separately

A deadline bounds waiting. `AbortSignal.timeout` provides a signal that aborts with a TimeoutError when its active-time budget expires. Combine it with a replacement signal using `AbortSignal.any`. Give a current timeout a visible retry state, while an obsolete request should leave newer results alone. Apply the same identity check to failures and loading indicators as to success.

```dot
"C starts" -> "CSS starts" [label="supersede 1"]
"CSS starts" -> "Render CSS" [label="2 equals latest"]
"C starts" -> "Late result" [label="ignores abort"]
"Late result" -> "Discard" [label="1 differs"]
"CSS starts" -> "Retry state" [label="if deadline wins"]
```

## Worked example

The test supplies a deliberately uncooperative first loader. It keeps a resolver so we can choose the exact arrival order. The second loader uses the real local server and returns CSS after reading the page. Release the older C result only then. The final trace must show one accepted result and one discard. Separately wait for a deadline to expire before passing its signal to Fetch. This probes the rejection path without betting on network speed.

## Implementation

Save as `index.html` in a new directory. There run `python -m http.server 8000 --bind 127.0.0.1` with Python 3.12. Open `http://127.0.0.1:8000/index.html` in a fresh Chrome profile. Stop each server with Ctrl+C and clear site data after the lab.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cancellation timeouts and stale responses</title>
<pre id="report"></pre>
<script type="module">
let newest = 0, active, visible = "", release;
const log = [];
async function search(term, load) {
  const ticket = ++newest;
  active?.abort();
  active = new AbortController();
  const signal = AbortSignal.any([
    active.signal, AbortSignal.timeout(5000)
  ]);
  try {
    const value = await load(term, signal);
    if (ticket !== newest) return log.push("discard " + term);
    signal.throwIfAborted();
    visible = value;
    log.push("show " + visible);
  } catch (e) {
    if (ticket === newest)
      visible = e.name === "TimeoutError" ? "retry" : "failed";
  }
}
const slow = search("C", () => new Promise(r => { release = r; }));
await search("CSS", async (term, signal) => {
  const res = await fetch("index.html", {signal});
  if (!res.ok) throw Error("HTTP failure");
  await res.text();
  return term;
});
release("C");
await slow;
if (visible !== "CSS") throw Error("stale write");
const expired = AbortSignal.timeout(1);
await new Promise(resolve =>
  expired.addEventListener("abort", resolve, {once:true}));
try {
  await fetch("index.html", {signal:expired});
  throw Error("unexpected success");
} catch (e) {
  if (e.name !== "TimeoutError") throw e;
  log.push(e.name);
}
document.querySelector("#report").textContent = log.join("\n");
</script>
</html>
```

```text
show CSS
discard C
TimeoutError
```

## Reading the result

Remove the ticket comparison to see why cancellation alone is incomplete. With the current signal check the late result throws instead of being logged as a discard. Remove both guards and C overwrites CSS. The final assertion diagnoses the stale write. A loader ignoring signals forever also stays pending forever. A generation check suppresses its writes but cannot free its resources.

Debouncing delays starting work and can reduce network traffic. Use it alongside the correctness rule because an older in-flight call may still finish during the debounce interval. Invalidate its ticket as soon as intent changes.

## Interview questions

### Can an aborted signal be reused?

It stays aborted. Allocate a fresh controller per request. A shared parent signal can still cancel all requests when leaving the screen.

### Why does the spinner disappear early?

An obsolete operation's finally block can clear a newer loading state. Guard that write too. If several panels load independently, keep separate generations per panel.

### Does abort roll back a server write?

The server may have committed before the client stopped waiting. For a booking, use a request identifier and read back the authoritative status before offering another submission.

## Revision

Cancel cooperative work, reject stale state transitions and test deliberately reversed completions. Handle a current timeout separately from superseded work.
