{"id": "devops-gitops", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "GitOps reconciliation", "level": "Intermediate", "tags": ["Why a manual replica change keeps disappearing", "Continuous delivery and infrastructure"], "prerequisites": "Git history and declarative workloads", "related": ["devops-git", "devops-desired-state", "devops-drift"], "sources": {"Home | OpenGitOps": "https://opengitops.dev/", "Automated Sync Policy - Argo CD - Declarative GitOps CD for Kubernetes": "https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/", "Controllers | Kubernetes": "https://kubernetes.io/docs/concepts/architecture/controller/"}, "date": "2027-01-01"}

## Why a manual replica change keeps disappearing

During an exercise an operator reduces the planner's replica count to one. A minute later the cluster shows three again. Deployment history indicates no new release. A reconciliation process has compared the observed count with an approved configuration and restored it. To make the change last, identify which system owns the field.

GitOps describes desired state declaratively, records it in versioned history and has an agent obtain and reconcile that state. A deployment agent can continuously check for differences between the approved revision and the environment. Reconciliation policies differ. An installation might report drift only, require an explicit sync or automatically repair a changed field. Learn which mode is enabled before treating an observed correction as a mystery.

## Converge without unnecessary writes

The local controller uses a disposable Git repository. It reads a JSON file directly from the current commit, validates its shape and compares it with an observed dictionary. For this example the controller owns exactly the replicas field. The status field belongs to another system and must survive reconciliation. A second pass over an unchanged object should take no action.

The arrows highlight the difference between a committed specification and an edit still in the working tree. Uncommitted text is invisible to this reader. A failing validation must leave the last accepted value in effect. The lab never contacts a cluster or creates a remote repository.

```dot
"Committed intent" -> "Validate count"
"Manual change" -> "Observed count"
"Validate count" -> "Compare"
"Observed count" -> "Compare"
"Compare" -> "No write" [label="equal"]
"Compare" -> "Restore owned field" [label="different"]
```

## Worked example

Begin with a commit requesting three replicas and a fixture showing one ready instance. The first synchronization changes desired replicas to three. The observed ready count remains one until some workload controller changes it. A second synchronization performs no write.

Edit the working file to two. Simulate a manual reduction to one and run the controller again. It restores three from HEAD. Commit the two-replica target and synchronize. This time two becomes the intended count. Finally commit an invalid zero and verify that validation protects the previously accepted setting.

Use Git 2.46 on PATH. No user repository settings or existing working tree are modified.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import json, subprocess, tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as d:
    def git(*args):
        return subprocess.check_output(["git","-c","user.name=Lab",
            "-c","user.email=lab@example.invalid","-c","commit.gpgSign=false",*args],
            cwd=d,text=True,stderr=subprocess.PIPE,timeout=8).strip()
    git("init","-q","-b","main")
    path = Path(d,"planner.json")
    def edit(count):
        path.write_text(json.dumps({"replicas":count}))
    def record():
        git("add","planner.json")
        git("commit","-qm","planner scale")
    live = {"replicas":1,"ready":1}
    def reconcile():
        revision = git("rev-parse","HEAD")
        doc = json.loads(git("show",revision+":planner.json"))
        n = doc.get("replicas")
        if set(doc) != {"replicas"} or type(n) is not int or not 1 <= n <= 5:
            raise ValueError("invalid intent")
        if live["replicas"] == n:
            return False
        live["replicas"] = n
        return True

    edit(3)
    record()
    assert reconcile() and not reconcile()
    print("converged",live)
    edit(2)
    live["replicas"] = 1
    assert reconcile() and live["replicas"] == 3
    record()
    assert reconcile() and live["replicas"] == 2
    print("new commit",live)
    edit(0)
    record()
    try:
        reconcile()
    except ValueError:
        assert live == {"replicas":2,"ready":1}
        print("invalid target rejected")
    else:
        raise AssertionError("invalid commit accepted")
```

```text
converged {'replicas': 3, 'ready': 1}
new commit {'replicas': 2, 'ready': 1}
invalid target rejected
```

## Reading the result

Reading the file by resolved revision prevents a branch move from changing the selected input halfway through a pass. The example uses real Git objects but a simulated target. A production reconciler needs access controls, concurrency handling, retries, failure visibility and a documented response to deletions. Removing a file from source should not imply unreviewed destruction of persistent data.

If another controller owns replica counts, omit that field or configure explicit ownership and reconciliation behavior. Otherwise automatic scaling and reconciliation can repeatedly overwrite one another. During an incident coordinate temporary suspension or a reviewed emergency change and restore normal policy afterward.

## Interview questions

### Does synchronized mean healthy?

A target can match the requested specification while its Pods are unready. Track synchronization and health separately.

### Why ignore an uncommitted edit?

The agreed source here is a versioned commit. An agent reading an arbitrary workspace could pick up incomplete changes. Resolve a reviewed immutable revision first.

### How do you roll back a faulty desired state?

Restore the prior compatible intent through a reviewed commit and verify reconciliation and user behavior. If the new revision changed stored data, evaluate compatibility before assuming a source rollback is enough.

## Revision

Identify the authoritative revision and owned fields. Validate before writing. Require convergence on repeat. Observe health separately from synchronization.
