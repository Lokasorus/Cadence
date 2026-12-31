{"id": "application", "p": "book", "g": "Networks", "title": "Application layer", "level": "Beginner", "tags": ["Giving bytes a shared meaning", "Networks"], "prerequisites": "Transport streams and messages", "related": ["http", "transport"], "sources": {"IETF · RFC 1122": "https://www.rfc-editor.org/rfc/rfc1122.html", "IETF · RFC 9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "How the web works - Learn web development | MDN": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works"}, "date": "2026-12-31"}

## Giving bytes a shared meaning

A client sends the bytes 42. Is that a score, a record identifier or the length of the next message? The application protocol defines syntax and meaning. It also defines who may speak next, how to report errors and when an operation is complete.

With a stream transport, sender writes and receiver reads can have different boundaries. A length-prefixed protocol sends a fixed-size header containing the byte count, then exactly that many payload bytes. Both endpoints must agree on integer byte order, character encoding and maximum permitted size. Count encoded bytes, since a character can occupy several bytes.

The receiver needs state across reads. It might see half a header now and two complete messages later. A decoder that assumes one read per message works on many small tests before failing under load.

```dot
"Encode text" -> "Length and payload" -> "Stream fragments"
"Stream fragments" -> "Accumulate header" -> "Wait for stated bytes" -> "Decode complete message"
```

## Worked example

Send Hi and café using a two-byte big-endian length. Hi has two bytes and café has five. Split the stream after the first header byte and again after one byte of the next header. The decoder must retain partial data, emit exactly two messages and finish with no leftover bytes.

## Implementation

Save as `application.py` and run `python application.py` with Python 3.11 or newer.

```python
def encode(text):
    raw = text.encode("utf8")
    return len(raw).to_bytes(2,"big")+raw

wire = encode("Hi")+encode("café")
buffer,received = bytearray(),[]
for block in [wire[:1],wire[1:5],wire[5:]]:
    buffer.extend(block)
    while len(buffer)>=2:
        size = int.from_bytes(buffer[:2],"big")
        if size>4096:
            raise ValueError("frame too large")
        if len(buffer)<2+size:
            break
        received.append(buffer[2:2+size].decode("utf8"))
        del buffer[:2+size]
    print(len(received),len(buffer))
assert received==["Hi","café"] and not buffer
```

```text
0 1
1 1
2 0
```

## Reading the result

The first block leaves one byte pending. The second completes Hi and leaves another header byte. The final block completes café. Deleting prefixes repeatedly can shift remaining data. A production parser can keep a cursor and compact occasionally. Bound buffered bytes and define an EOF rule so a truncated final message is reported.

## Interview questions

### Why agree on a byte order?

The two bytes 0 and 2 can represent either 2 or 512 depending on the convention. A disagreement can make the receiver wait indefinitely.

### Is valid framing enough for a valid request?

The payload can still violate the application schema or business rules. Decode, validate and authorize before applying an effect.

### How should a protocol evolve?

Include a version or negotiated capabilities, define the meaning of missing fields and preserve existing meanings. Test a newer sender against an older receiver.

## Revision

Specify framing, encoding, limits, validation and error semantics. Test split headers, joined messages and truncated input.
