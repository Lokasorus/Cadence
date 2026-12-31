{"id": "link-layer", "p": "book", "g": "Networks", "title": "Data link layer", "level": "Beginner", "tags": ["Recognizing the boundary of a local frame", "Networks"], "prerequisites": "Bits and local frames", "related": ["ethernet", "lan-switching"], "sources": {"Layers of OSI Model - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/open-systems-interconnection-model-osi/", "Virtual LAN (VLAN) - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/virtual-lan-vlan/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Recognizing the boundary of a local frame

A stream of electrical or optical signals must be grouped into meaningful units. A data-link protocol defines how to find a frame, who should receive it and how to detect certain transmission errors. An Ethernet frame has local addresses and a type or length field, payload and a frame check sequence. Other link protocols use different delimiters and addressing.

Sharing a medium also requires access rules. Switched full-duplex Ethernet usually gives each endpoint its own bidirectional link. Wi-Fi devices contend for airtime. Some links retry failed deliveries locally. Transport protocols still need their own end-to-end semantics because success on one hop says nothing about later hops.

To see the boundary problem without hardware, design a tiny delimiter-based frame. A reserved delimiter marks the edges. If the payload contains that same byte, escape it. The escape byte itself must also be escaped.

```dot
"Payload" -> "Escape reserved bytes" -> "Add boundary flags" -> "Transfer" -> "Remove flags and escapes" -> "Payload recovered"
```

## Worked example

Take the payload A~B}C. The tilde is the frame boundary and the closing brace is the escape marker. Prefix each reserved byte with an escape. The five payload bytes become seven interior bytes and two boundary flags. The decoder consumes an escape and treats the following byte as literal.

## Implementation

Save as `link-layer.py` and run `python link-layer.py` with Python 3.11 or newer.

```python
def frame(payload):
    body = bytearray()
    for b in payload:
        if b in b"~}":
            body.append(ord("}"))
        body.append(b)
    return b"~"+body+b"~"

def unframe(packet):
    if len(packet)<2 or packet[0]!=126 or packet[-1]!=126:
        raise ValueError("missing boundary")
    result,esc = bytearray(),False
    for b in packet[1:-1]:
        if esc:
            result.append(b)
            esc = False
        elif b==125:
            esc = True
        elif b==126:
            raise ValueError("early boundary")
        else:
            result.append(b)
    if esc:
        raise ValueError("dangling escape")
    return bytes(result)

for data in [b"",b"A~B}C",b"~~"]:
    print(frame(data))
    assert unframe(frame(data))==data
```

```text
b'~~'
b'~A}~B}}C~'
b'~}~}~~'
```

## Reading the result

This custom framing scheme demonstrates byte stuffing and is distinct from Ethernet's actual framing. Encoding and decoding take O(n) time. A payload made entirely of reserved bytes doubles before flags are added. Detecting correct boundaries alone cannot detect every transmission error. A separate integrity check is needed for corrupted payloads.

## Interview questions

### Does a link-layer frame always reach the final application host?

On a routed path the first frame typically targets the local gateway. The gateway forwards the network-layer packet inside a new frame.

### Why not delimit records using only a length?

Length-based framing is valid and often efficient. A damaged length can lose synchronization, so protocols also need validation and a recovery strategy.

### What can a link-level retry trade away?

It can avoid a full end-to-end retransmission on a noisy hop but introduces variable delay. A time-sensitive application may prefer a late frame to be discarded.

## Revision

Separate framing, local delivery, medium access and corruption detection. Give reserved payload values an explicit representation.
