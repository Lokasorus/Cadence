{"id": "hld-cicd", "p": "system", "g": "Production", "title": "CI/CD", "level": "Intermediate", "tags": ["Promote the artifact that actually passed the tests", "Production"], "prerequisites": "Version control, automated tests and deployment artifacts", "related": ["hld-docker", "hld-kubernetes"], "sources": {"GitHub Actions · Workflows": "https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows", "Google SRE Workbook · Canarying releases": "https://sre.google/workbook/canarying-releases/", "Docker · Build best practices": "https://docs.docker.com/build/building/best-practices/"}, "date": "2027-01-01"}

## Promote the artifact that actually passed the tests

A team runs tests against a feature branch on Tuesday and rebuilds it for production on Thursday. A dependency changed between builds. The same source revision now produces different bytes. When the deployment fails, the team knows the commit but cannot prove that the production artifact is the one it tested.

Continuous integration checks changes as developers integrate them into a shared codebase. Continuous delivery keeps a verified change ready to release, often behind an explicit approval. Continuous deployment automates release when the required checks pass. The distinction concerns how a candidate crosses a release boundary. A scheduled build alone provides no evidence that the deployed service still satisfies a user objective.

```dot
"Source revision" -> "Tuesday build"
"Tuesday build" -> "Tests pass"
"Source revision" -> "Thursday rebuild"
"Thursday rebuild" -> "Different deployment"
```

## Tie each decision to an immutable artifact

A source event creates `run(revision,workflow,inputVersions,status)`. Isolated workers build and run fast unit checks, then package a candidate once. Integration tests launch that artifact against disposable dependencies. Store `candidate(digest,revision,checks,provenance)` in protected storage. A digest identifies bytes. Trusted provenance and repository permissions establish who was allowed to publish them.

`POST /releases` identifies an approved digest and expected current environment version. A serialized deployment controller verifies the recorded gates, installs that digest and records a new release generation. `GET /releases/{id}` reports rollout progress and health. Hold production credentials away from untrusted build jobs. Distinguish a failed test from a failing test infrastructure, and avoid repeatedly rerunning an unreliable check until it passes by chance.

```dot
"Build once" -> "Immutable candidate"
"Immutable candidate" -> "Run isolated checks"
"Run isolated checks" -> "Record digest and result"
"Record digest and result" -> "Approved promotion"
"Approved promotion" -> "Observe and rollback"
```

## Worked example

Suppose peak arrival is 12 changes/minute and each requires four runner-minutes. Sustaining that rate consumes 48 continuously busy runner slots before queueing headroom. If each candidate is 80 MB, registry writes reach 16 MB/s at peak. At 100 builds per day and 14-day retention, raw candidates occupy 112 GB. Keep rollback artifacts beyond a short generic cleanup policy.

This executable local pipeline packages a tiny Python program into a ZIP application, runs it with a known input and promotes only verified bytes. An intentional arithmetic regression fails its check. A second failure occurs when bytes outside the verified bundle are offered to the promotion step. No external workflow or deployment is started.

## Implementation

Save as `hld-cicd.py` and run `python hld-cicd.py` with Python 3.11 or newer.

```python
import hashlib
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

approved = set()
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def build(path, expression):
    with zipfile.ZipFile(path, "w") as package:
        package.writestr("__main__.py", "import sys\nn=int(sys.argv[1])\nprint(" +
                         expression + ")\n")
    identity = digest(path)
    out = subprocess.check_output([sys.executable, str(path), "4"],
                                  text=True, timeout=4)
    if out.strip() == "8" and digest(path) == identity:
        approved.add(identity)
        return True
    return False

def promote(path, destination):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() not in approved:
        return False
    temporary = destination.with_suffix(".stage")
    temporary.write_bytes(data)
    temporary.replace(destination)
    return True

with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    good, bad, active = [root / name for name in ("a.pyz", "b.pyz", "active.pyz")]
    print("tests", build(good, "n*2"), build(bad, "n+2"))
    assert promote(good, active)
    original = digest(active)
    assert not promote(bad, active)
    good.write_bytes(b"unverified replacement")
    assert not promote(good, active)
    print("active unchanged", digest(active) == original)
```

```text
tests True False
active unchanged True
```

## Reading the result

The correct program produces eight. The regression produces six. Replacing the original path does not transfer its approval to the replacement. The active file retains its tested content. Hashing and copying require work proportional to artifact size. The program reads the entire small candidate into memory. Large builds should stream through an immutable registry and use protected persistent approval records.

Measure queue time, time to useful feedback, deployment frequency, rollback time and change failure rate. Restrict write permissions and retain auditable release decisions. A previous application version cannot automatically undo incompatible schema changes, so use staged migrations. A manual approval can complement automated tests for high-impact rollouts.

## Interview questions

### Why avoid deploying a mutable latest tag?

It can resolve to different bytes between approval and deployment. Resolve an immutable candidate identity and keep a record of what ran.

### Which checks should run first?

Prefer inexpensive, reliable checks that reject common failures early. Parallelize independent work and keep artifact-specific integration checks before promotion.

### What if two approved pipelines finish out of order?

Serialize changes per environment and compare the expected active generation. A stale job should require a fresh decision before replacing a newer release.

## Revision

Integrate frequently, package once and bind approvals to the exact candidate. Track what became active and whether users remained healthy.
