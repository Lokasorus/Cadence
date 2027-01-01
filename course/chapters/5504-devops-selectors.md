{"id": "devops-selectors", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Labels selectors and namespaces", "level": "Beginner", "tags": ["Explain an empty backend list by matching labels", "Kubernetes essentials"], "prerequisites": "Pods and deployment templates", "related": ["devops-pods", "devops-replicasets"], "sources": {"Labels and Selectors | Kubernetes": "https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/", "Namespaces | Kubernetes": "https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/", "Service | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/service/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Explain an empty backend list by matching labels

Two planner versions are healthy and a Service still has no usable backends. A dashboard shows four Pods labelled planner, but one is in a different namespace, one is a worker and the remaining two have a different release label from the Service. A count of matching names obscures how membership is determined.

A label is a key and value attached to an object. A selector defines conditions for choosing objects. A typical Service uses an equality map. Every listed key must match the candidate Pod. Additional labels on a Pod do not disqualify it. A namespace scopes the names of many resources and the lookup performed by a Service selector. Identical labels elsewhere do not bring those Pods into the local selection.

## Choose stable dimensions

Use app for the product and component for the role. Use a separate track label for the deliberate choice of stable traffic. Avoid embedding an exact build number in a Service unless each release updates routing explicitly. Put the labels where the Service will look. A Deployment's own labels do not automatically propagate to its Pods. Define the Pod labels inside the template.

The diagram filters a synthetic inventory. Start with the namespace, then combine the equality conditions. The final result describes candidate membership. An unready Pod can match the selector without being used for ordinary ready traffic.

```dot
"Four Pods" -> "Three local" [label="namespace"]
"Three local" -> "Two APIs" [label="component"]
"Two APIs" -> "One stable" [label="track"]
"One stable" -> "Endpoint check" [label="readiness"]
```

## Worked example

The lab creates a fresh namespace named planner-selection with one stable API and its Service. The local test adds three synthetic candidates in memory. The worker differs in component, the preview API differs in track and the remote API differs in namespace. Only the original qualifies. Removing the track condition admits the preview API. A typo in stable selects nothing.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Use this exercise only when the new namespace is unused. Its cleanup removes that namespace and all contents. Before cleanup compare `kubectl get pods -n planner-selection --show-labels` with `kubectl get endpointslices -n planner-selection -l kubernetes.io/service-name=planner`.

## Implementation

Use a fresh copy of `course/examples/devops-selectors` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
stable only ['stable']
without track ['stable', 'preview']
typo produced no candidates
```

## Reading the result

The subset operation models the equality map used by this Service. It excludes selector expressions available to other resource types. Labels select candidates and EndpointSlice conditions describe their availability. An empty selection points toward namespace or label mismatches. A nonempty selection with no ready endpoints points toward readiness or termination.

A namespace alone does not enforce network isolation. It can support access policies and resource quotas, but those policies need to be configured. Keep operational identifiers stable, short and free of personal information.

## Interview questions

### Can one Pod match several Services?

Yes. Each Service evaluates its selector independently. A public and an internal Service might intentionally select the same workload. Review unintended overlap.

### Why did adding a label to the Deployment fail to fix routing?

The Service evaluates Pod metadata. Change the template and verify labels on the resulting Pods. Remember that the template change starts a rollout.

### How would you switch a preview version into traffic?

Verify readiness and compatibility through a separate preview route, change the intended selector and observe the actual endpoints. Keep the previous version available until traffic and rollback checks pass.

## Revision

Check namespace first. Match all required labels against Pod metadata. Inspect readiness separately. Test both overly narrow and overly broad selectors.
