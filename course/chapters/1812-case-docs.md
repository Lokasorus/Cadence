{"id": "case-docs", "p": "system", "g": "Case studies", "title": "Google Docs", "level": "Advanced", "tags": ["Transform concurrent insertions against a shared revision", "Case studies"], "prerequisites": "Event logs, version checks and sequence editing", "related": ["case-drive", "case-dropbox", "hld-event-source"], "sources": {"Google Docs API · Batch updates": "https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate", "Preguiça · Conflict-free Replicated Data Types": "https://arxiv.org/abs/1805.06358"}, "date": "2027-01-01"}

## Transform concurrent insertions against a shared revision

Two students see the same line of text. One inserts a word at the beginning while the other appends punctuation at the end. If the server applies the first insertion and then uses the second student's original numeric position, punctuation lands in the middle of the sentence. Retransmitting the entire latest document would lose one edit. Collaborative editing needs a shared definition of which position each operation refers to.

The Google Docs API documents revision-sensitive batch updates. This interview design uses a hypothetical central sequencer and a deliberately limited insertion transform. It does not describe Google's internal editing algorithm. The objective is convergence for insert-only plain text with retries and simultaneous edits. Rich formatting, deletes, undo and offline tree operations require additional transformation rules.

```dot
"Base AB" -> "Insert X before A"
"Base AB" -> "Append Y at position 2"
"Insert X before A" -> "Current XAB"
"Current XAB" -> "Stale offset gives XAYB"
```

## Name the document version behind every offset

A client keeps a confirmed base revision, applies its own insertion locally for responsiveness and sends `insert(document,opId,base,position,text)`. The server verifies current edit rights and validates position against the length at that base. Serialize operations by document. For each committed insertion after the submitted base, shift the incoming position right by the earlier insertion length if the earlier insertion lies before or exactly at that position. Here ties favor the operation committed first.

Append `operation(doc,revision,id,adjustedPosition,text)` and its operation receipt together. Broadcast the accepted revision to collaborators. `GET /documents/D?after=r` supplies a missing suffix or a newer snapshot and rebase instructions. Clients must reconcile speculative local changes against acknowledged operations. The simple program below reconstructs the authoritative sequence without implementing a graphical editor.

Use a bounded history with snapshots and a clear policy when an operation references a revision older than the retained transform window. Reject and preserve the draft for reconciliation instead of guessing where it belongs. Set one offset unit across platforms. Python code points in this example differ from UTF-16 code units and user-perceived graphemes.

```dot
"Two clients at revision 0" -> "Sequencer"
"Sequencer" -> "Apply X at 0"
"Apply X at 0" -> "Transform 2 into 3"
"Transform 2 into 3" -> "Apply Y at 3"
"Apply Y at 3" -> "Broadcast XABY"
```

## Worked example

At 50,000 active editors averaging two batched operations/s, input is 100,000 operations/s. A threefold peak at 180 bytes per operation is 54 MB/s. Four receiving collaborators per operation imply 216 MB/s of peak fan-out. Keeping an hour of the average operation stream requires 64.8 GB before indexes and snapshots. A popular document can overwhelm one sequencer even when aggregate capacity looks adequate.

Start with AB. X inserted at zero moves the original end from two to three. Two further clients insert at the same gap of revision two. Only the first application of each stable operation ID changes the document.

## Implementation

Save as `case-docs.py` and run `python case-docs.py` with Python 3.11 or newer.

```python
class Document:
    def __init__(self, text):
        self.text = text
        self.lengths = [len(text)]
        self.log, self.receipts = [], {}

    def insert(self, op, base, pos, value):
        command = (base, pos, value)
        if op in self.receipts:
            old, rev = self.receipts[op]
            if old != command:
                raise ValueError("operation reused")
            return rev
        if not 0 <= base < len(self.lengths) or not 0 <= pos <= self.lengths[base]:
            raise ValueError("unknown position")
        for offset, earlier in self.log[base:]:
            if offset <= pos:
                pos += len(earlier)
        self.text = self.text[:pos] + value + self.text[pos:]
        self.log.append((pos, value))
        self.lengths.append(len(self.text))
        self.receipts[op] = command, len(self.log)
        return len(self.log)

doc = Document("AB")
doc.insert("a", 0, 0, "X")
doc.insert("b", 0, 2, "Y")
print(doc.text, doc.log)
assert doc.insert("b", 0, 2, "Y") == 2
doc.insert("c", 2, 1, "p")
doc.insert("d", 2, 1, "q")
print(doc.text)
copy = "AB"
for pos, value in doc.log:
    copy = copy[:pos] + value + copy[pos:]
assert copy == doc.text == "XpqABY"
```

```text
XABY [(0, 'X'), (3, 'Y')]
XpqABY
```

## Reading the result

The accepted log contains positions in successive authoritative documents. Replaying it yields the same text. This transform scans k intervening operations and Python string construction copies O(n) characters. A rope or piece table reduces large-document editing costs. Compaction bounds history size but needs a supported recovery path for stale clients.

Measure acknowledgement latency, revision gaps, transform depth and snapshot fallback rate. Keep contents out of logs and check permissions on long-lived connections after sharing changes. Sequence CRDTs offer a different approach for disconnected editing through stable element identities, with additional metadata and deletion handling.

## Interview questions

### Why must retries preserve the operation ID?

The same insertion at a new revision would otherwise add the text again. Return the already accepted revision for a matching repeat.

### What breaks if each replica independently resolves equal positions by arrival time?

Different network orders can produce different text. This design uses one committed order and all replicas replay it.

### Can the insertion rule simply shift left for every deletion?

A deletion may overlap the intended insertion point or another deletion. Its range and the desired semantics matter. Define those cases explicitly and test convergence before adding deletes.

## Revision

Attach a base revision to positions, transform through the accepted suffix and replay a single ordered log. State the limits of the supported editing operations.
