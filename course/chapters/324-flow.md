{"id": "flow", "p": "book", "g": "Networks", "title": "Flow control", "level": "Intermediate", "tags": ["Protecting a slow receiver", "Networks"], "prerequisites": "TCP acknowledgements and buffers", "related": ["tcp", "congestion"], "sources": {"TCP Connection Establishment - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/tcp-connection-establishment/", "IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html"}, "date": "2026-12-31"}

## Protecting a slow receiver

A sender can deliver bytes faster than a receiving application consumes them. The receiver has a finite buffer. TCP advertises a receive window indicating how much sequence space it is currently prepared to accept beyond its acknowledgement position. The sender must respect that bound even on an otherwise empty network.

An ACK can advance because the receiving TCP stack accepted bytes while the application has yet to read them. Free buffer space can therefore shrink even as acknowledgement numbers rise. When the application drains the buffer, a window update can allow more data without acknowledging additional payload.

In a simplified steady state, potential new sending credit is the smaller of the receive window and congestion window minus data already in flight, floored at zero. The real sender must also track window update timing and sequence boundaries.

```dot
"Sender" -> "In-flight bytes" -> "Receiver buffer" -> "Application reads"
"Application reads" -> "Free space" -> "Window update" -> "Sender"
```

## Worked example

The advertised allowance is 8,000 bytes, congestion allowance 12,000 and flight size 5,000. Another 3,000 bytes can enter flight. If the application stops reading and the advertised allowance falls to zero, ordinary new sending stops. Reading 4,000 bytes and advertising that capacity opens the window again.

## Implementation

Save as `flow.py` and run `python flow.py` with Python 3.11 or newer.

```python
def credit(rwnd,cwnd,flight):
    assert min(rwnd,cwnd,flight)>=0
    return max(0,min(rwnd,cwnd)-flight)

for state in [(8000,12000,5000),(0,12000,0),
              (4000,12000,0),(8000,2000,2500)]:
    print(state,credit(*state))
assert credit(8000,12000,5000)==3000
assert credit(8000,2000,2500)==0
```

```text
(8000, 12000, 5000) 3000
(0, 12000, 0) 0
(4000, 12000, 0) 4000
(8000, 2000, 2500) 0
```

## Reading the result

The last example already has more in flight than the current allowance. Negative credit cannot unsend data. The sender waits for progress. This O(1) calculation is a snapshot. A 64 KiB effective window over 100 ms supports at most about 655,360 bytes per second under window-limited assumptions, even if the available link rate is higher.

## A second case · Sliding windows and flow control

A sender can transmit multiple bytes before waiting for acknowledgement. As acknowledgements advance, new space opens in the sending window. The receiver’s advertised window protects its buffers. A separate congestion window protects the network. The smaller of the two bounds outstanding data in ordinary operation.

On a path with 100 ms round-trip time, a 250 kB window supports at most 2 million bits every tenth of a second, or 20 Mbps. A 1000 kB window can fill the 80 Mbps link under ideal conditions.

Doubling the window beyond the bandwidth-delay product cannot increase the link’s capacity. Loss and delayed feedback can lower actual throughput.

## Interview questions

### Why can a zero window last a long time?

The application may not be draining its socket. TCP includes mechanisms to probe for a reopened window so that a lost update need not stall the connection forever.

### Does increasing the receive buffer always raise throughput?

If congestion control, CPU processing or the physical link already limits the flow, additional receive memory may simply increase queueing.

### Why distinguish ACK from application processing?

An ACK describes transport progress. The application could still be blocked or even fail before saving the data.

## Revision

Track advertised capacity, in-flight data and the application drain rate. The receive window protects endpoint memory.
