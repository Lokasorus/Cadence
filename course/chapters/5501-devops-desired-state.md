{"id": "devops-desired-state", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Cluster architecture and desired state", "level": "Beginner", "tags": ["Who replaces a planner process when a machine disappears?", "Kubernetes essentials"], "prerequisites": "Containers and HTTP services", "related": ["devops-networks", "devops-health"], "sources": {"Cluster Architecture | Kubernetes": "https://kubernetes.io/docs/concepts/architecture/", "Controllers | Kubernetes": "https://kubernetes.io/docs/concepts/architecture/controller/", "Objects In Kubernetes | Kubernetes": "https://kubernetes.io/docs/concepts/overview/working-with-objects/kubernetes-objects/", "Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Who replaces a planner process when a machine disappears?

Two planner instances answer requests. One instance disappears during maintenance. An operator starts another by hand, just as a colleague does the same thing. Now three instances serve traffic. The team needs a durable answer to how many should exist and a mechanism that repeatedly compares reality with that answer.

A Kubernetes cluster consists of a control plane and worker nodes. Submit a resource description through the API server. The control plane persists cluster state in etcd. A resource's spec expresses intent. Its status records observations that can lag while processes start, checks run or a node becomes unreachable. The API accepting a manifest proves very little about whether users can reach the application.

## Trace responsibility

A Deployment describes the desired rollout of a Pod template. A Pod is the scheduling unit containing the application containers. The Deployment controller manages ReplicaSets. A ReplicaSet controller maintains the number of matching Pods. The scheduler chooses a suitable node for a Pod without an assignment. The kubelet on that node works with a container runtime to run the specified containers and report their state.

Read the diagram as cooperating loops that exchange information through the API. The scheduler does not launch application processes itself. A controller can ask for another Pod, yet that request can remain pending if no eligible machine has capacity.

```dot
"Desired replicas 2" -> "API server"
"API server" -> "Controllers" [label="watch"]
"Controllers" -> "New Pod" [label="record intent"]
"New Pod" -> "Scheduler" [label="unassigned"]
"Scheduler" -> "Node kubelet" [label="binding via API"]
"Node kubelet" -> "API server" [label="observed status"]
```

## Worked example

Assume one settled ReplicaSet with two desired replicas and no rollout or terminating Pods. The first observation has one active, ready Pod. The controller needs one more. When the second Pod exists but is pending, there are two active Pods and only one ready. Creating a third merely because readiness lags would violate the simplified count rule. When the second Pod passes its probe, two can serve.

The manifest runs a stateless identity endpoint using the planner's Node base image. This small fixture separates platform behavior from database concerns. Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Observe `kubectl get deployment,rs,pods -l app=planner` and `kubectl get deployment planner` before cleanup. The selector applies only to objects carrying that label.

## Implementation

Use a fresh copy of `course/examples/devops-desired-state` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
1 1 change and ready gap (1, 1)
2 1 change and ready gap (0, 1)
2 2 change and ready gap (0, 0)
3 3 change and ready gap (-1, 0)
invalid replica type rejected
```

## Reading the result

A positive change denotes creation and a negative one excess active replicas in this single-set model. The ready gap is separate. A real rollout can have multiple sets and deliberately permit additional Pods. Control loops must handle delayed observations, failed scheduling and gradual termination. This local calculation explains a distinction. It does not run a controller.

If two Pods exist but one stays pending, inspect `kubectl describe pods -l app=planner` for scheduling events. If a container runs but readiness fails, inspect the application and probe. The action appropriate for a missing object differs from the one appropriate for a bad response.

## Interview questions

### Why persist intent after the initial launch?

Future failures require reconciliation even when the original client is gone. A one-shot script would need a separate watcher to restore the target.

### Does two replicas mean two machines?

Both Pods can land on one node when placement allows it. Add topology requirements if failure separation matters and verify that enough nodes qualify.

### How can the API look healthy while users see an outage?

The control plane can store objects while workloads fail scheduling, startup or traffic routing. Check desired count, ready instances, selected endpoints and an actual request in order.

## Revision

Follow intent through controllers, scheduler and kubelet. Separate active count from readiness. Inspect the first stage where observation differs from expectation.
