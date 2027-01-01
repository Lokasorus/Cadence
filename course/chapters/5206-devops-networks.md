{"id": "devops-networks", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Ports and container networks", "level": "Intermediate", "tags": ["Choose the address from the caller's network", "Docker"], "prerequisites": "TCP ports, HTTP and DNS", "related": ["devops-ports", "devops-nonroot"], "sources": {"Networking overview | Docker Docs": "https://docs.docker.com/engine/network/", "Port publishing and mapping | Docker Docs": "https://docs.docker.com/engine/network/port-publishing/", "Bridge network driver | Docker Docs": "https://docs.docker.com/engine/network/drivers/bridge/", "Define services in Docker Compose | Docker Docs": "https://docs.docker.com/reference/compose-file/services/", "docker compose config | Docker Docs": "https://docs.docker.com/reference/cli/docker/compose/config/"}, "date": "2027-01-01", "project": true}

## Choose the address from the caller's network

The planner responds to a browser at localhost port 18080. A second container uses the same address and gets a refusal. A developer publishes another port. The client still fails because its loopback address belongs to its own network namespace. It needs the server's address inside their shared network.

A bridge network connects containers on the same Docker host. Compose creates a project network by default. Services on it can use service names. A published port creates a route from a host address and port to a container port. A peer using the service name reaches the container listener directly. It need not take the route through the host.

## Choose the two bind addresses independently

The lesson API listens on 0.0.0.0 inside its container so the container interface accepts traffic. The host mapping explicitly uses 127.0.0.1 to limit the published route to local access. These addresses apply at different boundaries. Binding only the process to its internal loopback can make a health request inside the API work while a peer fails.

The arrows converge at one listener. The client service has no published ports and needs no inbound traffic. It issues one request and exits with a status suitable for automation.

```dot
"Host browser" -> "127.0.0.1 port 18080"
"127.0.0.1 port 18080" -> "API port 8080" [label="publish"]
"Client" -> "api" [label="service DNS"]
"api" -> "API port 8080" [label="direct"]
"API port 8080" -> "ready"
```

## Worked example

Start `docker compose -p plannerports up -d --wait api` in a fresh lab. Visit `http://127.0.0.1:18080/ready` from the host, then run `docker compose -p plannerports run --rm client`. Both should return ready. The client uses api and port 8080. If port 18080 is busy, change only the published number and corresponding host URL. Repeat with the original mapping for the supplied configuration check.

Inspect `docker compose -p plannerports ps` and `docker compose -p plannerports logs api`. Remove the example using `docker compose -p plannerports down`. Use the standalone command spelling if needed.

## Implementation

Use a fresh copy of `course/examples/devops-networks` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Docker Compose 5.8.1 as `docker compose` or standalone `docker-compose`. Configuration checks work without a running engine. The integration exercise needs a local Linux container engine. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
host 18080 peer 8080
```

## Reading the result

The check parses YAML, asks the real Compose CLI to normalize it and validates the two routes against the resolved service contract. Compose can accept syntactically correct URLs pointing to a wrong peer. The negative cases catch that distinction. Only the engine exercise proves name resolution and connectivity.

If the browser works but the client fails, check the shared network and service name. If the client works but the browser fails, check the published mapping, chosen host interface and port conflict. Publishing every dependency introduces avoidable exposure.

## Interview questions

### Does EXPOSE make the host route work?

It documents an intended container port. Publish the mapping explicitly when host access is required. Internal peers can use the listening port directly.

### Can two services listen on 8080?

Separate network namespaces can have independent listeners. Two mappings to the same host address, transport and port normally conflict.

### How do you keep clients working after a replacement?

Use the stable service name and reconnect after resolving it again. Existing TCP connections may break during replacement. Bound retries and avoid blindly replaying operations that can change state.

## Revision

Locate the caller. Check its name resolution and destination port. Keep host publishing separate from the internal service contract.
