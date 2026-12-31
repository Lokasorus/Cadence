{"id": "lan-switching", "p": "book", "g": "Networks", "title": "Switching", "level": "Intermediate", "tags": ["Learning locations from the source", "Networks"], "prerequisites": "Ethernet addressing and local frames", "related": ["ethernet", "arp"], "sources": {"Virtual LAN (VLAN) - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/virtual-lan-vlan/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Learning locations from the source

A switch receives a frame on a port. It can infer where to send future traffic for the source MAC because the frame arrived from that direction. It learns the source location, then looks up the destination. These are different addresses with different roles.

For a known unicast destination on another port, forward only there. If the destination is reachable through the incoming port, filter the frame. If the location is unknown, flood to eligible forwarding ports in the same VLAN except the ingress port. A reply can teach the missing reverse location. Aging removes stale entries as devices move.

A physical loop creates a hazard for flooded traffic. Ethernet frames have no IP-style hop limit. Bridging protocols can maintain a loop-free active topology while retaining redundant physical links.

```dot
"Frame arrives" -> "Learn source and VLAN" -> "Look up destination"
"Look up destination" -> {"Known · forward" "Same port · filter" "Unknown · flood locally"}
```

## Worked example

A, B and C attach to ports 1, 2 and 3. A first sends to B. The switch learns A on 1 but does not yet know B, so it emits on 2 and 3. B replies on 2 and the known A receives a single copy. A's next message to B now uses only port 2.

## Implementation

Save as `switching.py` and run `python switching.py` with Python 3.11 or newer.

```python
ports = {10:{1,2,3},20:{4,5}}
table = {}
def forward(vlan,ingress,src,dst):
    assert ingress in ports[vlan]
    table[vlan,src] = ingress
    out = table.get((vlan,dst))
    if out is None:
        return sorted(ports[vlan]-{ingress})
    return [] if out==ingress else [out]

print(forward(10,1,"A","B"))
print(forward(10,2,"B","A"))
print(forward(10,1,"A","B"))
assert forward(20,4,"C","A")==[5]
assert (20,"A") not in table
```

```text
[2, 3]
[1]
[2]
```

## Reading the result

The key combines VLAN and MAC. The final assertion confirms that an entry learned in VLAN 10 cannot suppress flooding in VLAN 20. A known unicast decision uses expected constant-time table access. Flooding involves every eligible output, and sorting in the demo makes the printed result deterministic.

## Interview questions

### Why does a silent destination remain unknown?

A learning switch normally updates from source addresses. Merely seeing traffic intended for a device does not establish which port leads to it.

### What happens when a device moves?

A frame from the same source on a new port can update the location. Until relearning or aging, an old entry may direct traffic incorrectly.

### How does a router differ here?

A router makes a network-layer destination decision and builds a new frame for the next link. Ordinary switching selects a local forwarding port within the same broadcast domain.

## Revision

Learn from the source. Forward by the destination. Scope both operations to the correct VLAN and never flood back to the ingress.
