{"id": "devops-probes", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Startup readiness and liveness probes", "level": "Intermediate", "tags": ["Give startup, traffic and recovery separate tests", "Kubernetes essentials"], "prerequisites": "Readiness and HTTP status codes", "related": ["devops-health", "devops-startup"], "sources": {"Configure Liveness, Readiness and Startup Probes | Kubernetes": "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/", "Pod Lifecycle | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/", "Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/"}, "date": "2027-01-01", "project": true}

## Give startup, traffic and recovery separate tests

A planner API spends twelve seconds loading data. A liveness check starts at once, treats the delay as a deadlock and repeatedly restarts the process. After the team relaxes the threshold, a database outage triggers another restart storm because the same endpoint also checks dependencies. Three different decisions have been collapsed into one URL.

A startup probe gives a slow application time to initialize. While it has not yet succeeded Kubernetes holds off the other probes. Readiness determines whether the Pod should receive ordinary Service traffic. A failed readiness probe leaves the container running. Liveness tests whether a running process needs a restart. Repeated startup or liveness failure leads the kubelet to terminate the affected container, with restart behavior governed by the workload policy.

## Classify faults before tuning timeouts

This responder finishes warming after twelve seconds. Its live endpoint tests local responsiveness. Its ready endpoint also checks a file acting as a controlled dependency outage. Touching the file removes readiness. Removing the file restores it. The marker deliberately avoids stopping a real database so the exercise can isolate probe behavior.

Read the diagram in two stages. A successful startup opens the other checks. After that an unavailable dependency closes the traffic gate while the process remains capable of recovery. The probes use the named port declared on the container.

```dot
"Starting" -> "Startup probe" [label="every 3 s"]
"Startup probe" -> "Check live and ready" [label="first success"]
"Startup probe" -> "Restart" [label="budget exhausted"]
"Check live and ready" -> "Withdraw traffic" [label="ready fails"]
"Check live and ready" -> "Restart" [label="live repeatedly fails"]
```

## Worked example

Assume probes complete immediately at seconds zero, three, six, nine and twelve. The first four startup checks fail. The fifth succeeds at twelve, short of the eight consecutive failures allowed by the configuration. Eight periods of three seconds provide roughly 24 seconds of startup allowance. Actual scheduling, initial offsets, request duration and termination can change the observed times.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. Wait for `kubectl wait --for=condition=Ready pod/planner-probes --timeout=120s`. Run `kubectl exec planner-probes -- touch /tmp/offline`. Watch `kubectl get pod planner-probes -w`. Expect readiness to drop after two failures while the restart count stays stable. Run `kubectl exec planner-probes -- rm /tmp/offline` to remove just the lab marker and observe recovery.

## Implementation

Use a fresh copy of `course/examples/devops-probes` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Node.js 26.7 checks the responder source. The timing exercise uses supplied observations. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
startupProbe /start 8
readinessProbe /ready 2
livenessProbe /live 3
```

## Reading the result

The local code identifies the first threshold reached in a finite sequence. It does not model all scheduling behavior. A single successful live probe resets the consecutive failure streak. A permanently wrong path such as /missing returns 404 on every attempt. Extending the grace period only delays that failure. Inspect probe events and compare the configured path with the application's route table.

HTTP success includes redirects in the ordinary status range used here. A generic login redirect could therefore make a poor readiness signal. Provide direct, fast endpoints with unambiguous responses.

## Interview questions

### Why avoid a database query on liveness?

A shared outage can cause every replica to restart simultaneously. Use readiness for the required dependency and keep liveness focused on local progress.

### What if startup always fails one second too early?

Measure cold startup under realistic CPU and storage limits. Increase the startup allowance if initialization is progressing. Correct a bad route or deadlock separately.

### How would you test a release with slow warmup?

Exercise a cold start and a dependency interruption, record readiness and restart counts and check available capacity during rollout. A passing steady-state probe alone misses the transition.

## Revision

Budget cold startup. Withdraw unhealthy endpoints. Restart only when local recovery requires it. Test consecutive failures and a recovery between them.
