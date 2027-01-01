{"id": "devops-configuration", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "ConfigMaps and secret references", "level": "Intermediate", "tags": ["Change a page size without putting credentials in an image", "Kubernetes essentials"], "prerequisites": "Environment variables and Pod specs", "related": ["devops-environment", "devops-ci-permissions"], "sources": {"ConfigMaps | Kubernetes": "https://kubernetes.io/docs/concepts/configuration/configmap/", "Secrets | Kubernetes": "https://kubernetes.io/docs/concepts/configuration/secret/", "Pods | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/"}, "date": "2027-01-01", "project": true}

## Change a page size without putting credentials in an image

A planner release in the training environment needs five rows per page. Another environment needs twenty. A second input allows a worker to access a private service. Rebuilding the image for each setting multiplies artifacts, while storing both values in a public settings file gives them the same readership. Keep the image reusable and classify each input by what it grants.

A ConfigMap stores ordinary configuration. A Secret is a separate resource intended for sensitive material with its own access controls. Encoding values for a resource is not encryption. Limit who can read or modify the Secret, which workloads receive it and who may create workloads with access. Verify cluster encryption and logging policy before using genuine protected data. This local exercise uses only an explicitly public dummy marker.

## Resolve a reference

A container environment entry names the variable the program sees. Its valueFrom identifies a resource and key. A required missing key can prevent startup before the application's own validation runs. If the key exists but contains an invalid page size, the process starts and should reject the value itself. Those failure points require different diagnostics.

Follow the two arrows into the container. The program displays the public size and a fixed confirmation. Its output never contains the marker. The Secret is created separately in the same practice namespace. Updating a referenced environment value does not rewrite the running process environment. Start a fresh Pod to observe a changed value.

```dot
"ConfigMap" -> "PAGE_SIZE" [label="page-size"]
"Lab Secret" -> "SERVICE_INPUT" [label="marker"]
"PAGE_SIZE" -> "Validate"
"SERVICE_INPUT" -> "Validate"
"Validate" -> "Report size only"
```

## Worked example

In a fresh isolated local cluster create only the dummy resource with `kubectl create secret generic planner-example --from-literal=marker=public-fixture`. Run `kubectl apply -f lab.yaml`. Inspect `kubectl logs planner-config` after completion. The process should report five rows. A reference to a nonexistent key instead prevents container configuration. Inspect `kubectl describe pod planner-config` for the missing key name. Do not print Secret contents to investigate a typo.

Delete the lab resources with `kubectl delete -f lab.yaml` and `kubectl delete secret planner-example` in the same disposable cluster. To try another page size repeat the exercise with twenty in the ConfigMap and recreate the Pod.

## Implementation

Use a fresh copy of `course/examples/devops-configuration` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7. The local check resolves a synthetic marker without reading any cluster credentials. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
existing 5, recreated 20
missing reference detected before launch
```

## Reading the result

A copied environment retains five while a newly resolved map contains twenty. Zero reaches application validation. Removing the required marker fails during lookup. The program tests resolution semantics for this exact fixture and real Node validation. It cannot establish the access policy of any cluster.

A mounted configuration file can receive updates after propagation delay. The application still has to reread it. A program that reads once at startup behaves differently from a watcher. For risky changes prefer versioned input and a controlled rollout that can restore the prior reference.

## Interview questions

### Why keep settings outside the image?

One artifact can move across environments while deployment configuration supplies appropriate values. Track configuration versions alongside the image when reproducing an incident.

### Why might a Pod have no application logs?

Missing required references can prevent startup. Inspect events and object names before debugging application code. A running process with invalid input should emit a bounded diagnostic.

### How would you rotate an input without an outage?

Prepare a compatible new value, update the reference, roll workloads gradually and verify successful use without logging the value. Retire the previous input only after old consumers have drained.

## Revision

Separate ordinary configuration from restricted inputs. Check reference resolution and application validation independently. Plan how a running process observes a change.
