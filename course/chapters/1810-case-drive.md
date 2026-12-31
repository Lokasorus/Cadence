{"id": "case-drive", "p": "system", "g": "Case studies", "title": "Google Drive", "level": "Advanced", "tags": ["Publish immutable file versions behind a stable file ID", "Case studies"], "prerequisites": "Object storage, version checks and permission evaluation", "related": ["case-youtube", "hld-secure-api", "hld-cqrs"], "sources": {"Google Drive API · Upload file data": "https://developers.google.com/workspace/drive/api/guides/manage-uploads", "Google Docs API · Batch updates": "https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate"}, "date": "2027-01-01"}

## Publish immutable file versions behind a stable file ID

Two teaching assistants open the same assignment PDF. One uploads corrections while the other changes the title. A student has a link to the original file and expects it to keep working. Using the object's path as both identity and storage location makes renames expensive and allows a delayed upload to overwrite a newer version.

Google Drive documents several ways to upload file data. This hypothetical design concentrates on stable file identity, a revision history and current access checks. Resumable transport is covered by the YouTube case. Real-time text collaboration is a separate problem. Assume a single parent folder per file, binary contents and explicit per-file grants.

```dot
"Old path" -> "Mutable object"
"Rename" -> "Copy to another path"
"Delayed writer" -> "Overwrite old path"
"Shared link" -> "Missing or stale object"
```

## Make the metadata pointer the publication decision

`POST /files` creates `file(id,parent,name,metadataRevision,head)`. An upload stores immutable bytes in a private staging area. `POST /files/F/versions` validates edit rights, object ownership, expected content head and the operation ID. In one transaction insert `version(file,number,blob,size)` and advance the current pointer. An incomplete object must never become the current head. Clean up unreferenced staging objects after a safe retry interval.

A rename compares a metadata revision independently from the content head so a rename and a content edit can both succeed. Moving a file can also change inherited access and needs its own policy check. `GET /files/F` checks `grant(file,subject,permission)` and resolves the current version. A historical download needs current authorization too. Protect delivery grants with short lifetimes and account for their revocation delay.

Shard metadata by owner or workspace. A global file ID keeps links stable. Folder listings can be projections updated asynchronously, while direct reads of a freshly committed head use the metadata authority. Store objects separately so changing a title never copies large binaries.

```dot
"New bytes" -> "Immutable object"
"Immutable object" -> "Verify completed upload"
"Verify completed upload" -> "Conditional head update"
"Stable file link" -> "Check current grant"
"Check current grant" -> "Resolve published head"
"Conditional head update" -> "Resolve published head"
```

## Worked example

At 50 uploads/s of 8 MB the peak ingest is 400 MB/s. Ten million files with three independent 8 MB versions require 240 TB before redundancy. A 300-byte metadata record per version adds 9 GB. At 10,000 listings/s with 30 entries each, metadata indexing and pagination matter even when very few users download the files.

The example performs serialized edits on one local metadata object and a map of completed blobs. A stale content update fails, the title survives a successful content change and removing a grant prevents reading an older revision.

## Implementation

Save as `case-drive.py` and run `python case-drive.py` with Python 3.11 or newer.

```python
class File:
    def __init__(self):
        self.title = "Assignment"
        self.meta = 1
        self.versions = {1: "obj-a"}
        self.head = 1
        self.grants = {"TA": "edit", "student": "view"}
        self.operations = {}

    def rename(self, who, expected, name):
        if self.grants.get(who) != "edit" or expected != self.meta:
            return False
        self.title, self.meta = name, self.meta + 1
        return True

    def commit(self, who, expected, blob, operation, completed):
        if self.grants.get(who) != "edit" or blob not in completed:
            raise PermissionError
        key = who, operation
        if key in self.operations:
            previous, version = self.operations[key]
            if previous != (expected, blob):
                raise ValueError("different operation")
            return version
        if expected != self.head:
            raise ValueError("head changed")
        self.head += 1
        self.versions[self.head] = blob
        self.operations[key] = ((expected, blob), self.head)
        return self.head

    def read(self, who, version):
        if who not in self.grants:
            raise PermissionError
        return self.versions[version]

file = File()
completed = {"obj-b", "obj-c"}
assert file.rename("TA", 1, "Week 4")
for _ in range(2):
    assert file.commit("TA", 1, "obj-b", "op1", completed) == 2
try:
    file.commit("TA", 1, "obj-c", "op2", completed)
except ValueError as error:
    print(error)
print(file.title, file.read("student", file.head))
del file.grants["student"]
try:
    file.read("student", 1)
except PermissionError:
    print("history restricted")
```

```text
head changed
Week 4 obj-b
history restricted
```

## Reading the result

The retry resolves its recorded result even though the head has advanced. The independent writer still expecting version one receives a conflict. Metadata operations use expected constant-time map lookups here. History and receipts grow with committed writes. Production uses atomic conditional writes and binds completed upload references to their creator and target.

Monitor stale-head conflicts, orphan bytes, permission propagation and listing delay. A checkout lock can reduce conflicts for expensive binary edits at the cost of offline flexibility. Deduplication within an authorized storage domain can reduce bytes but needs correct reference counting before deletion.

## Interview questions

### Why keep identity separate from path?

A move changes a relationship. Existing references, grants and revision history can continue to address the same file without rewriting the object.

### What if metadata commit fails after the upload?

Keep the object unreachable, retry publication under the same operation or reclaim it after proving no active reference or retry still needs it.

### Can two concurrent binary revisions be merged automatically?

Generic byte merging rarely preserves format semantics. Retain the losing version for explicit reconciliation or provide format-specific merge logic.

## Revision

Publish complete immutable objects through a guarded pointer. Preserve stable file IDs and enforce current grants on every revision.
