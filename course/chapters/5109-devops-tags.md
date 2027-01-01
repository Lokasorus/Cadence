{"id": "devops-tags", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Release tags and versioning", "level": "Intermediate", "tags": ["Identify exactly which interface shipped", "Systems for developers"], "prerequisites": "Git commits and public APIs", "related": ["devops-git", "mern-openapi"], "sources": {"Git - git-tag Documentation": "https://git-scm.com/docs/git-tag", "Semantic Versioning 2.0.0 | Semantic Versioning": "https://semver.org/", "Git - git Documentation": "https://git-scm.com/docs/git"}, "date": "2027-01-01"}

## Identify exactly which interface shipped

The planner team adds an optional due date. A week later a hotfix is cut from main after a second, incompatible edit has already landed. Calling both builds latest gives support no way to identify the behavior a learner saw. A release needs a documented compatibility promise and a durable link to the tested source.

Define the public contract first. Here clients tolerate extra response fields, send titles without a due date and expect an existing endpoint to remain available. Under Semantic Versioning after version one, a compatible fix increments the patch component, a compatible addition increments minor and resets patch, and an incompatible change increments major and resets both lower components. Use integer components. Lexical ordering would put 1.10.0 before 1.9.0.

## Connect a name to an object

An annotated Git tag creates an object with a message, a tagger and a reference to the target. The conventional v prefix belongs to the Git name. The version itself is the numeric triplet in this lab. Resolve the tag to its commit explicitly. A branch can move while the release tag continues to identify the previous snapshot.

The diagram records a second link between source and the actual distributed file. Rebuilding the same commit with changed dependencies or a different compiler can change the bytes. Record an artifact digest as well as the source revision. A digest identifies content. A trusted release process establishes who approved it.

```dot
"Contract 1.9.4" -> "Optional field" [label="compatible"]
"Optional field" -> "v1.10.0" [label="annotate"]
"v1.10.0" -> "Tested commit"
"Tested commit" -> "Built bytes"
"Built bytes" -> "Release digest"
"Tested commit" -> "Later main" [label="new change"]
```

## Worked example

Start at 1.9.4. A fixed error message with stable behavior gives 1.9.5. Adding the optional field gives 1.10.0. Requiring that field for every request would instead give 2.0.0. Tag the compatible addition and advance main by one commit. Verify that extracting the tagged example reproduces its recorded digest even though the current file differs.

Use Git 2.46. The temporary repository stores a tiny interface description as its release artifact so the byte comparison is fully reproducible.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import hashlib, subprocess, tempfile
from pathlib import Path

def bump(version, change):
    a, b, c = version
    return {"fix": (a,b,c+1), "add": (a,b+1,0),
            "break": (a+1,0,0)}[change]

start = (1,9,4)
for kind in ("fix","add","break"):
    print(kind, ".".join(map(str,bump(start,kind))))
assert bump(start,"add") > (1,9,99)
with tempfile.TemporaryDirectory() as d:
    def git(*args):
        return subprocess.check_output(["git","-c","user.name=Lab",
            "-c","user.email=lab@example.invalid","-c","core.autocrlf=false",
            "-c","commit.gpgSign=false","-c","tag.gpgSign=false",*args],
            cwd=d, timeout=10, stderr=subprocess.PIPE)

    git("init","-q","-b","main")
    p = Path(d,"contract.txt")
    p.write_bytes(b"title, due optional\n")
    git("add",p.name)
    git("commit","-qm","optional due")
    source = git("rev-parse","HEAD")
    digest = hashlib.sha256(p.read_bytes()).digest()
    tag = "v1.10.0"
    git("tag","-a",tag,"-m","Clients may omit due")
    p.write_bytes(b"title, due required\n")
    git("commit","-qam","require due")
    assert git("cat-file","-t",tag).strip() == b"tag"
    assert git("rev-parse",tag+"^{commit}") == source
    assert git("rev-parse","HEAD") != source
    assert hashlib.sha256(git("show",tag+":contract.txt")).digest() == digest
    assert hashlib.sha256(p.read_bytes()).digest() != digest
    print("tagged contract verified after main advanced")
```

```text
fix 1.9.5
add 1.10.0
break 2.0.0
tagged contract verified after main advanced
```

## Reading the result

The version function is limited to already validated stable triplets. A release candidate such as 1.10.0-rc.1 precedes the corresponding stable version. Use a SemVer-aware parser for broader input. A real hotfix should branch from the verified release, include a regression test and receive a new release identity. Avoid moving a name already consumed by clients.

The example cleans up its repository automatically. No signing or registry publication is performed. Real teams can protect tag creation, verify signatures and retain the exact release artifact for rollback.

## Interview questions

### Does a new response property always mean minor?

Only when existing clients tolerate it. Strict decoders can reject additional keys. Test supported client contracts before classifying the change.

### Why does an annotated tag ID differ from the commit ID?

The annotation is a distinct object with its own metadata. Dereference it to compare commits. A lightweight tag points directly at its target.

### Two releases have the same source but different artifact digests. What next?

Compare pinned inputs, timestamps and build configuration. Retain the known approved bytes while investigating. Promote one verified artifact across environments to avoid rebuilding during a release.

## Revision

Define compatibility first. Increment the correct integer. Resolve the tag to source and verify the distributed bytes independently.
