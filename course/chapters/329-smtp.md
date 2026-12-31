{"id": "smtp", "p": "book", "g": "Networks", "title": "SMTP", "level": "Intermediate", "tags": ["Following a message across mail queues", "Networks"], "prerequisites": "DNS, TCP and application messages", "related": ["mailboxes", "dns"], "sources": {"IETF · RFC 5321": "https://www.rfc-editor.org/rfc/rfc5321.html", "IETF · RFC8314": "https://www.rfc-editor.org/rfc/rfc8314.html"}, "date": "2026-12-31"}

## Following a message across mail queues

Pressing Send hands a message to a submission service. Simple Mail Transfer Protocol moves mail between systems using a sequence of commands and replies. A relay can consult DNS mail exchange records, queue messages and retry delivery without keeping the original application open.

The SMTP envelope carries a reverse path and individual recipient addresses. The message inside DATA has its own visible From and To headers. They serve different purposes. For example, recipients of a blind copy can receive a message without appearing in its To header.

After the greeting and EHLO negotiation the sender issues MAIL FROM, one or more RCPT TO commands and then DATA for accepted recipients. A positive completion after the message transfers responsibility to that server. It gives no proof that a person read the mail.

```dot
"Submission queue" -> "Recipient replies"
"Recipient replies" -> "Accepted set" [label="2xx"]
"Recipient replies" -> "Retry queue" [label="4xx"]
"Recipient replies" -> "Failure report" [label="5xx"]
"Accepted set" -> "DATA and final reply"
```

## Worked example

Three recipients produce 250, 450 and 550 respectively. Only the first address participates in DATA. If DATA ends with 250, the sender can remove that address from its pending queue. If DATA instead ends with 451, both the first and second still need a retry. The third has a permanent failure in either case.

## Implementation

Save as `smtp.py` and run `python smtp.py` with Python 3.11 or newer.

```python
def decide(replies, final):
    action = {2:"accepted", 4:"retry", 5:"failed"}
    result = {}
    for recipient, code in replies.items():
        effective = final if code // 100 == 2 else code
        result[recipient] = action[effective // 100]
    return result

replies = {"amy":250, "bo":450, "cam":550}
for final in [250, 451]:
    result = decide(replies, final)
    print(final, result)
    assert result["bo"] == "retry" and result["cam"] == "failed"
    assert result["amy"] == ("accepted" if final == 250 else "retry")
```

```text
250 {'amy': 'accepted', 'bo': 'retry', 'cam': 'failed'}
451 {'amy': 'retry', 'bo': 'retry', 'cam': 'failed'}
```

## Reading the result

The classifier walks the envelope once and stores one decision per recipient. A single message-level status would lose partial outcomes. The fixture presumes ordinary SMTP and a completed DATA exchange with at least one accepted recipient. A production queue must persist attempts, bound retry time and treat missing final replies as uncertain. A disconnect after acceptance can leave the sender unaware and lead to duplicates.

## Interview questions

### Why are message headers insufficient for routing?

An envelope can include forwarded or blind-copy recipients omitted from the visible fields.

### Should a 450 be retried immediately in a loop?

Use a queued delayed retry. A transient mailbox or capacity problem needs time to clear.

### Why can recipients see duplicates even with a durable queue?

The receiver might commit successfully before its final reply reaches the sender. The durable sender still has a pending item and may try again.

## Revision

Track responsibility at the DATA boundary, maintain per-recipient outcomes and distinguish transport acceptance from user access.
