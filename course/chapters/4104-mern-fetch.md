{"id": "mern-fetch", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "HTTP requests with Fetch", "level": "Intermediate", "tags": ["Distinguish an HTTP error from an unreadable body", "Browser programming"], "prerequisites": "Promises, URLs and HTTP status codes", "related": ["mern-promises", "mern-page"], "sources": {"Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch", "Using promises - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises"}, "date": "2027-01-01"}

## Distinguish an HTTP error from an unreadable body

The planner requests a task count and prints a confusing JSON syntax error when a page is missing. Open the Network panel. The server returned status 404 and an HTML explanation. The syntax error describes the last step in the client, hiding the more useful fact that the resource was missing.

Fetch resolves to a Response once response metadata is available, even for many HTTP errors. A network failure or a browser policy that blocks access can reject the request instead. A successful status still says little about whether the payload matches the application contract. Separate transport, status, representation and data checks so that a failure names the correct boundary.

## Give the body one owner

A response body is a stream. Reading it with text or json normally consumes it. Calling a second reader on the same response to log a parse failure can introduce another exception. This lab fetches the page itself as a small, real HTML resource. Its data field contains a JSON array. Read the body once, parse into a detached document, extract the field and validate the array. For a JSON endpoint check its media type and use the JSON reader directly.

```dot
"GET" -> "Response" [label="headers"]
"Response" -> "HTTP 404" [label="non-success"]
"Response" -> "Read HTML once" [label="200"]
"Read HTML once" -> "Validate tasks" [label="decode field"]
"Validate tasks" -> "Count" [label="strings only"]
"Validate tasks" -> "Shape error" [label="null row"]
```

## Worked example

The first request reads two string entries. The second asks the local server for an absent file. Its error page never reaches the parser. A third test passes a constructed response containing a null row to the same decoder. The status and media type pass, but the row check fails. An empty array should give zero. Follow the separate exits in the diagram as you inspect the two network entries.

## Implementation

Save as `index.html` in a new directory. There run `python -m http.server 8000 --bind 127.0.0.1` with Python 3.12. Open `http://127.0.0.1:8000/index.html` in a fresh Chrome profile. Stop each server with Ctrl+C and clear site data after the lab.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>HTTP requests with Fetch</title>
<script type="application/json" id="tasks">["DOM","HTTP"]</script>
<pre id="report"></pre>
<script type="module">
async function count(response) {
  if (!response.ok) throw Error("HTTP " + response.status);
  const type = response.headers.get("content-type") || "";
  if (type.split(";")[0].trim().toLowerCase() !== "text/html")
    throw Error("expected HTML");
  const html = await response.text();
  const doc = new DOMParser().parseFromString(html, "text/html");
  const field = doc.querySelector("#tasks");
  if (!field) throw Error("missing field");
  const rows = JSON.parse(field.textContent);
  if (!Array.isArray(rows) || !rows.every(t => typeof t === "string"))
    throw Error("invalid tasks");
  return rows.length;
}
function fixture(data) {
  return new Response('<p id="tasks">' + data + "</p>", {
    headers:{"Content-Type":"text/html"}
  });
}
const lines = [];
for (const request of [
  () => fetch("index.html"), () => fetch("missing.html"),
  () => fixture("[null]"), () => fixture("[]")
]) {
  try {
    lines.push("count " + await count(await request()));
  } catch (e) {
    lines.push(e.message);
  }
}
document.querySelector("#report").textContent = lines.join("\n");
</script>
</html>
```

```text
count 2
HTTP 404
invalid tasks
count 0
```

## Reading the result

The function accepts a Response so tests can vary the body without modifying the server. Parsing this trusted local page does not execute the embedded module again. Keep untrusted markup out of the live document. A broken JSON field would still raise a syntax error after the status checks. Preserve that error with context when diagnosing malformed data.

Downloading a whole document for two names is deliberately wasteful. A dedicated API saves bytes and DOM construction. For large collections request bounded pages and validate each page before appending it.

## Interview questions

### Does ok guarantee an array?

It covers successful HTTP statuses. Even 204 can be successful with no body. Decide whether that means an empty collection or a protocol error before parsing.

### Why can a logged response show bodyUsed true?

Another layer already read it. Have one decoder return parsed data to consumers. Clone before reading only if two independent streams justify buffering.

### Would you retry every failure?

A missing path usually needs correction. For a temporary failure on an idempotent read use bounded retries with delay. If a write might already have succeeded, establish deduplication before retrying.

## Revision

Separate request rejection, HTTP status, media type, decoding and shape. Read the stream once and exercise the decoder with both real responses and targeted fixtures.
