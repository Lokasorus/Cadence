{"id": "devops-kind", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes essentials", "title": "Run a local cluster deployment", "level": "Advanced", "tags": ["Run a complete planner release on a disposable local cluster", "Kubernetes essentials"], "prerequisites": "Docker, Services, readiness and the MERN planner", "related": ["devops-planner", "devops-service-dns", "devops-probes"], "sources": {"kind – Quick Start": "https://kind.sigs.k8s.io/docs/user/quick-start/#loading-an-image-into-your-cluster", "Use Port Forwarding to Access Applications in a Cluster | Kubernetes": "https://kubernetes.io/docs/tasks/access-application-cluster/port-forward-access-application-cluster/", "Deployments | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "Service | Kubernetes": "https://kubernetes.io/docs/concepts/services-networking/service/", "mongo - Official Image | Docker Hub": "https://hub.docker.com/_/mongo", "GitHub - yannh/kubeconform: A FAST Kubernetes manifests validator, with suppor": "https://github.com/yannh/kubeconform"}, "date": "2027-01-01", "project": true}

## Run a complete planner release on a disposable local cluster

The team has a working Compose setup. A cluster deployment now needs image distribution, a discoverable database, meaningful probes and a way to reach the application without publishing an endpoint. A successful image build alone cannot prove that a Kubernetes node can see the image or that the database name inside the application matches the Service.

Use only synthetic accounts in a fresh local kind cluster. kind runs Kubernetes nodes as containers. Use kind 0.31.0 with its Kubernetes 1.35.0 default, kubectl 1.35, a compatible local Linux container engine, Node.js 26.7, npm 11.19 and Python 3.12. Reserve the new name cadence-planner. Never reuse a cluster containing other workloads. The database has no authentication in this isolated exercise. Its data disappears with its Pod. The server uses in-memory sessions, so use one API replica and sign in again after replacement.

## Follow the packaging path

The root contains the MERN planner, its Dockerfile and ignore rules, db.yaml for the database and lab.yaml for the application. Generate the dependency lock in a clean directory. The local Docker daemon and the cluster node's runtime have different image stores. Load the tagged candidate explicitly. The manifest uses imagePullPolicy Never for that candidate so a missing load produces an observable configuration failure.

The database Deployment has a single Pod with disposable storage and a Service named db. The application reads PLANNER_CONTAINER and connects to db on 27017. Its own Service translates 80 to the named port web at 8080. The startup probe waits for /live, liveness checks that same local route and readiness asks MongoDB through /ready. The server connects during initialization, so wait for the database before creating the application.

The diagram separates image delivery from request routing. Port forwarding gives a host browser a temporary tunnel to one selected Pod. It leaves external networking and load balancing outside the experiment.

```dot
"Build planner:lab1" -> "kind node" [label="load"]
"kind node" -> "API Pod" [label="local image"]
"Browser" -> "Port forward" [label="18083"]
"Port forward" -> "API Pod" [label="8080"]
"API Pod" -> "db Service" [label="27017"]
"db Service" -> "Mongo Pod"
```

## Worked example

Run `npm install --package-lock-only --ignore-scripts` and `docker build -t planner:lab1 .`. Inspect `kind get clusters` first and use a fresh name. Create the disposable cluster with `kind create cluster --name cadence-planner --wait 180s`. Load the image with `kind load docker-image planner:lab1 --name cadence-planner`. Confirm `kubectl config current-context` is kind-cadence-planner before working there. Use the explicit context in every subsequent command.

Run `kubectl --context kind-cadence-planner apply -f db.yaml` and `kubectl --context kind-cadence-planner rollout status deployment/db --timeout=240s`. Next run `kubectl --context kind-cadence-planner apply -f lab.yaml` and `kubectl --context kind-cadence-planner rollout status deployment/planner --timeout=180s`. Inspect `kubectl --context kind-cadence-planner get pods,svc,endpointslices`. Expect a ready instance for each workload. If readiness fails, describe the Pods and inspect `kubectl --context kind-cadence-planner logs deployment/planner`.

## Verify from outside the Pod

Keep `kubectl --context kind-cadence-planner port-forward service/planner 18083:80` running. From a second terminal in the lab directory install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. Check `http://127.0.0.1:18083/ready` and then run `python browser.py http://127.0.0.1:18083` on empty accounts. Mira's Grid edit should win once. A second tab should see a conflict. Leon should have no access to that task. The browser leaves four synthetic tasks.

Stop the tunnel with Ctrl+C. Recreate only the API with `kubectl --context kind-cadence-planner rollout restart deployment/planner` and wait for rollout status again. Reopen the tunnel. Sign in as Mira with the lab passphrase `local-study-demo`. The database Pod is unchanged, so Grid should still show Mira updated. Replacing the database Pod would lose its emptyDir. Stop port forwarding before deleting this newly created lab using `kind delete cluster --name cadence-planner` and remove the local tag with `docker image rm planner:lab1`.

## Implementation

Use a fresh copy of `course/examples/devops-kind` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Also install `python -m pip install dockerfile-parse==2.0.1`. The check below validates static contracts without connecting to Docker or a cluster. The preceding commands form the separate live exercise. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
db 27017, planner 80 to 8080, three probe routes
unresolved backend port rejected
```

## Reading the result

The script validates four built-in objects, resolves both port mappings and checks that the intended routes exist in the server source. The broken target is legal YAML. The mapping check catches the missing name. These checks cannot establish image availability, cluster scheduling or real browser access. The live commands distinguish those layers.

If the Pod reports ErrImageNeverPull, compare the exact image name and the target of the load command. If the container restarts before listening, inspect its previous logs and verify db is ready. A broken port-forward after Pod replacement is expected because the tunnel was attached to the old Pod. Reopen it before diagnosing the replacement.

This deployment optimizes repeatability and local teardown. Production requires persistent and backed-up storage, authentication, session handling across replicas, network controls and an actual rollout strategy. A successful exercise is evidence about the learning application under these assumptions.

## Interview questions

### Why load an image if Docker already lists it?

The kind node uses another runtime store. Explicit loading makes the exact local tag available there. A registry-backed environment uses a pullable identity and suitable permissions.

### Why can startup fail despite a generous startup probe?

The application may exit after its own database connection deadline before the probe budget is exhausted. Correct the dependency or startup logic. A probe cannot keep an exited process alive.

### How do you prove replacement preserved user data?

Record a specific saved value and its owner, replace the intended component, reconnect and verify both the value and ownership. Repeat a storage recovery test with persistent storage separately before claiming durability across database loss.

## Revision

Identify the image store and context. Start the database, verify endpoints and forward a local port. Exercise the actual browser. Reconnect after replacement and tear down only the disposable lab.
