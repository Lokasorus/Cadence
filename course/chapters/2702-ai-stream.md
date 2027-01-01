{"id": "ai-stream", "p": "ai", "g": "Generative AI", "title": "Streaming", "level": "Intermediate", "tags": ["Decode server-sent events across arbitrary network reads", "Production"], "prerequisites": "HTTP response bodies, Unicode and event-based processing", "related": ["ai-api", "opt-ollama"], "sources": {"WHATWG · Server-sent events": "https://html.spec.whatwg.org/multipage/server-sent-events.html", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html"}, "date": "2027-01-01", "module": "Production"}

## Decode server-sent events across arbitrary network reads

A study explanation begins appearing before its last sentence is ready. Streaming can shorten the wait for visible text, but it introduces more states than a single response. A stream can open, deliver several deltas, report an error or end without a completion event. The interface must know whether the text is still provisional.

## Separate three units

A transport chunk is a group of bytes delivered by a read operation. A server-sent event is a text record delimited by a blank line. A generated text delta is an application payload inside that event. One transport chunk can contain part of a Unicode character, several records or only a heartbeat comment. A model token also need not correspond to one delta.

The event-stream format uses UTF-8. Lines beginning with a colon are comments. Several data lines in one event are joined with newline characters. The event field can name a type such as delta or complete in an application-specific protocol. Decide explicitly which type signals successful completion and which fields are mandatory.

## Bound the stream

Apply limits to the buffered event size and total output, as well as elapsed time. If a user cancels, stop displaying new deltas and propagate cancellation upstream when supported. Closing a client connection may not immediately stop provider-side work. Store partial output separately from completed notes.

```dot
"Network byte reads" -> "Incremental UTF-8"
"Incremental UTF-8" -> "Complete lines"
"Complete lines" -> "Blank line boundary"
"Blank line boundary" -> "Text delta"
"Blank line boundary" -> "Completion event"
```

## Worked example

Use a small event contract with JSON data and LF or CRLF line endings. Include a non-ASCII character and an initial heartbeat. Split the same bytes at every possible boundary, including inside the accented character, and verify the final text. The parser implements the subset needed for this stream and requires an explicit completion record.

## Implementation

Save as `ai-stream.py` and run `python ai-stream.py` with Python 3.11 or newer.

```python
import codecs
import json

def consume(chunks):
    decoder = codecs.getincrementaldecoder("utf-8")()
    buf, kind, data, answer = "", "message", [], []
    total = 0
    for chunk in chunks:
        total += len(chunk)
        if total > 8192:
            raise ValueError("stream budget")
        buf += decoder.decode(chunk)
        while "\n" in buf:
            line, buf = buf.split("\n", 1)
            line = line.removesuffix("\r")
            if line:
                field, _, value = line.partition(":")
                value = value.removeprefix(" ")
                if field == "event":
                    kind = value
                elif field == "data":
                    data.append(value)
                continue
            if data:
                payload = json.loads("\n".join(data))
                if kind == "complete" and payload.get("ok") is True:
                    return "".join(answer)
                if kind != "delta" or type(payload.get("text")) is not str:
                    raise ValueError("unexpected event")
                answer.append(payload["text"])
            kind, data = "message", []
    decoder.decode(b"", final=True)
    raise EOFError("missing completion")

body = (': ready\n\nevent: delta\ndata: {"text":"caf\u00e9"}\n\n'
        'event: delta\r\ndata: {"text":" notes"}\r\n\r\n').encode()
wire = body + b'event: complete\ndata: {"ok":true}\n\n'
expected = "caf\u00e9 notes"
for i in range(len(wire)+1):
    assert consume([wire[:i], wire[i:]]) == expected
print(ascii(consume([bytes([b]) for b in wire])))
try:
    consume([body])
except EOFError as err:
    print(err)
```

```text
'caf\xe9 notes'
missing completion
```

## Reading the result

The incremental decoder holds incomplete UTF-8 bytes until the next chunk. The line buffer then holds incomplete text lines. A blank line converts collected data into one payload. The test also feeds the response one byte at a time, showing that the same message survives fragmentation. End of input without the complete event remains a failure.

This reader intentionally omits bare carriage-return framing, reconnection IDs, browser retry behavior and arbitrary event types. Use a full event-stream implementation when those features are required. For long outputs avoid repeated splitting of large buffers and enforce limits during parsing.

## Retry with care

A new generation request can produce a different continuation. Appending it to partial output can duplicate words or combine conflicting answers. Resume only when the server exposes a defined replay protocol with stable event identity. Otherwise mark the original response incomplete and start a separate attempt.

## Interview questions

### Why can decoding each network read independently fail?

A multibyte character can span reads. A strict decoder would reject the first fragment and a replacement decoder could corrupt it. Incremental decoding preserves the missing bytes.

### Are newline-delimited JSON and server-sent events interchangeable?

The former usually contains one JSON value per line. The latter groups named fields into events separated by blank lines. Their framing rules and completion conventions differ.

### What latency should be reported?

Track time to the first useful text delta, gaps between visible updates and total completion time. A connection opening or a heartbeat alone does not provide an answer.

## Revision

Decode bytes incrementally, assemble protocol events and commit the answer only after the expected completion signal. Handle cancellation and interrupted streams explicitly.
