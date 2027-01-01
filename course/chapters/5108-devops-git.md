{"id": "devops-git", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Git branches merge and rebase", "level": "Intermediate", "tags": ["Integrate two changes without losing their history", "Systems for developers"], "prerequisites": "Files and terminal commands", "related": ["devops-shell", "devops-processes"], "sources": {"Git - git Documentation": "https://git-scm.com/docs/git", "Git - git-branch Documentation": "https://git-scm.com/docs/git-branch", "Git - git-merge Documentation": "https://git-scm.com/docs/git-merge", "Git - git-rebase Documentation": "https://git-scm.com/docs/git-rebase"}, "date": "2027-01-01"}

## Integrate two changes without losing their history

A teammate commits a readiness endpoint on main while you add a task filter on a feature branch. Both local folders look correct. The release needs both changes and a reviewable account of how they were combined. Copying files by hand loses the relationship between the tested snapshots.

A Git commit names a tree of files and records metadata and parent identifiers. A branch is a movable name for a commit. HEAD usually identifies the current branch. Editing files changes the working tree. Adding selected content to the index chooses the snapshot for the next commit. Committing advances the current branch while the previous objects remain available through their history.

## Two ways to combine the work

When branches diverge, a merge can record both tips as parents. Each original commit stays identifiable. Rebasing instead replays the feature change on a different base. Even if the resulting file content is identical, the new parent changes the commit identity. A collaborator who already based work on the old tip would have to reconcile two histories.

Read the diagram from the initial snapshot. The dashed arrow means the change was replayed. The solid arrows indicate ancestry from parent to child. Compare the two resulting trees separately from their commit identifiers.

```dot
"Base" -> "Health"
"Base" -> "Filter"
"Filter" -> "Merge"
"Health" -> "Merge"
"Health" -> "Filter replay"
"Filter" -> "Filter replay" [style=dashed,label="same patch"]
```

## Worked example

Call the initial commit B. The feature adds filter.txt in F and main adds health.txt in H. The merge M has parents H and F. A second private branch starts at F and rebases onto H. Its new tip R has only H as its parent. Both M and R contain base.txt, filter.txt and health.txt. H is an ancestor of both results. F remains an ancestor of M.

Install Git 2.46 on PATH. This lab uses a fresh temporary repository with a synthetic author and local options. It performs no network operations and leaves your current branch alone.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

with TemporaryDirectory() as root:
    def git(*args):
        return subprocess.check_output([
            "git", "-c", "user.name=Lab", "-c", "user.email=lab@example.invalid",
            "-c", "commit.gpgSign=false", "-c", "core.autocrlf=false",
            *args], cwd=root, text=True, stderr=subprocess.PIPE, timeout=10).strip()

    def save(name):
        path = Path(root, name + ".txt")
        path.write_bytes((name + "\n").encode())
        git("add", path.name)
        git("commit", "-qm", name)
        return git("rev-parse", "HEAD")

    git("init", "-q", "-b", "main")
    save("base")
    git("switch", "-qc", "feature")
    original = save("filter")
    git("branch", "private", original)
    git("switch", "-q", "main")
    health = save("health")
    git("switch", "-qc", "combined")
    git("merge", "-q", "--no-edit", "feature")
    assert git("show", "-s", "--format=%P").split() == [health, original]
    print("merge parents", 2)
    git("switch", "-q", "private")
    git("rebase", "-q", "main")
    assert git("show", "-s", "--format=%P") == health
    assert git("rev-parse", "HEAD") != original
    assert git("rev-parse", "feature") == original
    assert git("diff", "combined", "private") == ""
    print("replay parents", 1)
    print(git("ls-tree", "--name-only", "HEAD"))
```

```text
merge parents 2
replay parents 1
base.txt
filter.txt
health.txt
```

## Reading the result

The empty diff checks final content. The parent assertions explain why the histories differ. If main had remained at B, a fast-forward could simply move its name to F. No merge commit is required in that case.

For overlapping edits Git can stop with unmerged paths. Inspect `git status`, resolve the intended behavior, stage the files and run the tests before continuing. In a practice repository use `git rebase --abort` or `git merge --abort` to abandon the corresponding operation. Start from clean, saved work so unrelated edits remain separate.

## Interview questions

### What exactly does switching a branch change?

It selects a different tip and updates the working tree and index where possible. Conflicting unsaved edits can prevent a switch. Save them deliberately first.

### Can matching builds establish identical commit ancestry?

Two histories can produce the same tree. Inspect parent IDs if ancestry matters. Build metadata that embeds a commit ID may still produce different bytes.

### Would you rebase a branch used by several developers?

Prefer a merge when others depend on published identities. For an unpublished topic, replaying onto the current base may simplify review. In either case rerun integration tests on the combined result.

## Revision

Compare snapshots and parent links independently. Preserve shared history. Review conflict resolutions as code changes.
