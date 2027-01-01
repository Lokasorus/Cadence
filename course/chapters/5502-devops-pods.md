{"id": "devops-pods", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Pods and container lifecycle", "level": "Beginner", "tags": ["Tell a restarted container from a replacement Pod", "Kubernetes essentials"], "prerequisites": "Node scripts and writable storage", "related": ["devops-desired-state", "devops-volumes"], "sources": {"Pods | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/", "Pod Lifecycle | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/", "Init Containers | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/init-containers/", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Tell a restarted container from a replacement Pod

A planner process reads an index generated during startup. After one incident the process restarts and finds the existing index. After another it starts with no index at all. Both incidents are called restarts in the ticket. Identify the object whose lifetime ended before drawing a conclusion about storage.

A Pod groups containers on one node. They share the Pod network namespace and can exchange files through declared volumes. Their image filesystems are distinct. A regular init container runs to completion before the ordinary application containers start. A failed prerequisite can therefore prevent the application from launching. An emptyDir volume begins with the Pod and survives ordinary container restarts inside it. Losing the Pod loses the volume.

## Choose a restart policy

A running application often uses restartPolicy Always under a controller. A one-off verification can use Never to preserve a useful terminal result. Here the init process generates a small index, the main process reads it and exits, and a successful Pod reaches Succeeded. A standalone Pod lacks a Deployment controller to replace it after deletion. Use a Job for managed completion and retries.

The diagram shows two separate mount paths referring to one volume. The generator has write access. The consumer mounts it read-only. Writing to the generator's own working directory would leave the consumer unable to see the index.

```dot
"Pod allocated" -> "Init writes /out"
"Init writes /out" -> "emptyDir" [label="index.json"]
"emptyDir" -> "Reader at /input" [label="same volume"]
"Reader at /input" -> "Succeeded" [label="exit 0"]
"Reader at /input" -> "Failed" [label="missing index"]
```

## Worked example

Use a fresh local kind practice cluster only. After applying the manifest inspect `kubectl get pod planner-index -w`. The Pod may move through initialization too quickly to observe every phase. Use `kubectl logs planner-index -c prepare` and `kubectl logs planner-index -c verify` to see the two outputs. The writer emits prepared. The reader prints Grid after parsing the same file. A completed Pod need not be Ready to have completed successfully.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. To reproduce the missing-file case in a new run, change only the consumer filename to missing.json after removing the previous Pod. Inspect the main container's exit status and logs, restore the path and clean up that lab instance.

## Implementation

Use a fresh copy of `course/examples/devops-pods` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. The local test uses Node.js 26.7 for both commands. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
two reads from shared directory
fresh directory needs initialization
```

## Reading the result

The local test reuses a temporary directory across processes, then deliberately switches to an empty one. That validates the actual data contract and reveals why container-local writes would fail. The operating system directories do not enforce Kubernetes mount flags. Use the cluster for lifecycle and mount enforcement checks.

If initialization keeps failing, inspect the init container first. If the reader repeatedly fails after a successful initialization, examine the shared file before assuming every restart will regenerate it. Make generation idempotent and plan for partial output on failure.

## Interview questions

### Why can two containers use localhost to communicate?

They share the Pod network namespace. They also share port space, so two listeners cannot normally bind the same address and port.

### Why is a completed Pod zero of one ready?

Readiness concerns serving traffic. A one-off program can exit successfully. Check phase, exit status and logs against its completion contract.

### Where should a user-created report live?

Put durable data in managed persistent storage. Reserve emptyDir for regenerable intermediates. If generation is expensive, measure regeneration time during replacement and consider a versioned durable cache.

## Revision

Identify Pod identity, container attempts and volume lifetime. Inspect init results first. Match the restart policy to ongoing work or completion.
