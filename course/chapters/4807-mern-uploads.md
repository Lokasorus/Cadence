{"id": "mern-uploads", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Upload limits and object storage", "level": "Advanced", "tags": ["Reject oversized attachments before storing them", "Identity and production backend"], "prerequisites": "Request middleware, buffers and workspace scope", "related": ["mern-streams", "mern-authorization"], "sources": {"File Upload - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html", "multer middleware · Express.js": "https://expressjs.com/en/resources/middleware/multer.html", "Amazon S3 objects overview - Amazon Simple Storage Service": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingObjects.html"}, "date": "2027-01-01", "project": true}

## Reject oversized attachments before storing them

A planner allows a learner to attach a short plain-text reference to a note. A whole-file memory upload looks simple until several people upload large files at once. An unlimited parser can allocate memory before the application handler ever checks the length. Put bounds in the parser itself and keep the accepted format narrow.

A multipart request contains separate parts with field names and optional filenames and media types. Multer parses those parts for an Express route. The object store interface in this lesson is an in-memory map from generated keys to byte buffers. A metadata record connects the key to its owner and byte count. The original filename is neither a trusted storage address nor proof of file type.

## Apply independent limits

Accept one file under field note and no extra form fields. Limit its size to 1024 bytes at the parser. Require an explicit plain-text media type and decode with a fatal UTF-8 decoder so malformed byte sequences cannot silently become replacement characters. This is a restricted text-only policy. It does not establish that arbitrary documents or images are safe. The diagram shows why rejected inputs leave the object map unchanged.

```dot
"Multipart request" -> "Bounded parser" [label="one note"]
"Bounded parser" -> "413" [label="too large"]
"Bounded parser" -> "Text check" [label="bytes"]
"Text check" -> "Reject" [label="empty or malformed"]
"Text check" -> "Private object" [label="generated key"]
"Private object" -> "Metadata" [label="owner and size"]
```

## Worked example

Upload the text Grid. Its four ASCII characters occupy four bytes. The response exposes a generated ID and the count. An empty file and a malformed UTF-8 byte fail validation. A binary media type fails the format rule. A 1025-byte buffer exceeds the cap and receives 413. The one accepted object remains retrievable through its stored key, and none of the rejected cases increments the object count.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-uploads`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
objects 1 bytes 4
```

## Reading the result

Multer reports the size failure through its error path before the ordinary route runs. A declared media type alone would have admitted the invalid byte fixture. Text should also be rendered as text when viewed later. The synthetic workspace is fixed. A real handler checks authenticated scope before allocating the upload and again when serving or deleting the object.

The map simulates object storage. It provides no durability or cloud access control. Large attachments require streaming limits, private storage policies and a way to remove orphaned objects if the metadata write fails. A per-request limit still allows many concurrent allocations, so bound concurrency and per-owner storage as well.

## Interview questions

### Why generate a key instead of storing under the original name?

Two learners can choose the same filename. A server-generated key avoids name collisions and separates display metadata from storage layout. Preserve a sanitized name only if users need it.

### Can one kilobyte be measured by counting characters?

UTF-8 characters vary in encoded length. Limit actual bytes and test multibyte content. A subsequent character-count rule can serve a different product need.

### How would you recover from an object upload followed by a failed database write?

Mark pending uploads, delete unreferenced objects on failure and reconcile leftovers with a scheduled cleanup. Make cleanup idempotent because delivery and retry order can vary.

## Revision

Bound multipart processing, verify actual content and generate storage keys. Keep metadata scoped to the authorized owner and plan for failures between storage systems.
