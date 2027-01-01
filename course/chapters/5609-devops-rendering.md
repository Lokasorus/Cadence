{"id": "devops-rendering", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Helm and Kustomize trade-offs", "level": "Intermediate", "tags": ["Compare the objects produced by Helm and Kustomize", "Kubernetes operations"], "prerequisites": "Deployments, labels and YAML", "related": ["devops-replicasets", "devops-configuration"], "sources": {"Charts | Helm": "https://helm.sh/docs/topics/charts/", "helm template | Helm": "https://helm.sh/docs/helm/helm_template/", "Declarative Management of Kubernetes Objects Using Kustomize | Kubernetes": "https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Compare the objects produced by Helm and Kustomize

The planner has a two-replica development deployment and a three-replica staging deployment. Duplicating the complete manifest invites drift. In one environment a new readiness route never arrives. Share the stable application definition and express the intentional difference in a form reviewers can inspect.

Helm packages related manifests as a chart. A template can refer to values supplied by the chart or caller. Kustomize starts with ordinary Kubernetes resources and transforms them with overlays. Helm is useful when consumers need a documented set of adjustable options or a packaged release. A small overlay is easy to inspect when most of the resource already exists and only a few fields differ.

## Compare the rendered contract

The meaningful comparison is the resulting object. A chart with a missing value might render an invalid scalar. An overlay targeting the wrong name might leave a valid, unchanged manifest. Schema validation catches some type errors. A separate assertion must check the requested replica count and the intended workload.

The diagram converges on the rendered Deployment. Use the same image, Pod labels, readiness probe and command in both approaches. Compare parsed structures. Raw file comparison would flag comments, field ordering and formatting that do not affect the API object.

```dot
"Chart defaults" -> "Helm template"
"Stage values" -> "Helm template"
"Base Deployment" -> "Kustomize"
"Replicas overlay" -> "Kustomize"
"Helm template" -> "Compare objects"
"Kustomize" -> "Compare objects"
```

## Worked example

The base and chart defaults both request two replicas. The staging values file supplies three and the overlay selects the Deployment named planner and requests three. Run `helm lint chart`, `helm template planner chart -f stage.yaml` and `kubectl kustomize overlay` from the project root. Both renderers should produce a single Deployment with three replicas. Neither command installs anything into a cluster.

For a negative control omit the values file. The chart still renders correctly with two replicas. That output satisfies the schema and fails the staging requirement. Treat this as a release configuration mistake. The local check runs all three renderings in memory.

## Implementation

Use a fresh copy of `course/examples/devops-rendering` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Helm 4.3.3, kubectl 1.35.0 with Kustomize 5.7.1 and kubeconform 0.8.0 on PATH. The schema check may download Kubernetes 1.35.0 schemas. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
staging agrees at 3
omitted override yields 2
```

## Reading the result

The chart template contains Go template syntax and needs rendering before YAML validation. The base is ordinary YAML. The script validates the actual outputs and compares every field here. For larger charts intentional metadata differences can make exact equality too strict. Select explicit invariants and separately review the full change set.

A local render cannot reproduce every server-side default, policy or admission mutation. Include a target-environment validation stage for a real release. The example has no Helm release state to uninstall. Remove the disposable files after reviewing the output.

## Interview questions

### When would a chart become hard to maintain?

Numerous interacting switches can create many untested combinations. Define a small supported values contract and render representative combinations in CI.

### Why can an overlay produce the wrong result without a schema error?

A successful transformation can still select the wrong environment or workload. Check the identity, count, image and routes in the rendered objects.

### How would you migrate between the approaches?

Render both at the same input revision, compare selectors and persisted resource names, then test a disposable upgrade and rollback. Account for release ownership before changing how existing resources are managed.

## Revision

Inspect rendered objects. Validate their schema and intent. Test a missing override. Keep release ownership separate from template equivalence.
