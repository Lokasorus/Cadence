{"id": "devops-rollout", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Rolling updates and rollback", "level": "Intermediate", "tags": ["Replace four responders without planning a capacity dip", "Kubernetes operations"], "prerequisites": "Deployment revisions and readiness", "related": ["devops-replicasets", "devops-disruptions"], "sources": {"Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment", "Configure Liveness, Readiness and Startup Probes | Kubernetes": "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/"}, "date": "2027-01-01", "project": true}

## Replace four responders without planning a capacity dip

A release changes the planner API response. Replacing all old Pods at once would expose every learner to a startup delay. Keeping an entire second fleet would double the steady-state compute requirement. A rolling update lets the controller replace part of the population at a time while watching availability.

A Deployment's maxSurge allows additional Pods relative to the desired count during an update. Its maxUnavailable permits a shortfall in available Pods. With percentage values Kubernetes rounds surge up and unavailable down. A minimum ready interval can require a Pod to stay ready before it counts as available. Pick values against real resource headroom and the service's minimum usable capacity.

## Follow one replacement

The lab requests four replicas, one extra and zero planned unavailable. It asks a new responder to remain ready for five seconds. Start with four available old copies. There is space to create one candidate. Keep the old four until the candidate qualifies. The controller can then remove one old replica and continue.

The drawing counts old and new available instances at checkpoints. In practice termination takes time, and terminating Pods can keep resources allocated beyond the simple surge estimate. A scheduling failure can stall progress even though all existing users are still served.

```dot
"4 old" -> "4 old plus 1 new" [label="create"]
"4 old plus 1 new" -> "3 old plus 1 new" [label="available"]
"3 old plus 1 new" -> "2 old plus 2 new"
"2 old plus 2 new" -> "1 old plus 3 new"
"1 old plus 3 new" -> "4 new"
```

## Worked example

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Wait for `kubectl rollout status deployment/planner --timeout=180s`. Run `kubectl set env deployment/planner RELEASE=second`. Use `kubectl get rs -l app=planner -w` and stop the watch after the old set reaches zero. Inspect `kubectl rollout history deployment/planner` and compare a reply via `kubectl exec deployment/planner -- node -e "fetch('http://127.0.0.1:8080/').then(r=>r.text()).then(console.log)"`.

Rehearse rollback with `kubectl rollout undo deployment/planner` and wait for rollout status again. A successful reversal should restore first in the response. A reply from one Pod during transition identifies only that Pod. Verify the full rollout status before reporting completion.

## Implementation

Use a fresh copy of `course/examples/devops-rollout` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
old 3 new 1
old 2 new 2
old 1 new 3
old 0 new 4
```

## Reading the result

The function models one completed replacement per wave. The unready candidate case returns the old available population unchanged. It omits the still-starting candidate from the available count. A real controller waits for changes to observed conditions. Inspect actual ready and available counts, rollout events and revision history.

ProgressDeadlineExceeded reports stalled progress. A deadline by itself does not revert a Deployment. Stop further promotion, diagnose the fault and choose a known compatible revision. Undo restores the earlier Pod template. A changed database schema or externally modified configuration needs its own recovery plan.

## Interview questions

### Why can zero unavailable still coincide with an outage?

The setting constrains planned controller actions. A bad readiness signal, simultaneous faults or an incompatible protocol can still affect users.

### What happens if no extra Pod fits?

With zero planned shortfall the new Pod may remain pending. Provide capacity or explicitly reconsider the availability budget. Inspect scheduler events first.

### How would you decide between rollback and a forward fix?

Compare current harm, time to restore a known good revision and compatibility with persisted data. If the prior version cannot read new writes, preserve data and choose a compatible correction before resuming traffic.

## Revision

Compute surge and minimum availability. Count readiness over time. Verify progress and the actual response. Treat rollback as a compatibility decision.
