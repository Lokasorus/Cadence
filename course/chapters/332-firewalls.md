{"id": "firewalls", "p": "book", "g": "Networks", "title": "Firewalls", "level": "Intermediate", "tags": ["Making a boundary policy predictable", "Networks"], "prerequisites": "Packet headers and connections", "related": ["transport", "routing"], "sources": {"What is a Firewall?": "https://www.cloudflare.com/learning/security/what-is-a-firewall/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Making a boundary policy predictable

A service may need to accept a public web request while keeping its internal data service reachable only from the application tier. A firewall enforces traffic policy at a host or network boundary. A basic packet filter compares fields such as direction, addresses, transport and destination port. Stateful filters can associate return traffic with a previously allowed flow.

Rules are evaluated according to the product's semantics. In a first-match system an earlier broad decision can conceal every later exception. A default deny rule provides an explicit outcome for traffic nobody considered. Test approved communication as well as expected denials before rolling out a change.

The network decision has limited context. Two users might send different requests over the same permitted HTTPS connection. The service remains responsible for authenticating users and checking resource permissions.

```dot
"New flow metadata" -> "Match rule in order"
"Match rule in order" -> "First decision" [label="match"]
"Match rule in order" -> "Default deny" [label="none"]
"First decision" -> {"Allow to service" "Deny"}
```

## Worked example

Assume three symbolic zones and an ordered allowlist. A visitor can reach the web tier. Only the web tier can reach the data service. Monitoring has a separate metrics path. A new zone called batch has no implied rights. Separating zones from host addresses makes policy review possible without live packets.

## Implementation

Save as `firewalls.py` and run `python firewalls.py` with Python 3.11 or newer.

```python
rules = [
    ("visitor", "web", "https", "allow"),
    ("web", "data", "query", "allow"),
    ("monitor", "web", "metrics", "allow")
]

def decide(flow):
    for i, rule in enumerate(rules, start=1):
        if flow == rule[:3]:
            return rule[3], i
    return "deny", None

cases = [
    (("visitor","web","https"), "allow"),
    (("visitor","data","query"), "deny"),
    (("web","data","query"), "allow"),
    (("batch","web","metrics"), "deny")
]
for flow, expected in cases:
    decision, rule = decide(flow)
    print(flow, decision, rule)
    assert decision == expected
```

```text
('visitor', 'web', 'https') allow 1
('visitor', 'data', 'query') deny None
('web', 'data', 'query') allow 2
('batch', 'web', 'metrics') deny None
```

## Reading the result

The function is a policy unit test over local labels. It reads no network configuration and changes no rules. Recording the matching row helps diagnose unintended decisions. A linear scan has O(rules) worst-case cost. The fixture omits session state, address translation, direction and rule compilation. Document the evaluation point when converting service requirements into real policy.

## Interview questions

### Why record the matched rule?

It explains which policy permitted the flow and whether the intended exception is ever reached.

### How does state tracking help with reply traffic?

A filter can recognize replies associated with an established allowed session without broadly allowing unrelated new inbound flows.

### What can go wrong with asymmetric routing?

A stateful device that sees only the return direction may lack the original connection record. Plan routing symmetry or supported state sharing and test failover.

## Revision

Name the boundary, allowed initiator, service, reply behavior and default outcome. Verify denied and allowed cases separately.
