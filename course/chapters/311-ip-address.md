{"id": "ip-address", "p": "book", "g": "Networks", "title": "IP addressing", "level": "Beginner", "tags": ["Deciding whether a destination is on-link", "Networks"], "prerequisites": "Binary and dotted-decimal notation", "related": ["subnets", "ip-versions"], "sources": {"Introduction To Subnetting - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/introduction-to-subnetting/", "ipaddress — IPv4/IPv6 manipulation library — Python 3.15.3 documentation": "https://docs.python.org/3/library/ipaddress.html", "IETF · RFC 1918": "https://www.rfc-editor.org/rfc/rfc1918.html"}, "date": "2026-12-31"}

## Deciding whether a destination is on-link

An IP address names a network-layer interface location within an addressing context. A configured prefix tells the host which nearby addresses it may reach directly in the simple connected-route case. More specific configured routes can override that assumption. A real host uses its routing table for the final decision.

For a directly connected IPv4 destination the sender resolves that destination's local address. For a remote destination it resolves the gateway's local address instead. It does not need the MAC address of a machine across the Internet. The IP packet carries the ultimate destination throughout ordinary routing.

An address can be globally unique, private or special-purpose. RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 for private use. Separate networks can reuse those ranges, which matters when connecting previously independent sites.

```dot
"Destination IP" -> "Check connected prefix"
"Check connected prefix" -> {"Local · resolve destination" "Remote · resolve gateway"}
{"Local · resolve destination" "Remote · resolve gateway"} -> "Build local frame"
```

## Worked example

A host is 192.168.4.70/26. Its connected block covers .64 through .127. The gateway is .65. A packet to .100 uses the destination as its next hop. A packet to .130 uses .65 even though the first three bytes of the two addresses look identical.

## Implementation

Save as `ip-address.py` and run `python ip-address.py` with Python 3.11 or newer.

```python
from ipaddress import ip_interface,ip_address

host = ip_interface("192.168.4.70/26")
gateway = ip_address("192.168.4.65")
assert gateway in host.network
def next_hop(target):
    dest = ip_address(target)
    return dest if dest in host.network else gateway

print(host.network)
for target in ["192.168.4.100","192.168.4.130"]:
    print(target,next_hop(target))
assert next_hop("192.168.4.130")==gateway
```

```text
192.168.4.64/26
192.168.4.100 192.168.4.100
192.168.4.130 192.168.4.65
```

## Reading the result

Membership compares a fixed-width prefix, taking constant work here. The example assumes ordinary unicast destinations, one connected route and a valid default gateway. A VPN, a host-specific route or several interfaces require a real longest-prefix selection. Reserved network and broadcast addresses need separate handling.

## Interview questions

### Does sharing the first three octets imply adjacency?

Only under the appropriate prefix and routing configuration. A /26 divides the same last-byte range into four connected blocks.

### Does a private address identify a unique laptop worldwide?

No. Many independent networks can use that address. Interpret it together with the relevant site or routing domain.

### Why can overlapping private networks cause problems?

A destination can look local even when the intended peer lives at a remote site with the same prefix. Resolve overlapping address plans or provide separate routing contexts.

## Revision

Compute prefix membership before deciding which neighbor to resolve. Distinguish endpoint IP, next-hop IP and next-hop link address.
