{"id": "case-whatsapp", "p": "system", "g": "Case studies", "title": "WhatsApp", "level": "Advanced", "tags": ["Deliver a message independently to each linked device", "Case studies"], "prerequisites": "WebSockets, durable queues and duplicate handling", "related": ["hld-websockets", "hld-outbox", "hld-delivery"], "sources": {"Meta Engineering · WhatsApp multi-device capability": "https://engineering.fb.com/2021/07/14/security/whatsapp-multi-device/", "Google Cloud · Pub/Sub": "https://cloud.google.com/pubsub/docs/overview", "AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html"}, "date": "2027-01-01"}

## Deliver a message independently to each linked device

A student sends a message while the recipient's laptop is connected and phone is offline. The laptop receives it immediately. The phone reconnects the next morning. Deleting the only queued copy when the laptop acknowledges would make the conversation incomplete on the phone. Sending the message again to everyone on every reconnect would waste bandwidth and cause repeated notifications.

Meta's public WhatsApp engineering article describes multi-device delivery and client fan-out. This hypothetical interview design focuses on durable delivery to an already verified list of devices. Assume clients produce separate opaque envelopes using an established end-to-end encryption implementation. Key management, calls and large group membership changes are outside the executable example. The server handles routing metadata and delivery state without needing message text.

```dot
"Sender" -> "One user queue"
"One user queue" -> "Laptop acknowledges"
"Laptop acknowledges" -> "Queue item deleted"
"Offline phone" -> "Missing item"
```

## Distinguish accepted, delivered and read

A client resolves a versioned recipient device list. `POST /conversations/C/messages` carries a stable sender operation ID, directory revision and one protected envelope per eligible device. The service checks conversation membership and the directory revision. In one durable decision it assigns a conversation sequence and records `message(conversation,seq,sender,operation)` plus `delivery(message,device,envelope,state)`. A unique sender-operation key makes an ambiguous retry return the same logical message.

Shard mailbox lookup by recipient device. Online connections receive a notification through the gateway currently serving that device. `GET /devices/D/pending` recovers outstanding envelopes after a missed wakeup. A device acknowledges after durable local acceptance and deduplicates by message ID. A read receipt is a separate user-visible event subject to privacy settings. A server acceptance alone proves neither delivery nor reading.

A large deployment can commit the logical message and a fan-out obligation together, then populate independent mailboxes idempotently. Retain delivery status long enough to resolve retries. Device removal must invalidate access to undelivered envelopes according to policy. Preserve sequence gaps when a device acknowledges out of order.

```dot
"Accepted operation" -> "Durable fan-out"
"Durable fan-out" -> "Laptop mailbox"
"Durable fan-out" -> "Phone mailbox"
"Laptop mailbox" -> "Ack laptop"
"Phone mailbox" -> "Reconnect and fetch"
"Reconnect and fetch" -> "Ack phone"
```

## Worked example

At an assumed 20,000 messages/s peak and three recipient devices per message, the system enqueues 60,000 envelopes/s. At 600 bytes each that is 36 MB/s before acknowledgements and retries. At 4,000 messages/s average, retaining every envelope for one day would require about 622 GB. Actual pending storage depends on offline duration, deletion policy and replication. Media belongs in a protected object store with compact references.

The local mailbox uses synthetic envelope identifiers. It checks a repeated send, a repeated acknowledgement and a phone receiving message two before message one. A per-message receipt prevents the later acknowledgement from hiding the earlier gap.

## Implementation

Save as `case-whatsapp.py` and run `python case-whatsapp.py` with Python 3.11 or newer.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE message(seq INTEGER PRIMARY KEY, op TEXT UNIQUE);
CREATE TABLE delivery(seq INTEGER, device TEXT, envelope TEXT, ack INTEGER DEFAULT 0,
                      PRIMARY KEY(seq,device));
""")

def send(op, envelopes):
    with db:
        old = db.execute("SELECT seq FROM message WHERE op=?", (op,)).fetchone()
        if old:
            known = dict(db.execute("SELECT device,envelope FROM delivery WHERE seq=?", old))
            if known != envelopes:
                raise ValueError("operation mismatch")
            return old[0]
        seq = db.execute("INSERT INTO message(op) VALUES(?)", (op,)).lastrowid
        db.executemany("INSERT INTO delivery(seq,device,envelope) VALUES(?,?,?)",
                       [(seq, device, body) for device, body in envelopes.items()])
        return seq

def ack(device, seq):
    with db:
        db.execute("UPDATE delivery SET ack=1 WHERE device=? AND seq=?", (device, seq))

def pending(device):
    return [row[0] for row in db.execute(
        "SELECT seq FROM delivery WHERE device=? AND ack=0 ORDER BY seq", (device,))]

first = {"phone": "p1", "laptop": "l1"}
assert send("r1", first) == send("r1", first) == 1
send("r2", {"phone": "p2", "laptop": "l2"})
ack("laptop", 1)
ack("laptop", 1)
print("laptop", pending("laptop"), "phone", pending("phone"))
ack("phone", 2)
assert pending("phone") == [1]
print("gap", pending("phone"))
ack("phone", 1)
print("remaining", pending("phone"))
```

```text
laptop [2] phone [1, 2]
gap [1]
remaining []
```

## Reading the result

The second send of r1 returns the original sequence. Clearing the laptop record leaves both phone deliveries intact. A phone receipt for sequence two still leaves one available. Fan-out work grows with devices. Add an index on device, acknowledgement and sequence for efficient pending pages. The fixture uses one conversation and assumes an already authorized device context.

Track pending age per device class, duplicate acknowledgements, gateway disconnects and fan-out delay. Restrict routing metadata access, keep envelopes out of logs and rate-limit notifications separately from messages. A shared append-only conversation log can reduce duplicated storage when the protection and membership model supports it.

## Interview questions

### Why keep an offline mailbox when WebSockets are available?

A socket carries live traffic only while connected. Durable mailbox state lets a replacement connection recover anything whose delivery was uncertain.

### Can the highest acknowledged sequence replace individual receipts?

Only if it means every earlier eligible sequence is also safely stored. Track a contiguous prefix plus outstanding gaps when processing is parallel.

### What happens when a device is added while a send is in progress?

Bind the operation to a directory revision and define the cutover. Refresh stale device lists before acceptance and use a separate authorized history-transfer path for newly linked devices.

## Revision

Define the unit of delivery first. Persist the logical send once, keep device-specific obligations and distinguish a network notification from durable receipt and reading.
