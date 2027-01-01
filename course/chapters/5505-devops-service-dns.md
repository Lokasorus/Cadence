{"id": "devops-service-dns", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Services and cluster DNS", "level": "Intermediate", "tags": ["Trace a request from a stable name to a changing Pod", "Kubernetes essentials"], "prerequisites": "TCP, namespaces and selector matching", "related": ["devops-selectors", "devops-networks"], "sources": {"Service | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/service/", "DNS for Services and Pods | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/", "Use Port Forwarding to Access Applications in a Cluster | Kubernetes": "https://kubernetes.io/docs/tasks/access-application-cluster/port-forward-access-application-cluster/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Trace a request from a stable name to a changing Pod

A planner background worker has saved yesterday's API address. After a rollout the process at that address has disappeared. The replacement is healthy but the worker still sends requests to the old IP. Give clients a stable service identity and let the platform update the list of eligible backends.

A normal ClusterIP Service exposes a virtual IP inside the cluster. DNS for the Service typically resolves to that virtual IP. EndpointSlices track matching backend addresses and readiness conditions separately. The cluster's networking implementation handles delivery to an eligible endpoint. DNS is only one step in this path. A correct name can resolve while no endpoint is ready.

## Translate the port once

A Service port is the number callers use. The targetPort refers to the destination port on a selected Pod and can be a name. The name web in this example resolves to 8080. The process must actually listen there. A containerPort declaration documents that mapping but cannot open a socket. The planner responder binds its Node HTTP server to 8080 explicitly.

The arrows show a lookup in the same namespace. From another namespace qualify the service with its namespace, such as planner.default when the Service is in default. The full name also includes svc and the configured cluster domain. A headless service can return endpoint addresses directly and has a different discovery contract.

```dot
"Worker" -> "DNS lookup" [label="planner"]
"DNS lookup" -> "Service IP" [label="answer"]
"Worker" -> "Service IP" [label="port 80"]
"Service IP" -> "Ready endpoint" [label="web maps to 8080"]
"Ready endpoint" -> "Planner reply"
```

## Worked example

The Deployment asks for two replicas. Each Pod offers a named port web at 8080. The Service selects the planner label and accepts port 80. An in-cluster client uses `http://planner/ready`. After rollout, the endpoint IPs can change while the Service name remains. A persistent connection may keep using its original backend until it closes.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Wait for `kubectl rollout status deployment/planner`. Run `kubectl exec deployment/planner -- node -e "fetch('http://planner/ready').then(r=>r.text()).then(console.log)"`. Inspect `kubectl get endpointslices -l kubernetes.io/service-name=planner -o wide`. Expect a planner response with a Pod hostname. A host browser using that short name does not share cluster DNS.

## Implementation

Use a fresh copy of `course/examples/devops-service-dns` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
planner [('a', 8080), ('b', 8080)] [('b', 8080), ('c', 8080)]
missing named port
```

## Reading the result

The fixture receives a synthetic list of ready identities. The local model checks membership and port matching, leaving packet routing and live DNS to the cluster run. Replacing a with c leaves the configured name unchanged. Changing targetPort to http breaks the mapping because http names the Service's own port and the container defines web.

When a user reports a timeout, confirm resolution from the caller, then check endpoint membership and readiness, then the socket and network policies. A successful port-forward may bypass normal Service routing. Use it to isolate a component and follow with a real in-cluster request.

## Interview questions

### Does a DNS response prove availability?

It proves the resolver returned a record. Check ready endpoints and an application-level request before reporting success.

### Why use named targets?

They separate the stable service interface from a container's chosen number. During migration each Pod must still declare the expected name and listen on its own port.

### Will ten requests distribute evenly across two Pods?

Routing can operate per connection. Keep-alive, client pooling and affinity affect distribution. Measure backend identities across independent connections before diagnosing an imbalance.

## Revision

Separate DNS, Service identity, endpoint membership and sockets. Translate the client port to the Pod target. Probe from the real caller.
