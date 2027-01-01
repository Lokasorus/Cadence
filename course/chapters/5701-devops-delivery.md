{"id": "devops-delivery", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Delivery versus deployment", "level": "Beginner", "tags": ["Decide what a green pipeline authorizes", "Continuous delivery and infrastructure"], "prerequisites": "Workflow jobs and artifact identity", "related": ["devops-pipeline", "devops-reproducible"], "sources": {"Continuous Delivery": "https://martinfowler.com/bliki/ContinuousDelivery.html", "Google SRE: Role of Release Engineer and Best Practices": "https://sre.google/sre-book/release-engineering/", "Deployments and environments - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments"}, "date": "2027-01-01"}

## Decide what a green pipeline authorizes

The planner team merges a keyboard navigation fix at noon. Tests pass, a package is built and the staging environment shows the expected behavior. Support wants to coordinate its announcement with a later release window. A new engineer asks whether a green result already changed the software learners use. The answer depends on what the final stage is authorized to do.

Continuous integration checks changes against a shared codebase. Continuous delivery keeps a tested change in a releasable condition and can leave the final release decision to a person. Continuous deployment automatically moves qualifying changes into production. Both approaches can have extensive checks, staged exposure and rollback. Separate installing a version from exposing a feature. A feature switch might keep a new code path hidden after the package is installed.

## Define the transition

A candidate in this exercise has identified bytes, a passing test outcome, staging evidence and a recovery rehearsal. Only a candidate meeting all four requirements may advance. The manual delivery policy then waits for approval tied to that candidate. The automatic policy uses the exact same technical prerequisites and has no separate human action.

Read the diagram from the common checks. The branch changes when the final decision occurs. Neither policy permits an unknown package to proceed because a previous build happened to pass. The executable uses a local directory to represent an installation. It cannot contact any deployment target.

```dot
"Change" -> "CI checks"
"CI checks" -> "Stage exact build"
"Stage exact build" -> "Recovery check"
"Recovery check" -> "Await approval" [label="delivery"]
"Recovery check" -> "Local install" [label="automatic"]
"Await approval" -> "Local install" [label="approved digest"]
```

## Worked example

The active fixture starts at version one. Build version two and compute its content identifier. The delivery decision sees all evidence but no approval, so the active file remains unchanged. Supply approval for version one and observe the same result. Approval for version two permits switching the file. The automatic path may install version three without a person only after its recovery test passes.

Finally substitute different bytes after recording evidence. A previously green build cannot authorize those altered bytes. Verify the active file still contains the last accepted release. Temporary files disappear when the exercise ends.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from dataclasses import dataclass, replace
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

def identity(data):
    return sha256(data).hexdigest()

@dataclass(frozen=True)
class Evidence:
    artifact: str
    tests: bool
    staged: bool
    recovered: bool

def decide(path, data, facts, mode, approval=None):
    if mode not in ("delivery","automatic"):
        raise ValueError("unknown policy")
    if identity(data) != facts.artifact:
        return "changed artifact"
    if not (facts.tests and facts.staged and facts.recovered):
        return "blocked"
    if mode == "delivery" and approval != facts.artifact:
        return "waiting"
    candidate = path.with_suffix(".next")
    candidate.write_bytes(data)
    candidate.replace(path)
    return "installed"

with TemporaryDirectory() as d:
    active = Path(d,"active")
    active.write_bytes(b"v1")
    v2 = Evidence(identity(b"v2"),True,True,True)
    for token in [None,identity(b"v1")]:
        assert decide(active,b"v2",v2,"delivery",token) == "waiting"
        assert active.read_bytes() == b"v1"
    print("awaiting approval for v2")
    assert decide(active,b"v2",v2,"delivery",v2.artifact) == "installed"
    v3 = replace(v2,artifact=identity(b"v3"),recovered=False)
    assert decide(active,b"v3",v3,"automatic") == "blocked"
    assert active.read_bytes() == b"v2"
    print("recovery check blocked v3")
    v3 = replace(v3,recovered=True)
    assert decide(active,b"v3",v3,"automatic") == "installed"
    assert decide(active,b"other",v3,"automatic") == "changed artifact"
    print("active",active.read_text())
```

```text
awaiting approval for v2
recovery check blocked v3
active v3
```

## Reading the result

The file replacement is a local stand-in for one deployment action. The evidence and approval values are fixtures. Real approvals need authenticated reviewers and a protected record of what they reviewed. A digest alone supplies no authorization. An installation across many hosts also needs coordination and post-change verification.

A manual gate can help coordinate a release, but a long queue of approved changes can grow into a risky batch. Measure time spent waiting separately from time spent running tests. Automate repeatable evidence collection even if the final decision remains manual.

## Interview questions

### Can a continuously delivered application go a week without a release?

Yes, if a qualified package remains available for an intentional release decision. Recheck time-sensitive evidence before using an older candidate.

### Why require recovery evidence before automatic promotion?

A successful startup does not establish that a previous version can safely resume. A migration may change the data a rollback would need.

### How would you move from delivery to automatic deployment?

Start with reversible, low-impact changes. Require stable tests, observable user outcomes and bounded rollback criteria. Keep separate review for exceptional changes whose effects are difficult to undo.

## Revision

Separate integration, readiness, installation and exposure. Tie every decision to the tested artifact. Keep automatic promotion conditional on explicit evidence.
