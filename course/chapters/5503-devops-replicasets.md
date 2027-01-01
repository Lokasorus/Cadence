{"id": "devops-replicasets", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Deployments and ReplicaSets", "level": "Intermediate", "tags": ["Distinguish scaling from releasing a new Pod template", "Kubernetes essentials"], "prerequisites": "Pods and desired state", "related": ["devops-desired-state", "devops-pods"], "sources": {"Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "ReplicaSet | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/", "Controllers | Kubernetes": "https://kubernetes.io/docs/concepts/architecture/controller/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Distinguish scaling from releasing a new Pod template

Three planner responders return their host names. During a busy morning the team requests five copies. Later a developer adds a release label to the reply. Both operations edit one Deployment, yet only the second normally starts a new revision. Understanding this distinction makes rollout history useful when a release stalls.

A Deployment manages ReplicaSets. A ReplicaSet describes the Pod template and the number of matching replicas it should maintain. Kubernetes attaches a template-derived label to separate sets created by a Deployment. A change to the Pod template creates a new rollout. Editing only the requested replica count changes the size of the fleet. The controller may distribute scaling across active sets during an ongoing rollout.

## Inspect the location of a change

A Deployment has metadata and a nested Pod template with its own metadata. A note on the Deployment describes the controller object. A label inside the template becomes part of the Pod description. Moving the same value across that boundary can change rollout behavior. Keep the selector stable and avoid placing release-specific values in the Deployment selector.

The drawing assumes the previous release has finished. Scaling keeps the same template. Adding a release variable to a container inside that template creates a second ReplicaSet as the controller replaces old Pods. History retention can preserve a previous set at zero replicas for rollback.

```dot
"Deployment" -> "Template A"
"Template A" -> "Set A" [label="3 replicas"]
"Set A" -> "Set A scaled" [label="5 replicas"]
"Deployment" -> "Template B" [label="new env value"]
"Template B" -> "Set B"
"Set A scaled" -> "Old set at zero" [label="after rollout"]
```

## Worked example

Begin with three replicas and wait for `kubectl rollout status deployment/planner --timeout=120s`. List `kubectl get rs -l app=planner`. Scale with `kubectl scale deployment/planner --replicas=5`. Wait for readiness again and compare the set names. Next use `kubectl set env deployment/planner RELEASE=second`. Inspect the ReplicaSets and `kubectl rollout history deployment/planner` once more. The new template changes the reply from first to second.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. The run assumes enough local resources for five small responders and rollout headroom. A stalled update is an opportunity to inspect scheduling before changing the policy.

## Implementation

Use a fresh copy of `course/examples/devops-replicasets` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7 to check the embedded program syntax. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
same template 3 to 5
new template, stable selector
selector mismatch detected
```

## Reading the result

The test compares the desired templates and checks a specific selector invariant. It does not predict a generated hash or simulate controller timing. A rejected selector mismatch is a specification problem. If the template is accepted and no new Pods become ready, inspect the new set, events and container logs. Deleting healthy old Pods could shrink remaining capacity.

Keeping old sets costs some control-plane storage but preserves useful revision history. The prior image and compatible data must still exist. An old template alone cannot reconstruct an unavailable artifact.

## Interview questions

### Why avoid manually scaling the owned ReplicaSet?

The Deployment can reconcile it again. Change the owning object's intent. A standalone ReplicaSet has a different ownership boundary.

### Does editing an annotation start a rollout?

Its location matters. Top-level metadata usually leaves the Pod template unchanged. A changed template annotation participates in rollout.

### What if an autoscaler manages the replica count?

Reapplying a fixed count can fight automated scaling. Assign ownership clearly, watch the autoscaler's desired replicas and inspect rollout readiness separately from demand.

## Revision

Locate the change relative to the template. Inspect ownership, set names and ready counts. Keep selectors stable and history usable.
