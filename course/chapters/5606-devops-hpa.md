{"id": "devops-hpa", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Autoscaling and metrics", "level": "Intermediate", "tags": ["Translate CPU samples into a replica recommendation", "Kubernetes operations"], "prerequisites": "Resource requests and Deployments", "related": ["devops-resource-limits", "devops-replicasets"], "sources": {"Horizontal Pod Autoscaling | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/", "Resource metrics pipeline | Kubernetes": "https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/", "Resource Management for Pods and Containers | Kubernetes": "https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/"}, "date": "2027-01-01", "project": true}

## Translate CPU samples into a replica recommendation

A planner API uses 150 millicores per Pod. A colleague expects the autoscaler to add capacity because the dashboard shows 75 percent utilization. Another sees a 500 millicore limit and computes 30 percent. The choice of denominator explains the disagreement. For the resource utilization target used here the HorizontalPodAutoscaler compares observed CPU against requests.

A HorizontalPodAutoscaler, or HPA, periodically reads metrics and adjusts a target workload's scale. A resource metrics provider must supply recent measurements. The controller needs CPU requests on the relevant containers to interpret a percentage. If requests or measurements are missing, an absent value is a data problem. Treating it as zero can produce an unsafe recommendation.

## Derive the estimate

For equal requested CPU, assume every replica is ready, has a sample and handles an equal share after scaling. Estimate how many replicas would deliver the same work near the target. Multiply the current count by the ratio of observed utilization to the target, then round upward.

```math
R_{raw}=\left\lceil R_{current}\frac{U_{observed}}{U_{target}}\right\rceil
```

The diagram places minimum and maximum bounds after the estimate. Real controllers also consider tolerance, missing or unready Pods, scaling policies and stabilization history. The local arithmetic is a transparent first approximation for complete samples.

```dot
"Three CPU samples" -> "75 percent" [label="200m requests"]
"75 percent" -> "Ratio 1.5" [label="target 50"]
"Ratio 1.5" -> "Ceiling 5" [label="three replicas"]
"Ceiling 5" -> "Clamp 2 to 6"
```

## Worked example

Three Pods consume 120, 150 and 180 millicores. Total use is 450m. Total requests are 600m. Dividing gives 75 percent. The target of 50 percent means roughly 100m of work per Pod. Four Pods would average 112.5m and remain above target. Five average 90m. The calculated value of 4.5 therefore rounds to five. If all three consume 300m, nine would be suggested but the configured maximum stops the recommendation at six.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. With a metrics provider installed inspect `kubectl top pods -l app=planner`, `kubectl get hpa planner` and `kubectl describe hpa planner`. The idle demo responder is unlikely to reproduce the synthetic load. Check metric availability before changing thresholds.

## Implementation

Use a fresh copy of `course/examples/devops-hpa` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
[120, 150, 180] 5
[300, 300, 300] 6
[0, 0] 2
[50, None] unknown
```

## Reading the result

Fraction arithmetic keeps an exact integer boundary from rounding up one extra Pod through floating point error. The missing case reports unknown and leaves the controller's conservative adjustments outside the model. A maximum of six limits replica count. It cannot guarantee latency if downstream capacity is exhausted.

A service waiting on a database may show low CPU even as its request queue grows. Compare saturation, queue age, response time and database capacity before choosing a scaling metric. Also check the scheduler can place additional Pods. Scaling demand does not create node capacity by itself.

## Interview questions

### Why can raising the CPU request change scaling without changing work?

The same sample divided by a larger request yields lower utilization. Review request tuning and the target together.

### Why might observed count stay at three after one high sample?

The metrics window, controller timing, readiness, tolerance or rate policy may affect action. Inspect conditions and recommendations before diagnosing a controller fault.

### When would more replicas hurt?

Additional pools can overload a constrained database. Estimate total connections at maximum scale and verify the bottleneck under load. Bound concurrency and measure user latency after changes.

## Revision

Identify the CPU denominator. Compute the ratio, round up and apply bounds. Keep missing metrics distinct from idle work. Compare recommendations with actual scheduling.
