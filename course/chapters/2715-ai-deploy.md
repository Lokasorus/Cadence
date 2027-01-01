{"id": "ai-deploy", "p": "ai", "g": "Generative AI", "title": "Deployment", "level": "Intermediate", "tags": ["Move traffic to a warmed model and preserve in-flight requests", "Production"], "prerequisites": "Readiness checks, model bundles and evaluation gates", "related": ["opt-local", "ai-evaluation", "ai-observability"], "sources": {"Kubernetes · Deployments": "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "Kubernetes · Liveness, readiness and startup probes": "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/", "PyTorch · Saving and loading models": "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html"}, "date": "2027-01-01", "module": "Production"}

## Move traffic to a warmed model and preserve in-flight requests

A new checkpoint fits on the server and loads without an exception. The first real request still takes twenty seconds because the runtime allocates buffers and initializes kernels lazily. A process that accepts TCP connections can be alive without being ready to produce useful answers. A rollout needs a definition of readiness that matches the application.

## Split the lifecycle into states

During startup load the matching model, tokenizer, prompt revision and retrieval configuration. Verify dimensions and representative outputs. Warm the paths that matter to normal traffic, including tokenization and generation. Mark ready only after the required checks succeed. A liveness signal should detect that the process cannot recover on its own. Treating every slow external dependency as a liveness failure can cause unnecessary restarts.

During a rolling update some replicas run the old generation while others run the new one. Bind each request to a stable generation, especially for streams and multi-step tools. New traffic can move to a ready candidate while previous requests drain. Do not unload the old weights until their active work finishes or a defined shutdown deadline requires cancellation.

## Decide how much capacity must coexist

If the old weights and new weights each consume six gigabytes and the available device memory is ten gigabytes, assuming both can warm simultaneously on one device is unsafe. Include cache, buffers and peak load. Use separate replicas or a planned handover with a controlled capacity reduction.

```dot
"Candidate loading" -> "Warm and probe"
"Warm and probe" -> "Ready candidate"
"Ready candidate" -> "Route new requests"
"Previous replica" -> "Drain existing work"
"Drain existing work" -> "Retire when idle"
```

## Worked example

Simulate a request running on model A while B warms. A failed probe must keep traffic on A. A passing probe switches future requests to B, but the original request retains its handle to A. Try retiring A before and after releasing the old request. Track request IDs so a repeated completion cannot decrement the count twice.

## Implementation

Save as `ai-deploy.py` and run `python ai-deploy.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass, field

@dataclass
class Replica:
    name: str
    ready: bool = False
    requests: set = field(default_factory=set)

class Pool:
    def __init__(self, initial):
        if not initial.ready:
            raise ValueError("initial replica unavailable")
        self.active, self.owners = initial, {}

    def acquire(self, key):
        if key in self.owners or not self.active.ready:
            raise ValueError("cannot admit")
        self.owners[key] = self.active
        self.active.requests.add(key)
        return self.active.name

    def promote(self, candidate):
        if not candidate.ready:
            return False
        self.active = candidate
        return True

    def finish(self, key):
        owner = self.owners.pop(key, None)
        if owner is not None:
            owner.requests.remove(key)

    def can_retire(self, replica):
        return replica is not self.active and not replica.requests

a, b = Replica("A", True), Replica("B")
pool = Pool(a)
print("first", pool.acquire("r1"))
assert not pool.promote(b) and pool.active is a
b.ready = True
assert pool.promote(b)
print("second", pool.acquire("r2"))
print("retire old", pool.can_retire(a))
assert pool.owners["r1"] is a
pool.finish("r1")
pool.finish("r1")
print("retire old", pool.can_retire(a))
assert pool.can_retire(a) and not pool.can_retire(b)
```

```text
first A
second B
retire old False
retire old True
```

## Reading the result

A remains in use after the routing switch. Releasing r1 makes it eligible for retirement even while B handles r2. Calling finish again finds no owner and leaves the remaining request untouched. The readiness Boolean stands for a verified external probe. This single-threaded model does not implement concurrent synchronization or control a cluster.

## Control the rollout

Start with a small traffic fraction, compare candidate and baseline errors by version and check tail latency, cache pressure and unsupported-answer rates. Define the observation period and rollback triggers before increasing exposure. If reverting the model, verify that the older tokenizer, schema and retrieval index remain compatible with current data and policy.

A graceful shutdown should first stop admission, then wait for active calls, signal cancellation at a deadline and release resources. For streaming clients, an interrupted response needs an explicit incomplete status. A new replica cannot always resume another process's generation state.

## Interview questions

### Why use a separate startup probe?

Large models may legitimately take time to load. A startup check can give initialization a suitable window before steady-state health decisions begin.

### Can readiness guarantee future quality?

A probe samples a small contract at one time. Live workload shifts and resource pressure still need monitoring, evaluation and a rollback policy.

### What can go wrong if a stream changes replicas midway?

The replacement may have different weights or lack the prefix cache and sampling state. Preserve affinity through completion or restart under an explicit client protocol.

## Revision

Separate startup, readiness, routing and draining. Keep each request bound to one generation and measure peak resources during the transition.
