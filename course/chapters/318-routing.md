{"id": "routing", "p": "book", "g": "Networks", "title": "Routing", "level": "Intermediate", "tags": ["Selecting a route in two stages", "Networks"], "prerequisites": "CIDR and binary prefixes", "related": ["subnets", "network-layer"], "sources": {"Longest Prefix Matching in Routers - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/longest-prefix-matching-in-routers/", "Open Shortest Path First (OSPF) Protocol States - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/open-shortest-path-first-ospf-protocol-states/", "IETF · RFC 1812": "https://www.rfc-editor.org/rfc/rfc1812.html", "ipaddress — IPv4/IPv6 manipulation library — Python 3.15.3 documentation": "https://docs.python.org/3/library/ipaddress.html"}, "date": "2026-12-31"}

## Selecting a route in two stages

A router may learn several ways to reach the same prefix. A routing protocol and local policy choose which candidates become active. A packet then needs a fast lookup among the installed prefixes. These are distinct decisions. A low metric on a broad aggregate does not normally outrank a more specific installed destination prefix during forwarding.

Inside an administrative domain, link-state protocols such as OSPF distribute topology information and calculate paths using link costs. Between domains, BGP uses policy and path attributes to exchange reachability. Fewest physical hops is not a universal routing objective.

A forwarding table can contain a default route, an aggregate and an exception. Matching the most prefix bits lets administrators summarize the common path while retaining specific exceptions.

```dot
"Destination" -> "Matching installed prefixes"
"Matching installed prefixes" -> {"Default /0" "Site /16" "Specific /24"}
{"Default /0" "Site /16" "Specific /24"} -> "Longest match wins"
```

## Worked example

Install a default via uplink, 10.4.0.0/16 via campus and 10.4.8.0/24 via lab. A destination of 10.4.8.9 matches all three. The lab entry wins. Remove the lab entry and the same destination falls back to campus without changing the packet's destination.

## Implementation

Save as `routing.py` and run `python routing.py` with Python 3.11 or newer.

```python
from ipaddress import ip_address,ip_network

routes = [(ip_network(prefix),name) for prefix,name in [
    ("0.0.0.0/0","uplink"),("10.4.0.0/16","campus"),("10.4.8.0/24","lab")]]
def choose(target,table):
    addr = ip_address(target)
    matches = [(net.prefixlen,name) for net,name in table if addr in net]
    return max(matches,default=(-1,None))[1]

for address in ["10.4.8.9","10.4.20.8","192.0.2.10"]:
    print(address,choose(address,routes))
assert choose("10.4.8.9",routes[:-1])=="campus"
assert choose("10.4.8.9",[]) is None
```

```text
10.4.8.9 lab
10.4.20.8 campus
192.0.2.10 uplink
```

## Reading the result

The fixture assumes one selected action per prefix. A linear scan tests every route and stores matches. A prefix trie follows address bits while remembering the deepest matching entry, avoiding a full scan. With equal-cost paths a router can distribute flows across a selected set instead of using an arbitrary name tie-breaker.

## A second case · Static routes, OSPF and BGP

Static routes encode an administrator’s choice. OSPF distributes link descriptions within a routing domain so routers can calculate least-cost paths. BGP exchanges reachable prefixes between autonomous systems, considering policy and path attributes. The route a network prefers can therefore differ from the route with the smallest measured delay.

The two-hop internal route costs 4 + 6 = 10. With direct cost 13, the detour wins by three. At 10 both paths tie and an implementation may distribute traffic across equal-cost paths.

After a failure, routers can briefly disagree while updates propagate. A shortest-path calculation assumes a particular view of the topology.

## Interview questions

### What is route aggregation buying?

A common prefix represents many destinations with a single entry. Incorrect aggregation can advertise reachability for destinations the router cannot deliver.

### How can a loop occur after a failure?

Neighbors can temporarily install different views of the topology. A hop budget bounds packet lifetime while the control plane converges.

### Does a return packet follow the reverse path?

Forwarding decisions depend on the return destination, policies and current topology. Asymmetric routes are possible and matter for stateful middleboxes.

## Revision

Choose eligible routes per prefix first. Forward by longest matching installed prefix and define a no-route outcome.
