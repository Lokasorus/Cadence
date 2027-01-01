{"id": "devops-disruptions", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Scheduling affinity and disruption budgets", "level": "Advanced", "tags": ["Can the planner tolerate a maintenance eviction?", "Kubernetes operations"], "prerequisites": "Scheduling and readiness", "related": ["devops-resource-limits", "devops-replicasets"], "sources": {"Assigning Pods to Nodes | Kubernetes": "https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/", "Specifying a Disruption Budget for your Application | Kubernetes": "https://kubernetes.io/docs/tasks/run-application/configure-pdb/", "Disruptions | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/disruptions/"}, "date": "2027-01-01", "project": true}

## Can the planner tolerate a maintenance eviction?

Three planner replicas show Ready. During host maintenance two disappear together. The replica count looked healthy, yet two copies shared one failure domain. A second problem appears during planned maintenance when a drain waits for permission to evict the next Pod. Placement and disruption policy answer different questions.

Node affinity expresses conditions or preferences about candidate nodes. Pod anti-affinity can discourage or prohibit placing matching Pods together within a topology such as a hostname. A required rule can leave Pods pending when the cluster cannot satisfy it. A preferred rule affects scoring and can be outweighed by other constraints. The lab prefers different hosts so it can run on a one-node training cluster.

A PodDisruptionBudget, or PDB, limits voluntary disruptions made through the eviction API. It selects Pods by labels and can specify a minimum available count. It cannot prevent hardware faults or protect against every direct deletion. Deployment rollout limits must be configured separately.

## Account for current health

Read the drawing as two tests. Spreading three instances helps when one host fails. Before a planned eviction, count the healthy selected Pods and compare that count with the minimum. A previous unexpected failure can consume all the room for maintenance. Wait for recovery and inspect placement rather than assuming the budget will create replacement capacity.

```dot
"Three ready" -> "Evict one" [label="minimum two"]
"Evict one" -> "Two ready"
"Two ready" -> "Wait" [label="no allowance"]
"Replacement ready" -> "Three ready"
```

## Worked example

Assume three healthy Pods and a minimum of two. One voluntary eviction can be allowed. With a replacement still initializing, two healthy Pods remain. The next disruption would leave only one, so the simple allowance is zero. Now compare placements A,A,B and A,B,C. Losing node A leaves one replica in the first layout and two in the second. Both layouts had exactly the same starting health.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Inspect `kubectl get pods -l app=planner -o wide` and `kubectl get pdb planner -o yaml` after rollout. Compare currentHealthy, desiredHealthy and disruptionsAllowed. A one-node cluster cannot demonstrate physical spread. The fixture below evaluates host loss without draining a real machine.

## Implementation

Use a fresh copy of `course/examples/devops-disruptions` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
AAB after loss 1 minimum met False
ABC after loss 2 minimum met True
```

## Reading the result

The exercise compares static host assignments. It assumes no pending evictions and a settled controller when computing the allowance. In a real cluster inspect the PDB status and current generation. Overlapping selectors or unhealthy replacements can complicate an eviction request.

If maintenance cannot proceed, check for scheduling constraints, insufficient capacity or failing readiness. Restoring a healthy replacement often unlocks the next eviction. Reducing the budget changes the promised availability and deserves an explicit risk decision. A stronger anti-affinity requirement can improve separation while reducing schedulability.

## Interview questions

### Does weight 100 force separate hosts?

It expresses a strong scoring preference. A hard separation requirement needs a required rule and enough eligible nodes.

### Why can a voluntary eviction be blocked after a machine failure?

The remaining healthy population may already be at the minimum. An involuntary disruption can consume the allowance for voluntary ones.

### Can a PDB replace rollout configuration?

No. Workload controllers manage their own updates. Check surge and unavailable settings, readiness, spare capacity and disruption policy together before scheduling maintenance.

## Revision

Measure healthy instances per failure domain. Separate preferences from requirements. Use PDB status for voluntary eviction planning and independent rollout limits for releases.
