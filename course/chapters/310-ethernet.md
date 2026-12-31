{"id": "ethernet", "p": "book", "g": "Networks", "title": "Ethernet and MAC", "level": "Beginner", "tags": ["What an Ethernet address identifies", "Networks"], "prerequisites": "Data-link frames and addressing", "related": ["lan-switching", "arp"], "sources": {"Virtual LAN (VLAN) - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/virtual-lan-vlan/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/", "IETF · RFC 826": "https://www.rfc-editor.org/rfc/rfc826.html"}, "date": "2026-12-31"}

## What an Ethernet address identifies

An Ethernet frame contains a destination and source link-layer address. Ordinary Ethernet MAC addresses occupy six bytes each. They are commonly written as six hexadecimal pairs. A switch uses these addresses within the relevant link domain. They are not global routes to a remote host.

The low bit of the first octet distinguishes an individual address from a group address. The all-ones destination represents broadcast. Another bit identifies local administration. A locally assigned address can change when a virtual interface is recreated or a device uses privacy features. A MAC address alone is a poor permanent account identifier.

An untagged Ethernet II frame includes 14 bytes before the payload and a four-byte frame check sequence at the end. A short payload needs padding to reach the minimum frame size. Wire timing also includes a preamble and interframe spacing.

```dot
"Destination · 6" -> "Source · 6" -> "Type · 2" -> "Payload and padding" -> "FCS · 4"
```

## Worked example

For an untagged frame carrying 28 bytes of data, the payload area needs 18 padding bytes to reach 46. Add 14 bytes of header and four bytes of trailer to reach 64. A 1,500-byte payload already exceeds the minimum and results in 1,518 bytes excluding preamble and gap.

## Implementation

Save as `ethernet.py` and run `python ethernet.py` with Python 3.11 or newer.

```python
def classify(text):
    raw = bytes.fromhex(text.replace(":",""))
    if len(raw)!=6:
        raise ValueError("six bytes required")
    if raw == b"\xff"*6:
        return "broadcast"
    return "group" if raw[0]&1 else "individual"

def frame_bytes(payload):
    if not 0 <= payload <= 1500:
        raise ValueError("ordinary payload range")
    return 18+max(46,payload)

for mac in ["02:00:00:00:00:01","01:00:5e:00:00:01","ff:ff:ff:ff:ff:ff"]:
    print(classify(mac))
print(frame_bytes(28),frame_bytes(1500))
assert frame_bytes(46)==64
```

```text
individual
group
broadcast
64 1518
```

## Reading the result

Broadcast must be checked before the group bit because it also has that bit set. Address classification and frame arithmetic are constant work for fixed-size addresses. The sizing formula excludes tags and special formats. A capture may omit the FCS because an interface verifies and removes it before handing the frame to software.

## A second case · Ethernet switches, ARP and VLANs

The sender consults its routing table to choose the next IP hop. Within an Ethernet network, ARP maps that IPv4 address to a hardware address. A switch records where it sees source addresses and looks up the destination within the same VLAN to choose outgoing ports.

A switch receives a frame on one of nine eligible ports. If the destination is unknown it can send eight copies. Once a reply reveals the destination’s port, the next unicast needs one copy. Other VLANs never join that flood.

For a remote server the local Ethernet destination is usually the gateway. Using the server’s remote MAC address would not reach that gateway.

## Interview questions

### Which destination MAC is used for a remote network?

Normally the local next-hop router's address. The destination IP still identifies the remote endpoint.

### Why can the same device have several MAC addresses?

Addressing belongs to interfaces and logical link endpoints. A laptop can have distinct wired, wireless and virtual interfaces.

### How does a VLAN affect forwarding?

A switch maintains a logical broadcast domain per VLAN. Learning an address in one VLAN should not make it a valid destination location in another.

## Revision

Read addresses in their local domain. State which headers, padding and wire overhead are included when comparing frame sizes.
