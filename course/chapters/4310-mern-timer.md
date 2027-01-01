{"id": "mern-timer", "p": "mern", "g": "MERN full stack", "module": "React fundamentals", "title": "Build a study timer with cleanup", "level": "Intermediate", "tags": ["Count elapsed study time when a tab runs late", "React fundamentals"], "prerequisites": "Effects, browser timers and state updates", "related": ["mern-effects", "mern-snapshot", "mern-hooks"], "sources": {"Window: setInterval() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval", "Performance: now() method - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now", "useEffect – React": "https://react.dev/reference/react/useEffect"}, "date": "2027-01-01", "project": true}

## Count elapsed study time when a tab runs late

A learner starts a timer, studies for a minute and returns to a background tab that shows only forty seconds. An implementation that adds one second for each callback measures callback deliveries. A browser may delay them when a tab is hidden or when the main thread is busy. Keep elapsed time independent of the refresh schedule.

Use a monotonic reading from performance.now for short intervals within this document. Store accumulated time from finished segments in milliseconds. During a running segment keep its start reading. A periodic callback refreshes the display using the current reading. Pausing records the exact difference at the click, including any fractional second since the last refresh. A null start means paused. Zero can be a legitimate timestamp.

## Separate the clock and the interval

The interval requests a refresh every 200 milliseconds. It is a resource owned by the running effect. Pause, reset and unmount all end that ownership, so clear the handle in cleanup. The diagram follows one running segment and a later resume. Preserve milliseconds across pauses and round down only for display.

```math
s = \left\lfloor\frac{a + (t-b)}{1000}\right\rfloor
```

Here a is accumulated milliseconds, b is the segment start and t is the latest sampled reading while running. When paused the numerator is just a.

```dot
"Paused" -> "Running" [label="remember start"]
"Running" -> "Refresh" [label="sample current time"]
"Refresh" -> "Running" [label="tick"]
"Running" -> "Paused" [label="add segment, clear"]
"Running" -> "Unmounted" [label="release interval"]
"Paused" -> "Zero" [label="reset"]
```

## Worked example

Suppose the first segment starts at 1000 and pauses at 4100. It contributes 3100 milliseconds. Four paused seconds contribute nothing. A second segment from 8100 through 10200 contributes 2100 milliseconds. The accumulated total is 5200 milliseconds, displayed as five seconds. Reset restores zero. Hiding the component deliberately discards this local session even when running.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-timer`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
0 seconds
```

## Reading the result

Start, pause, resume and reset. Then start again, hide the timer and show it. A fresh zero alone cannot prove cleanup because React can ignore updates to an unmounted component. The browser test also tracks interval handles and requires the active count to fall from one to zero on hide. Its accelerated browser clock allows several seconds to pass without delivering every ordinary tick.

A five-times-per-second refresh can render the same whole second repeatedly. Lower the frequency or schedule near the next visible change if measurements justify it. This design intentionally lacks persistence. Browser and operating system behavior during sleep can vary. For sessions across restarts define a separate durable timing policy.

## Interview questions

### Why take a fresh reading on pause?

The last tick may predate the click. Reusing that sample loses the remainder of every segment. A fresh reading preserves the final fraction.

### Why omit sample from the effect dependencies?

The callback obtains a new time and writes it without reading the previous sample. Depending on sample would restart the interval on every tick. If the refresh rate becomes a prop, include it.

### How would you keep time while the display is hidden?

Lift the timing state into an owner that remains mounted. Stop unnecessary refreshes while hidden and calculate the elapsed difference when showing the display again. If hiding should pause study instead, close the segment on hide.

## Revision

Measure elapsed intervals from timestamps, preserve fractions until display and treat the refresh handle as a resource. Test late ticks, paused time, reset and actual cleanup.
