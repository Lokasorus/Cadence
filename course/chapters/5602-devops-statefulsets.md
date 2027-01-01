{"id": "devops-statefulsets", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "StatefulSets and stable identity", "level": "Intermediate", "tags": ["Give each replica a stable name and its own disk", "Kubernetes operations"], "prerequisites": "Persistent claims and service discovery", "related": ["devops-claims", "devops-service-dns", "devops-replicasets"], "sources": {"StatefulSets | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/", "DNS for Services and Pods | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/", "Persistent Volumes | Kubernetes": "https://kubernetes.io/docs/concepts/storage/persistent-volumes/"}, "date": "2027-01-01", "project": true}

## Give each replica a stable name and its own disk

Two planner indexers maintain different partitions. Deleting one Pod should recreate the worker responsible for that partition and reconnect its previous checkpoint. A Deployment creates interchangeable replicas. A randomly assigned new name gives a partition worker no reliable clue about which checkpoint to resume.

A StatefulSet gives each replica an ordinal, normally beginning at zero. With a governing headless Service, each replica can have a stable network name. A volumeClaimTemplate requests separate persistent storage per ordinal. The controller replaces a lost Pod with another bearing the same logical identity. The Pod UID and IP can change. The storage claim and predictable name are what the application uses to resume.

## Separate identity from replication

The example assigns partition zero to indexer-0 and partition one to indexer-1. Each stores its own name in a file on a different claim. A replacement verifies the contents before serving. If another ordinal's checkpoint is present, fail visibly. A single shared file would make a replacement appear successful while processing the wrong partition.

The diagram traces two independent claim chains. The headless Service sets clusterIP to None. Its discovery records describe individual endpoints. This arrangement does not copy one worker's data to another, elect a leader or rebalance partitions after scale changes. Those are application responsibilities.

```dot
"Indexer StatefulSet" -> "indexer-0"
"Indexer StatefulSet" -> "indexer-1"
"indexer-0" -> "data-indexer-0"
"indexer-1" -> "data-indexer-1"
"Replacement 0" -> "data-indexer-0" [label="same claim"]
```

## Worked example

Use an empty local kind cluster with a default storage provisioner. Apply `kubectl apply -f lab.yaml`. Inspect `kubectl get pods,pvc`. The default ordered policy normally waits for the first Pod to become ready before moving to the next. Check `kubectl logs indexer-0`. Record its UID using `kubectl get pod indexer-0 -o yaml`.

After both are ready, run `kubectl delete pod indexer-0` in the practice cluster. Inspect the replacement's name, UID, log and claim. The expected log changes from created to resumed while its name remains indexer-0. Remove the StatefulSet and Service with `kubectl delete -f lab.yaml`. After confirming the fixture is disposable, remove the retained claims with `kubectl delete pvc data-indexer-0 data-indexer-1`.

## Implementation

Use a fresh copy of `course/examples/devops-statefulsets` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7 to exercise the checkpoint program in isolated folders. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
created indexer-0
created indexer-1
resumed indexer-0
```

## Reading the result

The one-shot argument keeps the actual identity check while suppressing the long-running server in the host test. A deliberate cross-mount fails even though the file exists. Kubernetes storage attachment, DNS and ordered startup still require cluster verification. If indexer-1 never appears, check indexer-0 readiness and provisioning first.

Claims are retained under the default retention behavior. Reusing the same names in a later exercise may therefore resume old state. Choose a new disposable namespace or review the existing data before starting another experiment.

## Interview questions

### Why can the Pod name stay stable while its IP changes?

The controller reuses an ordinal, but the replacement has a new lifecycle. Resolve the stable DNS identity again when reconnecting.

### Will adding an ordinal split existing work?

Kubernetes provides another identity and storage. The application needs an explicit partition assignment and transfer protocol before that replica can help.

### How would you investigate a worker reading another partition?

Compare the ordinal, mounted claim and durable ownership metadata before accepting writes. Stop the mismatched worker, verify the correct data and test recovery without deleting either claim.

## Revision

Map ordinal to hostname and claim. Validate checkpoint ownership. Plan replication, reassignment and retention explicitly.
