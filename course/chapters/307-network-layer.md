{"id": "network-layer", "p": "book", "g": "Networks", "title": "Network layer", "level": "Intermediate", "tags": ["How a packet advances one hop", "Networks"], "prerequisites": "IP addresses and local links", "related": ["routing", "subnets"], "sources": {"IETF · RFC 1812": "https://www.rfc-editor.org/rfc/rfc1812.html", "Longest Prefix Matching in Routers - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/longest-prefix-matching-in-routers/", "Fragmentation in Network Layer - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/fragmentation-network-layer/"}, "date": "2026-12-31"}

## How a packet advances one hop

A laptop knows a destination IP address on another network. It needs only the next hop reachable over a local interface. Each router repeats this decision independently. This division keeps hosts from having to know the entire path and lets a downstream router react to local changes.

A forwarding table associates destination prefixes with actions. An action may select an interface, specify a next-hop router or indicate a locally connected network. The longest matching prefix supplies the most specific installed action. The control plane decides which routes to install. The forwarding plane applies the resulting table to individual packets.

A hop budget limits the damage from a routing loop. A forwarding IPv4 router decrements TTL and discards a packet that would reach zero instead of circulating it forever. IPv6 calls the corresponding field Hop Limit.

```dot
"Laptop" -> "Gateway" -> "Transit router" -> "Destination network"
"Gateway" -> "TTL exhausted · discard"
```

## Worked example

A packet starts with TTL 3 and crosses two routers. It leaves the first with 2 and the second with 1, which is sufficient for local delivery at the destination. Start at 2 instead and the second router cannot forward. The distinction between forwarding routers and the receiving host matters.

## Implementation

Save as `network-layer.py` and run `python network-layer.py` with Python 3.11 or newer.

```python
def deliver(ttl,routers):
    trace = []
    for name in routers:
        if ttl <= 1:
            return trace,"expired at "+name
        ttl -= 1
        trace.append((name,ttl))
    return trace,"delivered"

path = ["gateway","transit"]
for ttl in [2,3]:
    print(deliver(ttl,path))
assert deliver(3,path)[1]=="delivered"
assert deliver(2,path)[1]=="expired at transit"
```

```text
([('gateway', 1)], 'expired at transit')
([('gateway', 2), ('transit', 1)], 'delivered')
```

## Reading the result

The trace has O(hops) entries. A router needs only the current packet and local forwarding state. The example assumes a fixed valid route and no queue drops or filtering. A hop limit cannot guarantee delivery. An egress link with a smaller MTU may still require the sender to reduce packet size.

## A second case · MTU and fragmentation

An interface’s maximum transmission unit limits the IP packet it can carry. TCP chooses a payload size after allowing space for headers. A tunnel wraps the inner packet in additional headers, reducing the budget. Path MTU discovery helps endpoints adjust to the tightest link along the route.

A 1500-byte path allows 1460 bytes of TCP data with basic IPv4 and TCP headers. Add 80 bytes of tunnel overhead and only 1380 remain. Sending 14000 bytes takes eleven segments because ten carry 13800, leaving 200.

A small ping can work while larger transfers stall. Filtering packet-too-large feedback can prevent a sender from learning the usable size.

## Interview questions

### What is the difference between routing and forwarding?

Routing learns or configures reachability and selects paths. Forwarding uses those decisions for one packet at a time.

### Why does the frame address change at a router?

Each broadcast domain has its own link-layer addresses. A router receives one frame and constructs the next around the forwarded packet.

### What does the default route mean?

Its prefix length is zero, so it covers every address of the appropriate family. It is selected only when no more specific eligible entry matches.

## Revision

Determine the destination prefix, outgoing action, hop budget and link constraints. The next hop and ultimate destination can be different machines.
