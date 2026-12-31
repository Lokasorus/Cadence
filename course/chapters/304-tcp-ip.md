{"id": "tcp-ip", "p": "book", "g": "Networks", "title": "TCP/IP", "level": "Beginner", "tags": ["The Internet stack in four layers", "Networks"], "prerequisites": "OSI layers and encapsulation", "related": ["osi", "transport"], "sources": {"Layers of OSI Model - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/open-systems-interconnection-model-osi/", "IETF · RFC 1122": "https://www.rfc-editor.org/rfc/rfc1122.html", "IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html"}, "date": "2026-12-31"}

## The Internet stack in four layers

An application can communicate across Wi-Fi, Ethernet and other link technologies without learning the details of each. IP supplies a common packet format and addressing model. The link layer handles each individual hop. The transport protocol supplies the conversation semantics needed by endpoint processes, and the application defines the meaning of its messages.

The common four-layer Internet model groups application, presentation and session functions together and combines physical and data-link responsibilities in the link layer. A five-layer teaching model separates the physical medium again. What matters is which entity consumes each header, rather than the count of names.

IP provides best-effort packet delivery. An application needing an ordered byte stream can choose TCP. One needing datagram boundaries can choose UDP and decide how to handle lost or reordered messages. HTTP/3 uses QUIC over UDP and obtains reliability inside QUIC.

```dot
"Application" -> {"TCP stream" "UDP datagrams"}
{"TCP stream" "UDP datagrams"} -> "IP" -> {"Ethernet" "Wi-Fi"}
```

## Worked example

A link allows an IP packet of 1,500 bytes. Assume a 20-byte IPv4 header and a 20-byte TCP header without options. The payload budget is 1,460 bytes. A 3,000-byte stream split into maximum-size segments uses 1,460, 1,460 and 80 bytes. A tunnel that reduces effective MTU changes the split even though the application still writes 3,000 bytes.

## Implementation

Save as `tcp-ip.py` and run `python tcp-ip.py` with Python 3.11 or newer.

```python
def split_stream(length,mtu,ip=20,tcp=20):
    budget = mtu-ip-tcp
    if length < 0 or budget <= 0:
        raise ValueError("invalid size")
    return [min(budget,length-start) for start in range(0,length,budget)]

for mtu in [1500,1400]:
    pieces = split_stream(3000,mtu)
    print(mtu,pieces,sum(pieces)+40*len(pieces))
    assert sum(pieces)==3000
assert split_stream(0,1500)==[]
```

```text
1500 [1460, 1460, 80] 3120
1400 [1360, 1360, 280] 3120
```

## Reading the result

The printed total includes the simplified IP and TCP headers for data packets only. It omits acknowledgements, retransmissions and framing. The routine uses O(segments) time and storage. Real senders can use smaller segments and offload segmentation to the interface. TCP does not promise that a receiver's read calls reproduce these boundaries.

## Interview questions

### What part lets networks use different physical technologies?

The IP packet can be encapsulated in a different local frame for each hop. Forwarders need an appropriate interface for each outgoing link.

### Why isn't the transport header part of the application payload?

The receiving transport interprets sequence and port information before exposing the data to the application. Payload is relative to the layer under discussion.

### Can transport reliability prove that a request committed?

A transport acknowledgement establishes receipt of bytes at the transport endpoint. Application success needs its own response or durable receipt.

## Revision

Trace application data into a transport unit, an IP packet and a local frame. State whether a size includes headers at each boundary.
