{"id": "case-dropbox", "p": "system", "g": "Case studies", "title": "Dropbox", "level": "Advanced", "tags": ["Reconcile a disconnected laptop with a changing cloud folder", "Case studies"], "prerequisites": "Versioned storage, filesystem changes and reconciliation", "related": ["case-drive", "hld-vector", "hld-conflicts"], "sources": {"Dropbox · Rewriting the heart of our sync engine": "https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine", "Google Drive API · Upload file data": "https://developers.google.com/workspace/drive/api/guides/manage-uploads"}, "date": "2027-01-01"}

## Reconcile a disconnected laptop with a changing cloud folder

A laptop edits a report while offline. A desktop independently edits the same file and synchronizes first. When the laptop reconnects it sees a remote revision and a local file with different bytes. Comparing modification dates chooses a winner according to two clocks that may disagree. Comparing current contents alone reveals a difference without telling us which side changed.

Dropbox has described the engineering of its sync engine. This hypothetical case uses a common ancestor and a three-way decision to explain offline recovery. It focuses on one binary file, conflict preservation and restart safety. Directory moves, case normalization, sparse downloads and platform-specific filesystem behavior require additional rules.

```dot
"Offline edit" -> "Compare timestamps"
"Desktop edit" -> "Compare timestamps"
"Compare timestamps" -> "Overwrite older clock"
"Overwrite older clock" -> "Work lost"
```

## Record what the device has actually synchronized

Keep `local(fileId,path,baseVersion,baseContent,pending)` in a durable local index. A watcher marks candidates for rescan. It may coalesce events or miss changes during downtime. Periodic reconciliation compares local state with a reliable remote change feed. `GET /changes?after=cursor` reports ordered revisions including deletions. Advance the local cursor only after the resulting operations are safely recorded. If the cursor expires, reconcile against a new snapshot.

Compare local content, the last synchronized ancestor and remote content. If only local changed, upload with `PUT /files/F` conditional on the remote revision. If only remote changed, download to a temporary file, verify it and replace the original only after checking it has not changed locally. When both changed to different results, preserve both or ask for a merge. A deletion is a meaningful revision. A missing local disk should not automatically become a folder-wide deletion.

Chunk manifests can avoid retransmitting unchanged blocks. Keep object access scoped to the account and do not expose cross-user content existence. A change-feed notification only prompts a pull. The durable cursor is what repairs missed notifications.

```dot
"Last shared base" -> "Three-way comparison"
"Local scan" -> "Three-way comparison"
"Remote changes" -> "Three-way comparison"
"Three-way comparison" -> "One side changed"
"Three-way comparison" -> "Keep both edits"
"One side changed" -> "Conditional transfer"
```

## Worked example

Assume 100,000 clients reconnect over 100 seconds, creating 1,000 change-feed requests/s before retries. At 20 KB per response this consumes 20 MB/s. With 100,000 files and 240 bytes per local index entry one client needs roughly 24 MB of metadata. A 64 MB file split into sixteen 4 MB blocks can transfer 4 MB for a single aligned block replacement. Inserting bytes at the beginning can shift every fixed boundary.

The local program uses byte strings as small content identities. It writes a stable conflict copy before replacing a working file, then repeats the interrupted step to verify it does not create a second copy.

## Implementation

Save as `case-dropbox.py` and run `python case-dropbox.py` with Python 3.11 or newer.

```python
from pathlib import Path
from tempfile import TemporaryDirectory

def plan(base, local, remote):
    if local == remote:
        return "agree"
    if local == base:
        return "download" if remote is not None else "delete local"
    if remote == base:
        return "upload" if local is not None else "delete remote"
    return "conflict"

def preserve(path, expected, remote, operation, interrupt=False):
    copy = path.with_name(path.name + "." + operation)
    if path.read_bytes() != expected:
        raise ValueError("local changed")
    if copy.exists():
        if copy.read_bytes() != expected:
            raise ValueError("different conflict")
    else:
        with copy.open("xb") as out:
            out.write(expected)
    if interrupt:
        return
    staging = path.with_suffix(".incoming")
    staging.write_bytes(remote)
    staging.replace(path)

base, local, remote = b"v1", b"laptop", b"desktop"
assert plan(base, base, remote) == "download"
assert plan(base, local, base) == "upload"
print(plan(base, local, remote), plan(base, local, None))
with TemporaryDirectory() as folder:
    path = Path(folder) / "report"
    path.write_bytes(local)
    preserve(path, local, remote, "op7", True)
    preserve(path, local, remote, "op7")
    assert path.read_bytes() == remote
    assert (path.parent / "report.op7").read_bytes() == local
    print(sorted(p.name for p in path.parent.iterdir()))
```

```text
conflict conflict
['report', 'report.op7']
```

## Reading the result

The local edit conflicts with both a distinct remote edit and a remote deletion. The repeated operation uses the same preserved filename. The fixture assumes exclusive access to its temporary directory. Real implementations need guarded file replacement, durable staging, a recovery journal and protection against simultaneous editor changes. Comparing full files costs linear work in bytes. An incremental scan can reduce that cost for stable files.

Observe conflict frequency, pending age, rescans and bytes transferred per changed byte. Back off on unavailable remote storage and show unresolved conflicts to the owner. An online-only editor avoids much offline state but cannot preserve the same disconnected workflow.

## Interview questions

### Why keep a common ancestor?

Two different current versions do not identify who changed the file. The ancestor separates one-sided edits from true divergence.

### What if a remote notification is lost?

Resume the durable change feed from the last applied cursor. Reconcile a full snapshot when the server no longer retains that history.

### How can a sync client avoid deleting a user's offline edits when storage disappears?

Distinguish an unavailable mount or incomplete scan from explicit deletions. Pause mass changes and require evidence of a complete local view before propagating removals.

## Revision

Compare three states and preserve unresolved edits. Record progress only after durable local work and make every recovery action safe to repeat.
