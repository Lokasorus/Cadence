{"id": "devops-registry", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Artifact registries and immutable versions", "level": "Intermediate", "tags": ["Recover the exact image after a tag moves", "Continuous delivery and infrastructure"], "prerequisites": "Docker images, tags and JSON", "related": ["devops-ci-image", "devops-promotion"], "sources": {"image-spec/descriptor.md at main · opencontainers/image-spec · GitHub": "https://github.com/opencontainers/image-spec/blob/main/descriptor.md", "Image digests | Docker Docs": "https://docs.docker.com/dhi/core-concepts/digests/", "docker container run | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/run/"}, "date": "2027-01-01"}

## Recover the exact image after a tag moves

Support reports an error in the planner's stable release. Two machines both say they ran planner:stable, but one downloaded it yesterday and another today. A tag is a convenient name. Unless an immutability policy prevents reassignment, the registry can associate that name with different content over time. Capture the selected content identity at the moment of promotion.

A container registry stores manifests and blobs. A manifest describes image components. An image index can refer to several platform-specific manifests. An OCI descriptor includes a media type, size and a digest identifying a byte sequence. A digest reference lets the client request a particular object. For a multi-platform release record the index and the selected platform details when diagnosing different machines.

## Preserve the decision

Resolve the human-friendly name once, verify the returned content against the expected descriptor and retain the chosen identifier alongside the source revision, platform and test outcome. Use that immutable reference when promoting the candidate. Repeating the tag lookup later may return something different. A registry retention rule must keep the referenced object available through the rollback period.

The diagram shows the same stable tag at two moments. A rollback follows the stored descriptor directly. The small filesystem fixture exercises content identity and retention using JSON report artifacts. It deliberately omits authentication, transport and the full OCI image format.

```dot
"stable yesterday" -> "Object A"
"stable today" -> "Object B"
"Release record" -> "Object A" [label="digest"]
"Object A" -> "Restore verified bytes"
"Object B" -> "New candidate"
```

## Worked example

Publish a synthetic planner report for revision one. Save its descriptor. Publish revision two and move the stable alias to it. Resolving the alias now returns revision two. Reading the saved descriptor still returns one. Replace the first object's content with an equally long string representing revision three. A size-only comparison would pass. A verified fetch must reject the mismatch.

The example creates a temporary object directory and retains the tag mapping only for the process lifetime. The stored media type identifies JSON. The naming mirrors the idea of a content store and the test requires no external registry.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import hashlib, json, tempfile
from pathlib import Path

def identity(data):
    return "sha256:"+hashlib.sha256(data).hexdigest()

with tempfile.TemporaryDirectory() as folder:
    tags = {}
    def location(desc):
        return Path(folder,desc["digest"].split(":")[1])
    def publish(tag,revision):
        blob = json.dumps({"revision":revision},separators=(",",":")).encode()
        desc = dict(mediaType="application/json",size=len(blob),digest=identity(blob))
        location(desc).write_bytes(blob)
        tags[tag] = desc
        return desc.copy()
    def read(desc):
        data = location(desc).read_bytes()
        if len(data) != desc["size"] or identity(data) != desc["digest"]:
            raise ValueError("artifact mismatch")
        if desc["mediaType"] != "application/json":
            raise ValueError("wrong type")
        return json.loads(data)["revision"]

    saved = publish("stable",1)
    publish("stable",2)
    assert read(tags["stable"]) == 2 and read(saved) == 1
    print("tag",read(tags["stable"]),"saved",read(saved))
    damaged = b'{"revision":3}'
    assert len(damaged) == saved["size"]
    location(saved).write_bytes(damaged)
    try:
        read(saved)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("unexpected substitution")
    location(saved).unlink()
    try:
        read(saved)
    except FileNotFoundError:
        print("rollback object missing")
```

```text
tag 2 saved 1
artifact mismatch
rollback object missing
```

## Reading the result

The final case removes the synthetic object. Knowing its digest identifies the desired bytes even when the store cannot serve them. A recovery plan needs both identity and retention. Test retrieval and startup of an earlier version in a disposable environment before counting it as a rollback option.

For the course's Node base image an optional registry inspection is `docker buildx imagetools inspect node:26.7.0-bookworm-slim`. Compare the index digest and platform entries. A future tag may resolve differently. Record the actual result for the environment under test. No registry upload is needed.

## Interview questions

### Why include size if the digest is checked?

Size provides a cheap completeness check and helps bound transfer expectations. Equal length cannot prove identity, as the example shows.

### Can two hosts share an index digest and execute different files?

Yes. Different platforms can select different child manifests. Verify the platform-specific artifact and its test coverage.

### Does a digest establish that a release is authorized?

It identifies content relative to a trusted expected value. Verify provenance, review and policy separately. If the expected descriptor itself has no trustworthy source, equality is insufficient.

## Revision

Resolve tags once for a decision. Record type, size, digest and platform. Retain rollback artifacts and verify retrieval independently of approval.
