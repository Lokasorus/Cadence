{"id": "hld-pubsub", "p": "system", "g": "Messaging", "title": "Pub/sub", "level": "Intermediate", "tags": ["Let subscribers fall behind independently", "Messaging"], "prerequisites": "Queue leases and acknowledgement", "related": ["mc-pubsub", "hld-rabbit", "hld-kafka"], "sources": {"Google Cloud · Pub/Sub": "https://cloud.google.com/pubsub/docs/overview", "AWS · At-least-once delivery": "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html"}, "date": "2027-01-01"}

## Let subscribers fall behind independently

A tutoring service publishes every scheduled session to a calendar updater and an email sender. When email slows down, calendars should still update. A synchronous callback list couples the publisher's latency to the slowest response. Retrying that whole list after one timeout may also duplicate a successful calendar update.

Publish/subscribe separates the named stream of messages, called a topic, from a subscription, the rule and delivery state for one logical audience. Here we assume durable pull subscriptions that exist before the publication. A subscription maintains its own backlog and deadline for each outstanding delivery. Workers sharing the subscription divide that workload. An additional subscription creates a new delivery obligation.

```dot
"Schedule" -> "Calendar call"
"Calendar call" -> "Slow email call"
"Slow email call" -> "Retry both"
```

## Design a cursor that survives redelivery

The booking service publishes `SessionScheduled(id,session,revision,startUtc)` after a durable change. Each subscription authorizes its own worker pool. A pull returns a payload plus a delivery token. Acknowledge the token only after committing the effect. If the worker times out, a later attempt may use another token for the same logical event. Store `receipt(subscription,eventId)` and the effect together. An event-only receipt shared by both pools would suppress one audience.

`GET /sessions/{id}` reads authoritative scheduling data. For a calendar read, expose the applied revision so a caller can recognize delay. Partition by session where ordered updates matter, or use a monotonic revision to reject stale full-state updates. A partial delta still requires missing changes. Never assume all subscriber deliveries occur in publication order.

```dot
"Schedule topic" -> "Calendar subscription"
"Schedule topic" -> "Email subscription"
"Calendar subscription" -> "Calendar workers"
"Email subscription" -> "Sender A"
"Email subscription" -> "Sender B"
```

## Worked example

At 600 publications/s of 800 bytes, input peaks at 480 KB/s. Two unfiltered subscriptions generate at least 960 KB/s of successful payload delivery. An email pool handling only 400/s accumulates 120,000 messages over ten minutes, roughly 96 MB of logical backlog. Scaling it to 800/s while traffic continues drains that deficit in another ten minutes. Physical storage depends on whether broker copies can share a retained body.

The example indexes one immutable event list with independent subscription cursors. It permits one outstanding message per audience so an expired token can be traced precisely.

## Implementation

Save as `hld-pubsub.py` and run `python hld-pubsub.py` with Python 3.11 or newer.

```python
class Subscription:
    def __init__(self, events):
        self.events = events
        self.cursor = self.attempt = 0
        self.until = 0

    def pull(self, now):
        if self.cursor == len(self.events) or now < self.until:
            return None
        self.attempt += 1
        self.until = now + 5
        return self.events[self.cursor], (self.cursor, self.attempt)

    def ack(self, token, now):
        if now >= self.until or token != (self.cursor, self.attempt):
            return False
        self.cursor += 1
        self.until = 0
        return True

events = ["session7", "session9"]
calendar, mail = Subscription(events), Subscription(events)
_, first = mail.pull(0)
assert mail.pull(2) is None
for now in (1, 2):
    name, token = calendar.pull(now)
    assert calendar.ack(token, now)
    print("calendar", name)
name, replacement = mail.pull(5)
assert not mail.ack(first, 6)
assert mail.ack(replacement, 6)
print("mail retry", name, replacement)
print("backlogs", *(len(events) - s.cursor for s in (calendar, mail)))
```

```text
calendar session7
calendar session9
mail retry session7 (0, 2)
backlogs 0 1
```

## Reading the result

The calendar finishes both records while email waits. The cursor remains zero through the first timeout. Attempt two makes the first token stale. Each pull and acknowledgement takes constant time. The shared array takes linear space in retained events plus one small state per subscription. Real brokers support multiple concurrent deliveries and need individual acknowledgement tracking.

Inspect age and redelivery per subscription. Limit how long idle subscriptions can retain data. A lost acknowledgement may still duplicate a sent email, so pass an effect key to a provider that supports one. Use separate topics or filtered projections for audiences with different privacy requirements. A transient broadcast can be cheaper for typing indicators where stale updates are worthless.

## Interview questions

### Does adding another email worker double every email?

Workers on one subscription compete. Creating a second subscription with the same filter creates a second logical delivery path.

### Can a newly added subscriber read last week's events?

That depends on topic retention, the subscription creation boundary and available replay operations. Preserve a separate history when backfills are a requirement.

### How would you remove an abandoned subscriber safely?

Identify its owner, inspect outstanding age, establish whether obligations can expire, save an authorized recovery position if available and remove it only after settling those obligations.

## Revision

Count subscriptions for fan-out and workers for capacity. Separate event identity from attempt identity and measure progress per audience.
