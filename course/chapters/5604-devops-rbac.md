{"id": "devops-rbac", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Service accounts and scoped access", "level": "Intermediate", "tags": ["Permit one status lookup without granting namespace administration", "Kubernetes operations"], "prerequisites": "Namespaces and configuration references", "related": ["devops-configuration", "devops-ci-permissions"], "sources": {"Service Accounts | Kubernetes": "https://kubernetes.io/docs/concepts/security/service-accounts/", "Using RBAC Authorization | Kubernetes": "https://kubernetes.io/docs/reference/access-authn-authz/rbac/", "Namespaces | Kubernetes": "https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/"}, "date": "2027-01-01", "project": true}

## Permit one status lookup without granting namespace administration

A planner diagnostics worker needs to read the status of one Deployment called planner. Its first run returns Forbidden. An administrator could bind a very broad role and make the error disappear. That would also authorize unrelated operations. Translate the intended lookup into its exact resource, verb, name and namespace before changing access.

A ServiceAccount is a namespaced workload identity. Authentication establishes the caller. Authorization decides whether that caller can perform a particular action. In Kubernetes role-based access control a Role contains rules. A RoleBinding associates subjects with a role in a namespace. A binding alone does not start a process. A Pod must select the intended ServiceAccount and have a suitable authentication mechanism when it needs the API.

## Describe one operation

The worker reads the named Deployment through the apps API group using get. Restrict the resource name to planner. Reading an individual object differs from listing every Deployment or reading Pods and Secrets. A get on the Deployment returns its normal representation including status. Avoid granting a write to a status subresource just to observe it.

The diagram shows the identity and permission meeting at a binding. RBAC grants are additive. Another binding may grant more access than this file suggests. The local check can establish what this single policy grants. Effective authorization must be tested in the intended cluster.

```dot
"observer account" -> "RoleBinding" [label="subject"]
"Read planner role" -> "RoleBinding" [label="roleRef"]
"RoleBinding" -> "GET planner" [label="allowed"]
"Other Deployment" -> "Outside grant"
"List all" -> "Outside grant"
```

## Worked example

Use the default namespace of a fresh disposable local cluster. Apply `kubectl apply -f lab.yaml`. If the lab administrator can test identities, run `kubectl auth can-i get deployments.apps/planner -n default --as=system:serviceaccount:default:observer`. Compare with `kubectl auth can-i list deployments.apps -n default --as=system:serviceaccount:default:observer`. With only these relevant grants expect yes then no. Authorization checks do not require a live Deployment.

The ServiceAccount disables automatic token mounting. This lab tests authorization without handing a Pod credentials. A workload making authenticated calls would need an intentional token projection or another supported mechanism. Remove these three disposable resources with `kubectl delete -f lab.yaml`.

## Implementation

Use a fresh copy of `course/examples/devops-rbac` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
one named read, four requests outside this grant
```

## Reading the result

The fixture fixes the caller and API group and tests only exact matches for the named read. It deliberately rejects a widened rule shape before running the table. This is a small policy regression test, not a general authorization engine. It cannot inspect external bindings.

A denial of the test administrator's ability to impersonate is different from the observer's own authorization result. Use an approved local lab identity and diagnose which principal was denied. Never distribute an administrative credential to the worker to work around a failed check.

## Interview questions

### Why does get work while list fails?

They are separate verbs. A worker requesting an entire collection has a different information requirement. Prefer the known object path here.

### Does creating a ServiceAccount grant the Role?

It establishes an identity. The binding associates it with permissions. Verify both namespace and subject spelling when a request is denied.

### How would you investigate unexpectedly broad access?

Inventory all relevant role bindings, cluster bindings and group membership. Compare effective authorization with positive and negative examples. Narrow the actual granting source and repeat those checks.

## Revision

Write down the exact operation. Link identity, role and binding. Verify expected access and nearby denials. Account for additive grants.
