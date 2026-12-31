{"id": "handshake", "p": "book", "g": "Networks", "title": "Three-way handshake", "level": "Intermediate", "tags": ["Synchronizing two independent byte streams", "Networks"], "prerequisites": "TCP sequence and acknowledgement numbers", "related": ["tcp", "termination"], "sources": {"TCP 3-Way Handshake Process - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/tcp-3-way-handshake-process/", "IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html"}, "date": "2026-12-31"}

## Synchronizing two independent byte streams

TCP is bidirectional. Each endpoint chooses an initial sequence position and needs evidence that the peer received it. A SYN introduces one direction. The peer combines its own SYN with an acknowledgement of the first. The final ACK confirms the second direction. This is the ordinary active-open and passive-open exchange.

The sequence number identifies the sending direction. The acknowledgement refers to the peer's direction. SYN consumes one position even without payload. A pure ACK consumes no position. Counting all control messages as one byte gives the wrong starting position for the first data.

```dot
"Client · SYN seq 100" -> "Server · SYN ACK seq 700 ack 101" -> "Client · ACK seq 101 ack 701" -> "First client data at 101"
```

## Worked example

The client starts at 100 and the server at 700. The server expects client position 101 after the SYN. The client expects server position 701 after the reply. Sending five bytes from 101 covers 101 through 105. The next cumulative acknowledgement is 106.

## Implementation

Save as `handshake.py` and run `python handshake.py` with Python 3.11 or newer.

```python
MOD = 2**32
def advance(seq,size=0,syn=False,fin=False):
    return (seq+size+int(syn)+int(fin))%MOD

client,server = 100,700
print("SYN",client)
client = advance(client,syn=True)
print("SYN ACK",server,client)
server = advance(server,syn=True)
print("ACK",client,server)
print("After five bytes",advance(client,5))
assert advance(client)==101 and server==701
assert advance(MOD-1,syn=True)==0
```

```text
SYN 100
SYN ACK 700 101
ACK 101 701
After five bytes 106
```

## Reading the result

The counter update uses constant work and wraps at the 32-bit boundary. Comparing wrapped numbers is more subtle than ordinary integer ordering. The example only advances positions. It does not model retransmission timers, simultaneous opening, options or acceptance windows. Initial sequence values are chosen solely for arithmetic clarity.

## A second case · TCP handshake, sequence and close

TCP establishes independent byte-number spaces in each direction. A client proposes an initial sequence number in SYN. Its peer acknowledges that number plus one and proposes its own. The final ACK confirms the peer’s start. Subsequent cumulative acknowledgements point to the first missing byte.

Start at 100 and send 40 bytes after the SYN. They occupy 101 through 140. A receiver with all 40 bytes acknowledges 141. A FIN sent at 141 consumes another position, giving acknowledgement 142.

Closing one direction still permits traffic in the other. The endpoint entering TIME_WAIT can acknowledge a repeated FIN if its previous response was lost.

## Interview questions

### Why is the last ACK needed?

The server needs confirmation that its initial position reached the client. The first SYN cannot acknowledge a server sequence number that the client has not yet received.

### Can the third message carry data?

An ordinary establishing ACK can also carry client data. Those payload bytes consume sequence positions even though the ACK flag itself does not.

### Does the handshake establish application identity?

TCP establishes transport state. A protected application connection uses additional authentication and security protocols to establish server identity.

## Revision

Use one sequence ledger per direction. Advance for SYN and data, acknowledge the peer's next expected position and leave pure ACKs out of byte counts.
