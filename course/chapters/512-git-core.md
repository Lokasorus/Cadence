{"id": "git-core", "p": "book", "g": "Computer architecture", "title": "Git and GitHub", "level": "Beginner", "tags": ["Understanding what a commit will contain", "Computer architecture"], "prerequisites": "Files and command-line programs", "related": ["lifecycle", "shell-core"], "sources": {"Git - What is Git?": "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F", "About Git - GitHub Docs": "https://docs.github.com/en/get-started/using-git/about-git"}, "date": "2026-12-31"}

## Understanding what a commit will contain

A teammate asks why a correction visible in an editor is absent from a commit. Git keeps a working tree, a staging area called the index and committed snapshots. Editing changes the working file. Staging captures its contents at that instant. An ordinary commit records the staged snapshot. A later unstaged edit remains outside that commit.

A branch is a movable reference to a commit. HEAD usually names the currently checked-out branch. Making a commit advances it while another branch can keep pointing to the previous snapshot. GitHub hosts repositories and provides collaboration features such as pull requests. A local commit can exist without any remote service.

Compare adjacent states deliberately. Plain git diff shows working-tree changes against the index. The cached diff shows staged changes against HEAD. Reviewing both can reveal which parts of a large edit will actually travel together.

```dot
"Editor · draft 3" -> "Index · draft 2" [label="earlier add"]
"Index · draft 2" -> "New commit · draft 2" [label="commit"]
"New commit · draft 2" -> "Previous commit · draft 1" [label="parent"]
"Feature branch" -> "New commit · draft 2"
```

## Worked example

Begin with a committed file containing one. Write two and stage it. Write three without staging again. HEAD still gives one, the index gives two and the working file gives three. After committing, HEAD gives two. The working tree still contains the unstaged third edit.

Install Git 2.28 or newer and make it available on PATH. Run from an ordinary terminal outside a Git hook. This example uses a fresh temporary repository and never configures a remote.

## Implementation

Save as `git-core.py` and run `python git-core.py` with Python 3.11 or newer.

```python
import subprocess
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as temp:
    path = Path(temp) / "note.txt"
    def git(*args):
        return subprocess.check_output(
            ["git","-c","user.name=Example","-c","user.email=demo@example.invalid",
             "-c","commit.gpgSign=false","-c","core.autocrlf=false",*args],
            cwd=temp, text=True).strip()

    git("init","-q","-b","study")
    path.write_text("one")
    git("add","note.txt")
    git("commit","-qm","First")
    path.write_text("two")
    git("add","note.txt")
    path.write_text("three")
    print(git("show","HEAD:note.txt"),git("show",":note.txt"),path.read_text())
    git("commit","-qm","Second")
    print(git("show","HEAD:note.txt"),path.read_text())
    assert git("show","HEAD:note.txt") == "two"
    assert path.read_text() == "three"
```

```text
one two three
two three
```

## Reading the result

The colon-prefixed path asks Git for the staged entry. Each add must process the file contents. Repository storage can reuse identical objects and compress related content, so total disk usage need not equal the sum of every full working tree. The temporary identity applies only to these commands. No user repository or hosting account is required.

## Interview questions

### Can one file have both staged and unstaged changes?

Yes. The index can differ from HEAD while the working file also differs from the index.

### Why might a colleague be unable to see a local commit?

It has not necessarily been published to a shared remote branch. Check the remote and branch being reviewed.

### How should two people keep a shared feature branch consistent?

Fetch current work, inspect divergence, integrate intentionally, run checks and publish without overwriting others' changes. Use reviews to examine both the diff and its behavior.

## Revision

Before committing, compare HEAD, index and working tree. Before collaboration, distinguish local branch history from the shared remote.
