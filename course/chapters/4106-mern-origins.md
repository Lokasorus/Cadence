{"id": "mern-origins", "p": "mern", "g": "MERN full stack", "module": "Browser programming", "title": "Origins cookies and CORS", "level": "Intermediate", "tags": ["Explain a response the server sent but JavaScript cannot read", "Browser programming"], "prerequisites": "HTTP headers and Fetch", "related": ["mern-fetch", "mern-page"], "sources": {"Cross-Origin Resource Sharing (CORS) - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS", "Using HTTP cookies - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies", "Using the Fetch API - Web APIs | MDN": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"}, "date": "2027-01-01"}

## Explain a response the server sent but JavaScript cannot read

A frontend runs on one local port and an API on another. Both servers log successful requests. The browser still refuses to expose the API response to the frontend. Start by writing each origin as a tuple of scheme, host and effective port. Changing the port produces a different origin even when both processes read the same directory.

Cross-Origin Resource Sharing, or CORS, lets a server specify which browser origins may read a response. For a simple cross-origin GET the browser can send the request first and check the response afterward. For certain methods or request headers it first sends a preflight OPTIONS request to check permission. A failed preflight can prevent the actual operation.

## Cookie scope is a separate decision

Cookies are pieces of state stored and sent under rules including host, path, expiry, secure transport and same-site policy. A cookie has no port field. Two ports can therefore share a cookie's host scope while remaining different origins. Fetch defaults to same-origin credentials. Cross-origin credential inclusion requires an explicit choice, applicable cookie policy and appropriate server permission for the browser to expose the response. With credentials, the server must allow the specific origin and credentials explicitly. A wildcard origin will not suffice.

```dot
"Page on 8000" -> "Port 8000" [label="same origin"]
"Port 8000" -> "Readable 200" [label="allowed"]
"Page on 8000" -> "Port 8001" [label="simple GET"]
"Port 8001" -> "Browser check" [label="no allow origin"]
"Browser check" -> "Fetch rejects" [label="hide response"]
```

## Worked example

Use a disposable preference named studyDemo. Confirm the cookie is visible on the first page, then request that page from its own port. The second request targets the identical filename on the peer port with credentials omitted. Python's standard file server sends no CORS permission header. Expect a GET in both terminals but only one readable status in JavaScript. The diagram traces that distinction. The script expires its temporary cookie even on failure.

## Implementation

Save as `index.html` in a new directory. There run `python -m http.server 8000 --bind 127.0.0.1` with Python 3.12. Open `http://127.0.0.1:8000/index.html` in a fresh Chrome profile. Stop each server with Ctrl+C and clear site data after the lab. Before opening the page, serve the same directory in a second terminal with `python -m http.server 8001 --bind 127.0.0.1`. Append `?peer=8001` to the first page URL.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Origins cookies and CORS</title>
<pre id="report"></pre>
<script type="module">
const port = new URL(location.href).searchParams.get("peer");
if (!port || !/^\d+$/.test(port)) throw Error("supply peer port");
const peer = new URL("index.html", location.href);
peer.port = port;
if (peer.origin === location.origin) throw Error("use a second port");
const lines = [];
try {
  document.cookie = "studyDemo=compact; Path=/; SameSite=Lax";
  const saved = document.cookie.split("; ").includes("studyDemo=compact");
  lines.push("preference " + saved);
  const own = await fetch("index.html");
  lines.push("same " + own.status);
  try {
    const other = await fetch(peer, {credentials:"omit"});
    lines.push("peer " + other.status);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    lines.push("peer unreadable");
  }
} finally {
  document.cookie = "studyDemo=; Path=/; Max-Age=0";
}
document.querySelector("#report").textContent = lines.join("\n");
</script>
</html>
```

```text
preference true
same 200
peer unreadable
```

## Reading the result

A TypeError alone cannot prove CORS. Stop the second server and compare the missing GET with the earlier 200 in its log. Check the browser console for the policy diagnosis and inspect response headers. Restart the server for the original exercise. A browser that blocks all cookies may show false for the preference.

For a real planner, route the API through the application's own origin or configure an explicit origin allowlist at the API. Keep authorization checks on the server. A readable preference is useful for this lab. Sensitive session cookies should be managed by the server with appropriate secure and HttpOnly attributes.

## Interview questions

### Does a successful GET imply the page can read the body?

The server can return bytes before the browser checks response permission. An API client outside this browser context can behave differently.

### Will no-cors fix a JSON client?

The resulting opaque response cannot provide the needed status and JSON. Configure the responding service or use a same-origin route instead.

### Why might adding a custom header change the server logs?

A non-safelisted header can introduce a preflight. Check OPTIONS and its allowed methods and headers. If permissions vary by origin, ensure shared caches also vary on Origin.

## Revision

Compare origin tuples. Separate cookie eligibility, sending the request and exposing the response. Use both browser diagnostics and server logs.
