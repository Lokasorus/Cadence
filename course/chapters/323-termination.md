{"id": "termination", "p": "book", "g": "Networks", "title": "Connection termination", "level": "Intermediate", "tags": ["Closing one direction at a time", "Networks"], "prerequisites": "TCP handshake and ordered streams", "related": ["handshake", "tcp"], "sources": {"TCP 3-Way Handshake Process - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/tcp-3-way-handshake-process/", "IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html"}, "date": "2026-12-31"}

## Closing one direction at a time

A client sends an entire input stream and then expects a computed result. Closing its sending direction can signal that no more input will arrive while leaving it able to read the reply. TCP maintains independent directional state. A FIN follows the last queued byte in one direction and consumes one sequence position.

In a common orderly close, the active closer sends FIN and the peer acknowledges it. The peer application may still have output. It enters a state often called CLOSE-WAIT until it closes its own direction. The original closer can receive the remaining data and later acknowledge the peer's FIN. The two control actions can be combined when timing permits.

TIME-WAIT lets the endpoint handle a repeated final FIN if the last ACK was lost and helps old segments age out before a connection identity is reused.

```dot
"Client sends FIN" -> "Server acknowledges" -> "Server sends remaining result" -> "Server sends FIN" -> "Client acknowledges" -> "TIME-WAIT"
```

## Worked example

Client A's next position is 51. B's is 90. A closes first, so B acknowledges 52. B returns three bytes at positions 90 through 92. Its FIN takes 93, and A acknowledges 94. The numbers are independent even though the directions share one connection.

## Implementation

Save as `termination.py` and run `python termination.py` with Python 3.11 or newer.

```python
class Direction:
    def __init__(self,start):
        self.next = start
        self.closed = False
    def send(self,data=b"",finish=False):
        if self.closed:
            raise ValueError("direction already closed")
        self.next += len(data)+int(finish)
        self.closed = finish
        return self.next

a,b = Direction(51),Direction(90)
print(a.send(finish=True))
print(b.send(b"yes"))
print(b.send(finish=True))
assert a.closed and b.closed and b.next==94
```

```text
52
93
94
```

## Reading the result

The two objects count the next sequence positions in a small no-loss trace. B can still send after A has finished. Each operation takes constant bookkeeping. A real implementation also handles acknowledgements, queued data, retransmissions and timers. In the normal byte-stream API a read returning EOF follows previously buffered peer data.

## Interview questions

### Why do diagrams sometimes show three packets and sometimes four?

An acknowledgement of the peer's FIN can share a segment with a local FIN when the application is also ready to close.

### What might many persistent CLOSE-WAIT sockets indicate?

The local application may have received remote EOF but failed to close its own side. Check cleanup paths and whether unfinished responses justify the delay.

### How does a reset differ?

A reset aborts a connection. Applications may encounter errors and cannot assume pending data was delivered as part of an orderly close.

## Revision

Trace each direction through its last data byte and FIN. Distinguish half-close, peer EOF, application cleanup and TIME-WAIT.
