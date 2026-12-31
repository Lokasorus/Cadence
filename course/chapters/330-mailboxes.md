{"id": "mailboxes", "p": "book", "g": "Networks", "title": "POP3 and IMAP", "level": "Intermediate", "tags": ["Keeping two inboxes consistent", "Networks"], "prerequisites": "SMTP delivery and basic sets", "related": ["smtp", "tls"], "sources": {"IETF · RFC 1939": "https://www.rfc-editor.org/rfc/rfc1939.html", "IETF · RFC 9051": "https://www.rfc-editor.org/rfc/rfc9051.html", "IETF · RFC8314": "https://www.rfc-editor.org/rfc/rfc8314.html"}, "date": "2026-12-31"}

## Keeping two inboxes consistent

A laptop and a phone both need today's mail. SMTP handled delivery to the service. The next problem is retrieving messages and deciding where mailbox state lives. POP3 supports listing, retrieval and optional deletion. A client can leave messages on the server and use unique identifiers when supported to avoid downloading the same mail repeatedly.

IMAP exposes server mailboxes with persistent identifiers, flags and selective retrieval. A phone can fetch headers now and defer a large attachment while another device marks a message as read. A later synchronization must reconcile flags and removals as well as new mail.

IMAP sequence numbers reflect the current order and can shift after expunges. A UID is stable within a mailbox and UIDVALIDITY epoch. Cache keys must also distinguish accounts and mailboxes. When UIDVALIDITY changes, the old mapping can no longer identify messages safely.

```dot
"Mailbox snapshot" -> "Same UIDVALIDITY?"
"Same UIDVALIDITY?" -> "Compare UIDs and flags" [label="yes"]
"Same UIDVALIDITY?" -> "Rebuild cache" [label="no"]
{"Compare UIDs and flags" "Rebuild cache"} -> "New snapshot"
```

## Worked example

The laptop knows UIDs 10 and 11. The server has removed 10, marked 11 as read and delivered 14. Sequence number one now refers to 11. Comparing UIDs detects one addition, one removal and a changed flag. After a mailbox rebuild, even the recurring number 11 must be treated as a fresh identity.

## Implementation

Save as `mailboxes.py` and run `python mailboxes.py` with Python 3.11 or newer.

```python
def reconcile(old_epoch, local, epoch, remote):
    if old_epoch != epoch:
        return "reset", sorted(remote)
    add = remote.keys() - local.keys()
    drop = local.keys() - remote.keys()
    changed = [u for u in remote.keys() & local.keys()
               if local[u] != remote[u]]
    return sorted(add), sorted(drop), sorted(changed)

local = {10:False, 11:False}
remote = {11:True, 14:False}
delta = reconcile(7, local, 7, remote)
print(delta)
print(reconcile(7, local, 8, remote))
assert delta == ([14], [10], [11])
assert reconcile(7, remote, 7, remote) == ([], [], [])
```

```text
([14], [10], [11])
('reset', [11, 14])
```

## Reading the result

Dictionary keys model UIDs and values model a single seen flag. Set comparisons take expected linear time in snapshot size. Sorting for deterministic output can add O(n log n) time. This assumes complete consistent snapshots. A truncated page cannot prove deletion. For a large mailbox use server-supported incremental synchronization and reconcile pending local changes separately.

## Interview questions

### Does POP3 force deletion on download?

Retrieval alone does not delete the message. Explicit deletion and successful session update are separate.

### Why fetch only part of a message?

A list view needs headers and flags. Deferring attachment bytes reduces startup latency and mobile data use.

### Can a UID act as a universal message ID?

Its scope is a particular mailbox and validity epoch. Copies in another mailbox can receive different UIDs.

## Revision

Use SMTP for transfer. Compare POP retrieval with IMAP server state, and scope every cached identifier to its mailbox and epoch.
