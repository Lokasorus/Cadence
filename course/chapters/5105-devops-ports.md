{"id": "devops-ports", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Ports DNS and service discovery", "level": "Beginner", "tags": ["Find the address a client actually reaches", "Systems for developers"], "prerequisites": "Client and server basics", "related": ["mern-http-server", "devops-environment"], "sources": {"socket — Low-level networking interface — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/socket.html", "http.server — HTTP servers — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/http.server.html", "Networking overview | Docker Docs": "https://docs.docker.com/engine/network/"}, "date": "2027-01-01"}

## Find the address a client actually reaches

A planner API can contact its database from a developer laptop. Move the API into its own container and a connection to localhost fails. The name still resolves correctly. It points back to the calling environment's loopback device. A database running in a different network namespace now has a different address.

A listening socket accepts traffic for a transport protocol, local address and port. The port distinguishes services sharing an address. A name resolver supplies candidate addresses for a name, possibly from local host files, a cache or DNS. An application then attempts a connection to a candidate and a particular port. Only after that can it ask an application-level question such as whether the database accepts queries.

## Separate lookup from connection

Service discovery gives callers a stable way to locate changing instances. A Compose service called db on a shared network can be reached by the other service as `db:27017`. A host mapping may advertise a different port to the developer laptop. Treat those as separate routes. Pinning a container's current address would fail after replacement.

The diagram distinguishes three questions. Did the name resolve, was a connection accepted and did the peer return the expected message? The lab uses a tiny local registry to vary the selected port without editing any DNS settings.

```dot
"planner-db" -> "Registry" [label="lookup"]
"Registry" -> "localhost" [label="host and port"]
"localhost" -> "IPv4 resolver"
"IPv4 resolver" -> "TCP connect"
"TCP connect" -> "READY" [label="listening"]
"TCP connect" -> "Refused" [label="only bound"]
```

## Worked example

Reserve two OS-selected loopback ports. The first socket listens. The second stays bound without listening, a stand-in for a service that has not started. Resolve localhost for IPv4, select the first port, connect and read READY. Change only the registry entry to point at the second port. The address lookup succeeds again and the connection fails. An unknown alias stops even earlier.

Using ephemeral ports keeps the test independent of whatever is already running on your computer. The actual numbers change, so report the stage of the outcome instead of hard-coding a port.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import socket as s

host = "127.0.0.1"
def resolve(registry, key):
    name, port = registry[key]
    entries = s.getaddrinfo(name, port, s.AF_INET, s.SOCK_STREAM)
    return next(addr for *_, addr in entries if addr[0] == host)

with s.socket() as live, s.socket() as waiting:
    live.bind((host, 0))
    waiting.bind((host, 0))
    live.listen(1)
    live.settimeout(4)
    registry = {"planner-db": ("localhost", live.getsockname()[1])}
    with s.create_connection(resolve(registry, "planner-db"), 4) as c:
        peer, _ = live.accept()
        with peer:
            peer.sendall(b"READY\n")
        with c.makefile("rb") as reader:
            assert reader.readline() == b"READY\n"
            print("connected and ready")
    registry["planner-db"] = ("localhost", waiting.getsockname()[1])
    try:
        with s.create_connection(resolve(registry, "planner-db"), 4):
            raise AssertionError("unexpected listener")
    except ConnectionRefusedError:
        print("resolved but refused")
    try:
        resolve(registry, "missing")
    except KeyError:
        print("unknown alias")
```

```text
connected and ready
resolved but refused
unknown alias
```

## Reading the result

The test exercises real TCP and the system resolver with the usual localhost mapping. No external DNS server is needed. The missing alias is a registry error. On a real resolver an unknown hostname can raise `gaierror`. A timeout also differs from a refusal. A lost packet or an unreachable path may keep the caller waiting until a deadline.

Check resolution inside the calling workload, then compare the chosen address family, listener and configured port. A working IPv4 listener may still fail an IPv6-only attempt. The context managers close both endpoints and the reserved port.

## Interview questions

### Why request port zero?

The OS reserves an available port during bind. Selecting an apparently free port and binding later leaves a race. A stable public service instead needs a discoverable endpoint.

### What does a successful TCP connection prove?

Something accepted the transport connection. Validate the application protocol next. A wrong service on the same port can still accept it.

### How should a client handle a replaced instance?

Bound connection lifetimes, resolve the stable name again after failure and retry only safe operations within a deadline. A write may already have committed before a connection broke, so reconcile its operation identifier first.

## Revision

Resolve from the caller. Check the network boundary and port. Distinguish missing alias, refused socket, timeout and failed application check.
