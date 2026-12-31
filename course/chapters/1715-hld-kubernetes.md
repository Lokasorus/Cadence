{"id": "hld-kubernetes", "p": "system", "g": "Production", "title": "Kubernetes", "level": "Intermediate", "tags": ["Keep enough ready capacity during a rollout", "Production"], "prerequisites": "Container startup, networking and readiness", "related": ["hld-docker", "hld-discovery", "hld-heartbeats"], "sources": {"Kubernetes · Deployments": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "Kubernetes · Liveness, readiness and startup probes": "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/", "Kubernetes · Services": "https://kubernetes.io/docs/concepts/services-networking/service/"}, "date": "2027-01-01"}

## Keep enough ready capacity during a rollout

A catalog has four running containers. Updating all four at once creates a period with no ready server. Starting four extra copies first avoids that gap only when the cluster has enough spare CPU, memory and connection capacity. Kubernetes lets the operator describe a desired state while controllers reconcile the actual workload toward it.

A Pod is the scheduling unit and can hold cooperating containers. A Deployment manages ReplicaSets that track desired Pod replicas across revisions. A Service selects endpoints by labels and provides a stable address. The scheduler places Pods on eligible nodes according to resource requests and constraints. A running container can remain unready during startup, so counting processes alone overstates usable capacity.

```dot
"Four old Pods" -> "Stop all"
"Stop all" -> "Zero endpoints"
"Zero endpoints" -> "Four new Pods warming"
```

## Connect rollout policy to the traffic path

A deployment update changes the Pod template, for example its image. A rolling policy specifies maxSurge, the temporary increase allowed above desired replicas, and maxUnavailable, the availability reduction allowed during rollout. Readiness gates ordinary Service traffic. Startup probes give slow initialization a separate budget. Liveness checks should identify states a restart can correct. Tying liveness to a shared database outage risks restarting every healthy application process simultaneously.

The catalog answers `GET /ready` after required data is usable. `GET /catalog` returns a versioned response. The Service resolves ready endpoints selected by `app=catalog`. During termination stop taking work and allow active requests to drain. Use a separate workload identity with minimal permissions and keep credentials out of manifest examples.

```dot
"Deployment" -> "Old ReplicaSet"
"Deployment" -> "New ReplicaSet"
"Old ReplicaSet" -> "Ready old Pods"
"New ReplicaSet" -> "Warming Pod"
"Warming Pod" -> "Ready new Pod"
"Service" -> "Ready old Pods"
"Service" -> "Ready new Pod"
```

## Worked example

At 600 requests/s peak with 2 KB replies, clients receive 1.2 MB/s. If a Pod sustains 180/s within the latency objective, four healthy replicas support 720/s while three support only 540/s. Choose zero unavailable and one surge. At 256 MiB requested memory per Pod the ideal active peak is 1,280 MiB. Terminating Pods can still consume resources, so leave additional headroom.

The program parses a complete Deployment and Service using PyYAML and checks a simplified sequence of healthy replacements. It assumes each new Pod becomes ready before an old one is removed. The embedded manifest uses the local catalog image from the Docker chapter. To inspect it, save the string content as `catalog.yaml`. For a disposable cluster with that image already loaded on each eligible node, `kubectl apply --dry-run=server -f catalog.yaml` asks the API server to validate without storing the objects. The automated test does not contact a cluster.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install PyYAML==6.0.5`.

Save as `hld-kubernetes.py` and run `python hld-kubernetes.py` with Python 3.11 or newer.

```python
# dependency PyYAML==6.0.5
import yaml

manifest = """
apiVersion: apps/v1
kind: Deployment
metadata: {name: catalog}
spec:
  replicas: 4
  selector:
    matchLabels: {app: catalog}
  strategy:
    type: RollingUpdate
    rollingUpdate: {maxSurge: 1, maxUnavailable: 0}
  template:
    metadata:
      labels: {app: catalog}
    spec:
      automountServiceAccountToken: false
      containers:
        - name: catalog
          image: catalog-demo:1
          imagePullPolicy: IfNotPresent
          ports: [{containerPort: 8080}]
          resources:
            requests: {cpu: 100m, memory: 256Mi}
          readinessProbe:
            httpGet: {path: /ready, port: 8080}
            periodSeconds: 3
---
apiVersion: v1
kind: Service
metadata: {name: catalog}
spec:
  selector: {app: catalog}
  ports: [{port: 80, targetPort: 8080}]
"""
deployment, service = yaml.safe_load_all(manifest)
spec = deployment["spec"]
template = spec["template"]
assert template["metadata"]["labels"] == service["spec"]["selector"]
container = template["spec"]["containers"][0]
assert container["ports"][0]["containerPort"] == service["spec"]["ports"][0]["targetPort"]
desired = old = spec["replicas"]
new = 0
policy = spec["strategy"]["rollingUpdate"]
while old:
    assert old + new + 1 <= desired + policy["maxSurge"]
    new += 1
    old -= 1
    assert old + new >= desired - policy["maxUnavailable"]
    print("ready old/new", old, new)
```

```text
ready old/new 3 1
ready old/new 2 2
ready old/new 1 3
ready old/new 0 4
```

## Reading the result

The trace shows four sequential replacements, each temporarily needing a fifth slot. Parsing scales with manifest bytes and this schedule takes one iteration per replica. Real controllers also handle unavailable Pods, readiness delays and scheduling constraints. A stuck readiness probe can stall a zero-unavailable rollout instead of silently reducing capacity.

Watch available replicas, pending reasons, restart rate and user errors by release. Validate the manifest through the target cluster's admission policies and test rollback. A single managed container service can reduce operational complexity when the application needs little placement control.

## Interview questions

### Can zero unavailable guarantee uninterrupted service?

It constrains voluntary rollout behavior. Node failures, incorrect readiness signals and insufficient capacity can still interrupt users.

### Why does a matching container port fail to guarantee routing?

Service selectors determine which Pods qualify. The target port matters only after matching eligible endpoints.

### What if no node can fit the surge Pod?

The rollout may stop with old replicas still serving. Add capacity, adjust truthful resource requests or revise the availability budget after checking measured demand.

## Revision

Count ready endpoints and spare resources separately. Connect selectors, probes and rollout limits to the application's capacity objective.
