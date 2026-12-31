{"id": "case-youtube", "p": "system", "g": "Case studies", "title": "YouTube", "level": "Advanced", "tags": ["Resume a video upload without publishing an incomplete file", "Case studies"], "prerequisites": "Object storage, queues and byte ranges", "related": ["hld-http", "hld-outbox", "hld-cdn"], "sources": {"YouTube Data API · Resumable uploads": "https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol", "IETF · RFC8216": "https://www.rfc-editor.org/rfc/rfc8216.html", "AWS Lambda · Best practices": "https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html"}, "date": "2027-01-01"}

## Resume a video upload without publishing an incomplete file

A creator uploads a lecture from a train. A connection drops after the server receives a chunk but before the client sees the acknowledgement. Starting the whole transfer again wastes the creator's data. Assuming the last chunk failed can append duplicate bytes. The service needs to tell the uploader which prefix is durably stored.

The YouTube Data API documents a resumable upload protocol. This hypothetical architecture uses an analogous prefix-based contract to study ingestion, validation and publication. The endpoints and worker design are illustrative. Live streaming, recommendations and copyright review systems are outside scope. Require private drafts, resumable writes, a processing status page and playback only after a complete approved rendition exists.

```dot
"Large upload" -> "Application memory"
"Application memory" -> "Connection lost"
"Connection lost" -> "Restart entire file"
```

## Keep content transfer off the metadata path

An authenticated `POST /videos` records `video(id,owner,visibility,state)` and creates `upload(id,video,total,nextOffset,expires)`. The client sends ranges directly to a storage endpoint under a narrowly scoped upload grant. A range beginning at the durable offset appends once. An already accepted identical range returns current progress. A gap or inconsistent overlap is rejected. Persist the accepted offset only after the data it covers is recoverable.

After interruption the client queries the session and resumes from the first missing byte. Check expected size and content integrity, then commit the processing obligation alongside the finalized input reference. Transcoding workers write immutable segments under a versioned prefix. A publisher verifies required renditions and switches a manifest pointer atomically. `GET /videos/{id}` exposes draft status to its owner and a permitted playback descriptor to viewers. A failed transcode can retry without another upload.

```dot
"Client" -> "Create upload session"
"Client" -> "Object storage" [label="ranges"]
"Object storage" -> "Verify complete source"
"Verify complete source" -> "Transcode jobs"
"Transcode jobs" -> "Publish manifest"
"Publish manifest" -> "Viewer CDN"
```

## Worked example

Assume 600 new videos per minute averaging 240 MB. If arrivals and transfers sustain that rate, ingest averages 2.4 GB/s. A threefold burst needs 7.2 GB/s. One day of original files consumes about 207 TB before encoding. At 8 MB per chunk the average upload needs 30 successful range requests. Retries should retransmit a bounded chunk instead of 240 MB.

The fixture uses a temporary binary file and derives the accepted prefix from its length. It assumes a serialized writer for one session and no sparse writes. A real service needs durable conditional metadata, crash-safe chunk commits and a recovery procedure for partially written objects.

## Implementation

Save as `case-youtube.py` and run `python case-youtube.py` with Python 3.11 or newer.

```python
import os
from pathlib import Path
from tempfile import TemporaryDirectory

def accept(path, start, block, total):
    if start < 0 or not block or start + len(block) > total:
        raise ValueError("range")
    with path.open("r+b") as f:
        end = f.seek(0, 2)
        if start > end:
            raise ValueError("gap")
        if start < end:
            f.seek(start)
            if f.read(len(block)) != block:
                raise ValueError("conflicting range")
            return end
        f.write(block)
        f.flush()
        os.fsync(f.fileno())
        return f.tell()

with TemporaryDirectory() as folder:
    draft = Path(folder) / "incoming"
    draft.touch()
    source = b"abcdefghijkl"
    accept(draft, 0, source[:4], len(source))
    print("replayed", accept(draft, 0, source[:4], len(source)))
    for offset, block in [(8, b"ijkl"), (0, b"abcdX")]:
        try:
            accept(draft, offset, block, len(source))
        except ValueError as error:
            print(error)
    while draft.stat().st_size < len(source):
        start = draft.stat().st_size
        print("stored", accept(draft, start, source[start:start+4], len(source)))
    assert draft.read_bytes() == source
    ready = draft.with_name("verified")
    draft.replace(ready)
    print("ready for processing", ready.stat().st_size)
```

```text
replayed 4
gap
conflicting range
stored 8
stored 12
ready for processing 12
```

## Reading the result

The first reply is deliberately ignored. Retrying bytes zero through three reports four durable bytes. Starting at eight leaves a gap. A partially overlapping request also fails. The remaining two ranges reach twelve bytes and the verified source becomes eligible for processing. Each step reads or writes at most one chunk. The final full-file comparison is appropriate only for this tiny test.

Track abandoned upload bytes, retries by network class, processing delay and manifest errors. Reclaim expired drafts after a safe interval. Protect upload session URLs and validate ownership of status queries. Multipart uploads with independent numbered parts offer greater parallelism but need a verified parts manifest and explicit assembly.

## Interview questions

### Why can a timeout follow a successful write?

The response can be lost after storage commits. Query authoritative progress before choosing the next range.

### When should a viewer see a new upload?

Only after a valid playback version and its required policy checks are complete. Upload completion alone establishes that the source is present.

### What happens when a worker dies after creating only some segments?

Keep that version unreachable from the active manifest. Retry missing work under stable task IDs, validate the set and publish the completed version once.

## Revision

Make accepted progress queryable. Validate ranges and the complete source, then separate durable upload from processing and viewer publication.
