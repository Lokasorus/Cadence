{"id": "hld-http-versions", "p": "system", "g": "Communication", "title": "HTTP versions", "level": "Intermediate", "tags": ["Explain why one lost packet can delay unrelated resources", "Communication"], "prerequisites": "TCP byte ordering, streams and HTTP semantics", "related": ["hld-http", "tcp", "congestion"], "sources": {"IETF · RFC9112": "https://www.rfc-editor.org/rfc/rfc9112.html", "IETF · RFC9113": "https://www.rfc-editor.org/rfc/rfc9113.html", "IETF · RFC9114": "https://www.rfc-editor.org/rfc/rfc9114.html", "IETF · RFC9000": "https://www.rfc-editor.org/rfc/rfc9000.html"}, "date": "2026-12-31"}

## Explain why one lost packet can delay unrelated resources

A dashboard requests a small profile, a large chart and a menu. All three requests are independent. On a mobile link a missing packet from the chart can make the menu arrive late even if the menu's own data has reached the receiver. To explain this, separate application request ordering from transport delivery ordering.

HTTP/1.1 uses persistent connections. Pipelined responses on one connection must appear in request order. Clients can instead use several connections, each with its own setup and congestion behavior. HTTP/2 divides messages into frames and multiplexes streams over TCP. It removes the need to finish one HTTP response before sending another stream's frames. TCP still exposes an ordered byte stream. A gap in earlier bytes can hide later frames from the HTTP layer.

```dot
"One TCP byte stream" -> "Missing bytes for chart"
"Missing bytes for chart" -> "Later bytes wait"
"Later bytes wait" -> {"Chart frames" "Menu frames"}
```

## Change the transport boundary

HTTP/3 maps HTTP streams onto QUIC. Reliable delivery is ordered within individual streams. With no other dependencies, bytes for the menu can be delivered while chart bytes await recovery. Congestion control, connection flow control, shared packets and header compression dependencies can still affect multiple streams. A different protocol cannot remove a slow database query.

Offer a negotiated protocol at the edge and retain a compatible path for clients or networks without QUIC support. Keep backend contracts stable. `GET /dashboard/menu` reads `menu(owner,revision,items)`. An authorized PUT commits a revision before invalidating its cache entry. A protocol change should preserve identity checks and conditional write behavior. Protect the origin hop as well as the user connection.

```dot
"Client" -> "Negotiated edge"
"Negotiated edge" -> "HTTP/2 over TCP"
"Negotiated edge" -> "HTTP/3 over QUIC"
"HTTP/3 over QUIC" -> {"Chart stream waits" "Menu stream ready"}
```

## Worked example

At 200 page loads/s with a 500 KB chart, a 10 KB profile and a 5 KB menu, peak payload is 103 MB/s. A thousand versioned chart bodies need 500 MB. Changing transport leaves this basic byte demand intact. Measure page completion and time to usable menu separately.

In a simplified delivery trace, the first chart chunk arrives at 10 ms. Its second chunk is recovered at 90 ms. A menu chunk physically arrives at 25 ms and a later chart chunk arrives at 35 ms. Keep the same physical arrivals in both models. Compare when the application can observe each chunk.

## Implementation

Save as `hld-http-versions.py` and run `python hld-http-versions.py` with Python 3.11 or newer.

```python
# The array order is the sender's byte order. Times are physical arrivals.
chunks = [("chart", 10), ("chart", 90), ("menu", 25), ("chart", 35)]

def deliver(trace, shared):
    ready = {}
    events = []
    for stream, arrival in trace:
        key = "connection" if shared else stream
        visible = max(arrival, ready.get(key, 0))
        ready[key] = visible
        events.append((stream, visible))
    return events

tcp = deliver(chunks, True)
quic = deliver(chunks, False)
print("ordered connection", tcp)
print("ordered streams", quic)
assert tcp[2][1] == 90 and quic[2][1] == 25
assert tcp[3][1] == quic[3][1] == 90
assert deliver([("a", 1), ("b", 2)], True) == deliver([("a", 1), ("b", 2)], False)
```

```text
ordered connection [('chart', 10), ('chart', 90), ('menu', 90), ('chart', 90)]
ordered streams [('chart', 10), ('chart', 90), ('menu', 25), ('chart', 90)]
```

## Reading the result

The menu becomes visible 65 ms earlier under independent stream ordering. The final chart chunk waits until 90 ms in both models. The array reports sender order with a visibility timestamp, so the independent-stream output is intentionally not chronological. The program computes one prefix maximum per ordering domain. Time is expected O(n) for n chunks, with O(s) state for s streams plus the output.

This example isolates delivery ordering. It is neither a wire implementation nor a measured speedup. In a rollout compare protocol negotiation, connection reuse, loss, fallback frequency and page timings by region and client. A blocked UDP path should fall back within a bounded setup budget. Do not automatically replay operations with side effects after a connection failure without retry protection.

## Interview questions

### Did HTTP/2 eliminate head-of-line blocking?

It allowed HTTP streams to interleave. A missing segment can still delay the ordered TCP data that carries later frames for other streams.

### Is HTTP/3 unreliable because QUIC uses UDP?

QUIC implements acknowledgements, loss recovery, congestion control and reliable streams above UDP. An HTTP request does not become an unordered collection of independent datagrams.

### How would you compare protocols fairly?

Randomize comparable clients, keep payloads, server work and cache policy aligned, and report cold connections separately from warm ones. Include fallback attempts and inspect both fast and lossy network cohorts.

## Revision

Distinguish HTTP response order, connection byte order and per-stream order. Measure a user-visible milestone before claiming a protocol improvement.
