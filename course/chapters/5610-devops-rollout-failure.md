{"id": "devops-rollout-failure", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Diagnose a failed rollout", "level": "Advanced", "tags": ["Diagnose a candidate that runs but never becomes available", "Kubernetes operations"], "prerequisites": "HTTP probes, ReplicaSets and rolling updates", "related": ["devops-rollout", "devops-probes", "devops-rendering"], "sources": {"Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment", "Debug Running Pods | Kubernetes": "https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/", "Configure Liveness, Readiness and Startup Probes | Kubernetes": "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/"}, "date": "2027-01-01", "project": true}

## Diagnose a candidate that runs but never becomes available

The release dashboard still shows two ready planner instances. The candidate was deployed minutes ago, yet every learner sees the old response. The new Pod has no restarts and its process is listening. A count of ready replicas across revisions can hide a complete failure of the new version.

Start with a timeline. Revision one had two available responders. The update changes the template and allows one additional Pod with no planned loss of availability. The candidate answers /live and /ready. Its manifest asks for /readiness. That endpoint is absent. The new process can remain alive indefinitely while every readiness check receives 404.

## Inspect the first broken contract

Read Deployment conditions and compare desired, updated and available counts. List ReplicaSets and inspect the newest Pod's events. A scheduling error points to placement. A crash points to startup or runtime logs. Here an HTTP response proves a listener exists. Verify the request path and port against the candidate's actual handler before changing a timeout.

In the drawing the old population remains available while the candidate stalls. A progress deadline reports lack of progress. It does not automatically make the controller choose an older version. Decide whether to restore the last known revision or repair the probe. This lab does both in a controlled order.

```dot
"Two old available" -> "One extra candidate"
"One extra candidate" -> "Live 200"
"One extra candidate" -> "Readiness 404"
"Readiness 404" -> "Progress stalled"
"Progress stalled" -> "Restore previous"
"Restore previous" -> "Fix path and verify"
```

## Worked example

Use an isolated local kind cluster. Apply `kubectl apply -f lab.yaml` and wait for `kubectl rollout status deployment/planner --timeout=180s`. Update only the practice template using `kubectl patch deployment planner --type=json --patch-file broken.json`. Inspect `kubectl get rs -l app=planner` and `kubectl describe pods -l app=planner`. The new Pod should be Running without readiness. The old two can still serve.

After the configured deadline inspect `kubectl describe deployment planner`. Distinguish a client timeout from the controller's ProgressDeadlineExceeded reason. Halt the release. Restore with `kubectl rollout undo deployment/planner` and wait for rollout status. Then apply `kubectl patch deployment planner --type=json --patch-file fixed.json`. Verify rollout completion, two available updated replicas and the second response using `kubectl exec deployment/planner -- node -e "fetch('http://127.0.0.1:8080/ready').then(r=>r.text()).then(console.log)"`. Remove the lab with `kubectl delete -f lab.yaml`.

The local reproduction below runs the exact responder on an ephemeral loopback port. It reads both patches as data, sends the configured liveness and readiness requests, checks the failure and verifies the repair without creating cluster resources.

## Implementation

Use a fresh copy of `course/examples/devops-rollout-failure` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7 for the local responder. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
broken.json /live 200
broken.json /readiness 404
fixed.json /live 200
fixed.json /ready 200
```

## Reading the result

Both templates pass strict schema validation. Only one agrees with the HTTP contract. This is why a schema-only gate can miss a stalled release. Increasing delays would still lead to the same 404. Changing the application to accept every path would make future typos look healthy. Keep a specific path and check it against the actual packaged server.

The local test implements just the two simple replace operations used by these fixture files. It verifies live HTTP responses. Cluster conditions, capacity preservation and rollback behavior still need the isolated deployment. During a real incident preserve the failing revision, response evidence and time of recovery. Confirm user outcomes after restoring availability.

## Interview questions

### Why are the old Pods still running?

The zero-unavailable policy keeps them while a candidate cannot qualify. A lack of restarts on the new Pod is consistent with a passing liveness check.

### Would a longer progress deadline fix the failure?

No. The route is wrong on every attempt. A larger deadline helps only when the correct operation needs more legitimate startup time.

### What if both revisions expose /ready but only one returns 503?

Compare dependency addresses, configuration and credentials without logging sensitive values. Probe the same dependency from each revision. Roll back the candidate if the prior version remains compatible and the new behavior is harming users.

## Revision

Compare revisions separately. Distinguish running, ready and available. Verify the actual probe path and status. Restore a known version, repair the contract and retest.
