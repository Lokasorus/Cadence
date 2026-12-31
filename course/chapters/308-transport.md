{"id": "transport", "p": "book", "g": "Networks", "title": "Transport layer", "level": "Beginner", "tags": ["From a host to the right conversation", "Networks"], "prerequisites": "Network-layer delivery", "related": ["tcp", "udp"], "sources": {"IETF · RFC 1122": "https://www.rfc-editor.org/rfc/rfc1122.html", "IETF · RFC 9293": "https://www.rfc-editor.org/rfc/rfc9293.html", "IETF · RFC 768": "https://www.rfc-editor.org/rfc/rfc768.html", "socket — Low-level networking interface — Python 3.15.3 documentation": "https://docs.python.org/3/library/socket.html"}, "date": "2026-12-31"}

## From a host to the right conversation

IP delivers a packet to a host. The host may have many applications and many concurrent exchanges with the same service. The transport layer uses protocol state and ports to deliver incoming data to the appropriate socket. A port is meaningful within a transport protocol. TCP and UDP can use the same number independently.

For an established TCP connection the local address and port plus the remote address and port identify the connection in a given networking context. A listening socket accepts new connections. Established sockets can share its local service port because the peer endpoints differ.

A TCP application receives ordered bytes and must define its own message boundaries. UDP preserves datagram boundaries but leaves recovery, ordering and duplicate handling to the application where needed.

```dot
"IP delivery" -> {"TCP" "UDP"}
"TCP" -> "Local port 443" -> {"Peer A" "Peer B"}
"UDP" -> "Separate datagram socket"
```

## Worked example

Two clients both choose local port 51000 and connect to the same server on port 443. Their IP addresses differ. On the server, both connections share the local pair and differ in the remote address. A table keyed by only the server port would overwrite one entry with the other.

## Implementation

Save as `transport.py` and run `python transport.py` with Python 3.11 or newer.

```python
server = ("192.0.2.10",443)
peers = [("198.51.100.7",51000),("198.51.100.8",51000)]
connections = {}
for name,peer in zip(["Ada","Bo"],peers):
    connections[("TCP",server,peer)] = name

for peer in reversed(peers):
    print(peer[0],connections[("TCP",server,peer)])
assert len(connections)==2
assert ("UDP",server,peers[0]) not in connections
```

```text
198.51.100.8 Bo
198.51.100.7 Ada
```

## Reading the result

The dictionary represents established conversations, with the protocol included to make the namespace clear. Lookup is expected O(1) and storage grows with active connections. This illustration omits listening sockets, wildcard bindings and operating-system-specific reuse rules. It makes no network requests.

## Interview questions

### Does one port imply one user?

A service can multiplex many clients on a listening port. One connection can also carry many application requests or streams.

### Can two writes become one TCP read?

Yes. TCP preserves stream order. Receivers should parse a length, delimiter or other agreed framing convention.

### Why might a protocol layer above UDP maintain its own connection ID?

A transport such as QUIC can use an application-visible connection identity across some changes of network path and endpoint addresses.

## Revision

Distinguish an IP host, a local service port and one established peer conversation. State the delivery and framing contract separately.
