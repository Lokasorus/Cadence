{"id": "mern-page", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "From a URL to a rendered page", "level": "Beginner", "tags": ["Why a successful request can leave a blank page", "Web and frontend foundations"], "prerequisites": "Files, URLs and the difference between client and server", "related": ["browser", "http", "hld-http"], "sources": {"Populating the page: how browsers work - Performance | MDN": "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work", "Document: DOMContentLoaded event - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Document/DOMContentLoaded_event"}, "date": "2027-01-01"}

## Why a successful request can leave a blank page

A study site returns a 200 response for a lesson, yet its heading stays empty. The developer checks the server twice. The useful question is what the browser had built when the script tried to find the heading. The server delivers bytes. The browser creates objects from those bytes and eventually turns them into pixels. Success at one step says little about the next.

For an uncached HTTPS navigation the browser interprets the URL, finds an address and establishes a secure connection unless one can be reused. The request identifies the path and query. A fragment such as `#notes` stays on the client. The response contains headers and usually a body. Parsing can start while later bytes are still arriving.

## From tokens to boxes

The HTML parser converts incoming markup into a tree called the document object model, or DOM. An ordinary inline script runs at its position in the stream. If it requests an element that appears later, the lookup returns null. Calling a method on that result can abort the script. Moving the code after its target or waiting for parsing to finish fixes this ordering mistake.

CSS rules determine computed styles. Layout resolves the dimensions and positions of boxes. Painting produces drawing instructions and compositing combines layers for display. A heading can exist in the DOM yet have no box because its display is none. These two failures need different remedies.

```dot
"response bytes" -> "HTML parser" -> "DOM"
"style rules" -> "computed styles"
"DOM" -> "computed styles"
"computed styles" -> "layout" -> "paint and composite"
```

## Worked example

Imagine the first chunk ends with a script and the second contains the heading. The first lookup sees no heading. The parser resumes and creates the heading. The listener registered by the script runs at DOMContentLoaded and reads its width. The standalone file below isolates this ordering from network latency. It sets the heading's content width to 240 pixels with no border or padding.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>From a URL to a rendered page</title>
<style>h1 { width:240px; margin:0 }</style>
<script>
const early = document.querySelector("h1");
document.addEventListener("DOMContentLoaded", () => {
  const title = document.querySelector("h1");
  const width = title.getBoundingClientRect().width;
  document.querySelector("#report").textContent =
    [early === null, title.textContent, width].join(" / ");
});
</script>
<h1>Study plans</h1>
<pre id="report"></pre>
</html>
```

```text
true / Study plans / 240
```

## Reading the result

The first value is true even on a fast machine. The ordering comes from the parser. The text and width then confirm that the element exists and participates in layout. Change the heading to `display:none`. Its text remains readable from JavaScript, but the measured width becomes zero. Restore display to see 240 again.

When diagnosing the deployed app, inspect the document and script responses in Network, then check the first exception in Console and the computed display in Elements. Avoid inserting an arbitrary delay. A slower response can exceed that delay, and a faster one wastes time. Reading geometry immediately after changing styles may force synchronous layout. Batch related writes and measurements in a larger application.

## Interview questions

### Does DOMContentLoaded mean every image is ready?

It signals completion of parsing and relevant deferred scripts. If a chart depends on a particular image, await that image's load or decode result separately.

### Why does reloading locally reproduce the null reference?

A normal inline script encounters the same incomplete tree on every parse. A late-loaded module that registers a listener after the event needs a readyState check and an immediate path.

### Would a fast API fix a white screen?

Only if slow data is the cause. Confirm the document, bundle, execution and visible boxes in order. If the title has width but remains invisible, check color, visibility and overlapping layers next.

## Revision

Separate transport, parsing, execution and rendering. Find the earliest stage where the observed state diverges from the expected one.
