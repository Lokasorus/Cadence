{"id": "devops-resource-limits", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Resource requests and limits", "level": "Intermediate", "tags": ["Find the capacity that blocks a rollout", "Kubernetes essentials"], "prerequisites": "CPU, memory and Pod scheduling", "related": ["devops-resources", "devops-probes"], "sources": {"Resource Management for Pods and Containers | Kubernetes": "https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/", "Resource Quotas | Kubernetes": "https://kubernetes.io/docs/concepts/policy/resource-quotas/", "Configure Liveness, Readiness and Startup Probes | Kubernetes": "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/"}, "date": "2027-01-01", "project": true}

## Find the capacity that blocks a rollout

A planner release requests four replicas. Three run and one stays Pending. The node dashboard shows little current CPU use. A teammate proposes raising every memory limit. Start with the scheduler's accounting. A container request expresses resources Kubernetes considers when placing it. A limit constrains consumption at runtime. Raising a limit alone cannot manufacture more allocatable capacity.

CPU requests use units of a CPU core. One thousand millicores, written 1000m, equal one CPU. A request of 250m represents one quarter. Memory uses bytes. One Mi is 1,048,576 bytes. Pay attention to capitalization and the difference between binary and decimal prefixes. Compare requests in a common unit before adding them.

## Check placement and execution separately

For an ordinary single-container Pod, start with its resource requests. Compare them against the node's allocatable capacity after other requests. Both CPU and memory must fit on the same node. Init containers, sidecars, Pod overhead, scheduling constraints and quotas can add further restrictions. The small model intentionally excludes them.

Follow the two resource paths below. The smaller integer quotient determines how many complete Pods fit. CPU above a configured limit can be throttled. Excessive memory consumption can lead to an out-of-memory kill. Those runtime symptoms differ from a scheduler refusing placement.

```dot
"Free request budget" -> "900m CPU"
"Free request budget" -> "700 Mi memory"
"900m CPU" -> "Three by CPU" [label="250m each"]
"700 Mi memory" -> "Two by memory" [label="256 Mi each"]
"Three by CPU" -> "Two fit"
"Two by memory" -> "Two fit"
```

## Worked example

Use a synthetic node with 1500m and 1024 Mi allocatable. Existing requests consume 600m and 324 Mi. Subtracting leaves 900m and 700 Mi. Each new Pod asks for 250m and 256 Mi. Three would consume 750m and 768 Mi. CPU fits, while memory exceeds the remaining capacity by 68 Mi. Two fit and leave 400m and 188 Mi. To place four requested replicas here, two still need capacity.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Inspect `kubectl describe deployment planner`, `kubectl get pods -l app=planner` and scheduler events via `kubectl describe pods -l app=planner`. A real local node will have its own resource budget. The numerical exercise deliberately supplies a smaller independent fixture.

## Implementation

Use a fresh copy of `course/examples/devops-resource-limits` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
placed 2 waiting 2
remaining 400 m 188 Mi
incorrect memory unit for this policy
```

## Reading the result

The parser deliberately accepts only the units this team chose. Kubernetes quantity syntax is broader. A small m on a memory quantity means a thousandth of a byte per unit, a potentially damaging typo when Mi was intended. A policy check can reject values that are legal but unreasonable.

For running Pods inspect memory peaks, termination reasons, CPU throttling and request latency. Set requests from measured sustained needs with explicit headroom. A rollout may temporarily ask for additional Pods. Verify capacity during replacement as well as at steady state. Summing free memory across several nodes can hide fragmentation when no individual node can hold a Pod.

## Interview questions

### Does a 250m request cap CPU usage?

It affects placement and relative CPU allocation. The separate limit here is 500m. Actual usage depends on available CPU and demand.

### Why can a Pod be Pending on an idle cluster?

Existing reservations or other scheduling rules can block placement. Inspect events and per-node requests. A low utilization graph alone cannot establish schedulability.

### Should a team lower requests to speed a rollout?

Only after checking observed workloads and contention risk. If requests are justified, increase compatible capacity or adjust surge while preserving the minimum serving population.

## Revision

Convert units explicitly. Check each node and resource independently. Separate scheduling from throttling and memory termination. Plan for rollout headroom.
