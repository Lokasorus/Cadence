{"id": "devops-network-policy", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Network policies and service boundaries", "level": "Intermediate", "tags": ["Limit the database listener to the planner API", "Kubernetes operations"], "prerequisites": "Pod labels and TCP services", "related": ["devops-selectors", "devops-service-dns", "devops-rbac"], "sources": {"Network Policies | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/network-policies/", "Labels and Selectors | Kubernetes": "https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/", "Service | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/service/"}, "date": "2027-01-01", "project": true}

## Limit the database listener to the planner API

The planner API and an unrelated reporting worker share a cluster namespace. Only the API needs to open TCP connections to the database. The database Service has no public address, yet the worker can still reach it from inside the cluster. Private service discovery alone does not express which clients should be allowed.

A NetworkPolicy selects Pods and describes allowed traffic directions. Ingress governs traffic entering selected Pods. Egress governs traffic leaving selected Pods. A Pod becomes isolated in a direction when a policy selects it for that direction. Allowed traffic is the union of applicable policies. When both ends are isolated, the source's egress rules and destination's ingress rules must permit the connection.

## Read the selectors in context

Here the outer podSelector chooses the receiving database. The inner peer podSelector restricts callers to matching Pods in the policy namespace. The destination port is TCP 27017. A policy selecting only database ingress leaves outgoing DNS requests from clients outside its scope. Adding a default egress restriction later requires planning name resolution separately.

The diagram uses a harmless TCP responder at the database port. A planner-labelled client should see a fixed response. A reports client should be blocked. The policy requires a network plugin that implements NetworkPolicy. A cluster accepting the resource without enforcement can give a false sense of isolation.

```dot
"Planner Pod" -> "Database Pod" [label="TCP 27017 permitted"]
"Reports Pod" -> "Policy boundary" [label="no matching peer"]
"Planner Pod" -> "Policy boundary" [label="wrong port"]
"Database Pod" -> "Fixture response"
```

## Worked example

Use a fresh isolated cluster with an enforcing network plugin and no other policies in the exercise namespace. Apply `kubectl apply -f lab.yaml`. Wait until the listener is ready with `kubectl wait --for=condition=Ready pod/fixture-db --timeout=120s`. After policy propagation run `kubectl exec planner-client -- node /tmp/request.cjs` and then `kubectl exec reports-client -- node /tmp/request.cjs`. Expect the first to print ready. The second should fail to connect within its deadline or receive a rejection.

Verify both callers can resolve the Service before attributing a failed connection to policy. Inspect `kubectl describe networkpolicy allow-planner`. Remove the practice resources with `kubectl delete -f lab.yaml`.

## Implementation

Use a fresh copy of `course/examples/devops-network-policy` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7 to syntax-check the two client programs. No real database is involved. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
planner allowed, other label, port and namespace excluded
```

## Reading the result

The local test evaluates the single policy's selector and port rules against fixture labels. It cannot verify packet filtering. A successful unexpected connection calls for checking the plugin, overlapping grants and labels. A failed allowed connection calls for checking readiness, DNS, source egress and destination ingress separately.

Labels describe workloads. Control who can assign trusted labels and authenticate clients at the application layer as well. Restricting the network path cannot establish which learner owns a task.

## Interview questions

### Does an internal Service deny other clients?

It provides an internal destination. Use enforced network rules and application authorization for the intended access boundary.

### Why could adding another policy broaden access?

Allowed ingress rules are additive. Inspect every policy selecting the destination before drawing conclusions from one manifest.

### How would you verify an egress restriction safely?

Map required dependencies including DNS, use disposable labelled clients and test both allowed and excluded paths. Keep an independent health signal so an unrelated outage cannot look like successful filtering.

## Revision

Identify source, destination, direction, port and namespace. Check both sides and overlapping grants. Confirm actual enforcement with control requests.
