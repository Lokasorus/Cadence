{"id": "dhcp", "p": "book", "g": "Networks", "title": "DHCP", "level": "Intermediate", "tags": ["Leasing network configuration", "Networks"], "prerequisites": "Addresses, prefixes and UDP", "related": ["ip-address", "dns"], "sources": {"IETF · RFC 2131": "https://www.rfc-editor.org/rfc/rfc2131.html", "User Datagram Protocol - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/user-datagram-protocol-udp/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Leasing network configuration

A laptop joins a classroom network without a configured IPv4 address. A DHCP server can lease an address and supply configuration such as the subnet mask, router and DNS servers. A lease reserves an address for a limited time rather than promising the same address forever.

In a common initial exchange a client sends DHCPDISCOVER, receives one or more DHCPOFFER messages, selects an offer with DHCPREQUEST and installs the configuration after DHCPACK. An offer alone is provisional. A relay can convey requests between a client subnet and a server elsewhere.

Before expiry a client normally tries to renew with the original server. If renewal fails it later tries rebinding, which allows other servers to respond. The client must stop using the lease after it expires unless it has obtained a valid replacement.

```dot
"Discover" -> "Offer" -> "Request" -> "Acknowledge" -> "Bound"
"Bound" -> "Renew" -> "Rebind" -> "Expired"
"Renew" -> "Bound" [label="ACK"]
```

## Worked example

Take an 80-minute lease starting at minute 10. With illustrative renewal and rebinding fractions of one half and seven eighths, T1 occurs at minute 50, T2 at minute 80 and expiry at minute 90. A successful renewal at minute 55 creates a fresh schedule. The prior expiry no longer controls that lease.

## Implementation

Save as `dhcp.py` and run `python dhcp.py` with Python 3.11 or newer.

```python
def phase(start,length,now):
    age = now-start
    if age<0 or length<=0:
        raise ValueError("invalid clock")
    if age>=length:
        return "expired"
    if age>=length*7/8:
        return "rebinding"
    if age>=length/2:
        return "renewing"
    return "bound"

for now in [49,50,80,90]:
    print(now,phase(10,80,now))
assert phase(55,80,90)=="bound"
assert phase(10,80,90)=="expired"
```

```text
49 bound
50 renewing
80 rebinding
90 expired
```

## Reading the result

The tests check the later boundaries first so an expired lease cannot be mislabeled as renewing. The time calculation is constant work. Actual servers can supply explicit timers and clients must handle retransmission, negative acknowledgements and changed networks. This is a local lease-clock model, independent of any real network.

## Interview questions

### Why use broadcast at startup?

The client may lack both an assigned address and knowledge of a suitable server. Local broadcast can reach a server or relay on the link.

### What happens if the server is briefly unavailable?

A valid lease can remain usable while renewal attempts continue. A failure at T1 is different from reaching expiry.

### Can a host have an address and still fail to load names?

Yes. Address assignment, routing and name resolution have separate configuration. A missing resolver can break names while direct IP communication works.

## Revision

Separate provisional offers from acknowledged configuration. Compute T1, T2 and expiry relative to the latest valid lease.
