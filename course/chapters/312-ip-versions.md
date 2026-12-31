{"id": "ip-versions", "p": "book", "g": "Networks", "title": "IPv4 and IPv6", "level": "Intermediate", "tags": ["Comparing IPv4 and IPv6 without counting colons", "Networks"], "prerequisites": "IP prefixes and subnet boundaries", "related": ["ip-address", "routing"], "sources": {"IETF · RFC 8200": "https://www.rfc-editor.org/rfc/rfc8200.html", "ipaddress — IPv4/IPv6 manipulation library — Python 3.15.3 documentation": "https://docs.python.org/3/library/ipaddress.html", "Longest Prefix Matching in Routers - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/longest-prefix-matching-in-routers/"}, "date": "2026-12-31"}

## Comparing IPv4 and IPv6 without counting colons

IPv4 uses 32-bit addresses. IPv6 uses 128 bits, usually written as eight hexadecimal groups. Suppress leading zeroes in a group and compress one contiguous run of zero groups with a double colon. A second double colon would make the original positions ambiguous.

The address space is only one difference. The IPv6 base header occupies 40 bytes, with optional information represented using extension headers. IPv4 routers may fragment an eligible packet. IPv6 routers do not fragment forwarded packets. A sender must respond to path-size constraints. IPv6 uses multicast and Neighbor Discovery for functions that IPv4 often implements with broadcast and ARP.

|Property|IPv4|IPv6|
|---|---|---|
|Address bits|32|128|
|Base header|20 bytes without options|40 bytes|
|Hop budget|TTL|Hop Limit|
|Local resolution|ARP on Ethernet|Neighbor Discovery|

```dot
"2001:db8::/32" -> "Site prefix /48" -> {"Subnet 0 /64" "Subnet 1 /64" "Other /64 networks"}
```

## Worked example

A site receives 2001:db8:4::/48 and assigns /64 prefixes to LANs. The difference of 16 bits allows 65,536 subnet identifiers. Address 2001:db8:4:12::7 belongs to the /64 whose fourth group is hexadecimal 12. That value is decimal 18.

## Implementation

Save as `ip-versions.py` and run `python ip-versions.py` with Python 3.11 or newer.

```python
from ipaddress import ip_address,ip_network

site = ip_network("2001:db8:4::/48")
addr = ip_address("2001:db8:4:12::7")
lan = ip_network((addr,64),strict=False)
print(addr.exploded)
print(lan,1<<(64-site.prefixlen))
assert lan.subnet_of(site) and addr in lan
assert ip_address(addr.exploded)==addr
assert int(addr.exploded.split(":")[3],16)==18
```

```text
2001:0db8:0004:0012:0000:0000:0000:0007
2001:db8:4:12::/64 65536
```

## Reading the result

The expanded spelling exposes all eight groups. Constructing a network with strict=False clears the host part. Prefix arithmetic computes the number of smaller networks without enumerating them. Listing every possible host in a /64 would be impractical even though checking one address is constant work.

## A second case · IPv6 and longest-prefix match

An IPv6 route specifies a prefix and an outgoing interface or next hop. A router compares the destination’s leading bits with each eligible prefix and selects the longest match. A broad aggregate can therefore coexist with a more specific exception. Neighbor Discovery locates the next hop on the link.

A network receives a /48. Using eight additional bits creates 256 separate /56 prefixes. Each /56 can supply another 256 /64 LANs. A matching /64 route wins over its parent /56 for destinations inside that LAN.

A longer prefix describes fewer addresses. Route metrics normally compare alternatives for the same prefix after the specific destination range has been identified.

## Interview questions

### Can two different strings represent one IPv6 address?

Yes. Leading zeros and compression can differ. Parse into an address value before comparing or using it as a unique key.

### How can a client support both versions?

A dual-stack system can obtain IPv4 and IPv6 candidates and select an available path. Treat unreachable candidates and timeouts as part of connection establishment.

### Why can a link-local address need an interface identifier?

The same link-local value may occur on different attached links. A scope identifier selects the intended interface.

## Revision

Compare parsed addresses, reason in prefix bits and account for the different header, neighbor and fragmentation rules.
