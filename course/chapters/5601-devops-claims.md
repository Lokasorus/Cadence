{"id": "devops-claims", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Persistent storage and claims", "level": "Intermediate", "tags": ["Keep the report when the Pod identity changes", "Kubernetes operations"], "prerequisites": "Pod volumes and mount paths", "related": ["devops-pods", "devops-volumes", "devops-kind"], "sources": {"Persistent Volumes | Kubernetes": "https://kubernetes.io/docs/concepts/storage/persistent-volumes/", "Storage Classes | Kubernetes": "https://kubernetes.io/docs/concepts/storage/storage-classes/", "Pods | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/"}, "date": "2027-01-01", "project": true}

## Keep the report when the Pod identity changes

The planner generates a revision report overnight. It survives a process restart in the same Pod but disappears during replacement. The file was placed in emptyDir. That volume is tied to the Pod. For this exercise keep the report on storage whose lifetime can extend beyond the worker.

A PersistentVolume represents available storage in the cluster. A PersistentVolumeClaim is a namespaced request for storage with particular characteristics. A StorageClass describes provisioning behavior. A cluster can dynamically provision a volume to satisfy a claim, or administrators can supply suitable volumes in advance. A Pod mounts the claim by name. Reusing that claim allows a replacement to access the same data if the storage is still available.

## Check the binding before the program

The lab requests one GiB with ReadWriteOnce. That access mode permits a read-write mount by a single node. It is not a general single-process lock. Several Pods on that node could still access the data. Use an appropriate single-writer design for actual contested updates. The example runs one writer at a time.

Read the diagram across two Pod lifetimes. The first program creates a small report exclusively. The replacement checks for an existing record before creating anything. Removing the Pod alone leaves the claim in place. Deleting the claim has different consequences depending on the volume reclaim policy.

```dot
"Claim for 1 Gi" -> "Provisioned volume"
"Worker A" -> "Claim for 1 Gi" [label="create Grid"]
"Worker B" -> "Claim for 1 Gi" [label="read after replacement"]
"Provisioned volume" -> "Existing Grid"
```

## Worked example

Use a fresh isolated kind cluster with a default StorageClass. Check `kubectl get storageclass` and apply `kubectl apply -f lab.yaml`. Inspect `kubectl get pvc planner-reports` and `kubectl logs report-writer` after completion. The first execution should say created Grid. Delete just the completed Pod with `kubectl delete pod report-writer` and reapply the unchanged manifest. The new Pod should say restored Grid.

Some provisioners delay binding until a consumer is scheduled. Investigate `kubectl describe pvc planner-reports` and Pod events together if provisioning remains pending. At the end, remove the Pod and then remove the disposable claim with `kubectl delete pvc planner-reports`. Verify the reclaim policy first. Deletion can destroy stored data.

## Implementation

Use a fresh copy of `course/examples/devops-claims` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7. The host test substitutes temporary directories for mounts. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
created Grid
restored Grid
created Grid
```

## Reading the result

The third execution deliberately uses the wrong directory. It reports creation again. A successful write can hide a lost mount unless the test reads an earlier known value. The same symptom arises when a deployment changes namespace or claim name. Inspect the full reference chain before assuming data corruption.

The directory test verifies application behavior between invocations. It cannot establish physical durability after node loss. A local provisioner may keep the bytes on the very node that failed. Test backup recovery independently and document the failure domains of the storage class.

## Interview questions

### Why can a claim stay Pending without an error?

A class can wait for placement before provisioning. If the Pod is unschedulable, storage also waits. Inspect both event streams.

### Does ReadWriteOnce serialize writers?

It limits node attachment under the supported storage semantics. Use a single writer, application coordination or a supported stricter mode when necessary.

### How would you upgrade a writer safely?

Record an existing value, stop conflicting writers, mount the original claim and validate the record before admitting writes. Keep a tested restore path if the new process changes the data format.

## Revision

Trace mount to volume to claim to storage. Test replacement with a known value. Review reclaim policy before deleting a claim.
