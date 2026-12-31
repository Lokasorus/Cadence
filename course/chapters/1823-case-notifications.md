{"id": "case-notifications", "p": "system", "g": "Case studies", "title": "Notifications", "level": "Advanced", "tags": ["Send a reminder once per intended recipient and channel", "Case studies"], "prerequisites": "Outbox delivery, fan-out and idempotency", "related": ["hld-outbox", "hld-dlq", "hld-pubsub"], "sources": {"Firebase · Understanding message delivery": "https://firebase.google.com/docs/cloud-messaging/understand-delivery", "Microservices.io · Transactional outbox": "https://microservices.io/patterns/data/transactional-outbox.html"}, "date": "2027-01-01"}

## Send a reminder once per intended recipient and channel

A learner has two phones, email reminders enabled and a daily quiet period. A timetable change moves a lecture from ten to eleven. The old notification was already queued. The user should receive a useful reminder at the right time and never receive the obsolete one merely because an old task finally ran.

This hypothetical service covers scheduled study reminders and immediate announcements with email, in-app and push delivery. Firebase documentation provides context for interpreting push delivery signals. The queue structure and example policy are design choices. Emergency communications and legally required notices need separate contracts.

```dot
"Lecture changed" -> "Send push inline"
"Send push inline" -> "Provider timeout"
"Provider timeout" -> "Retry entire change"
"Old reminder" -> "Duplicate notification"
```

## Decide which obligation survives at send time

`POST /reminders` verifies ownership and stores `reminder(id,user,revision,dueUtc,template,state)`. Keep the original timezone and scheduling rule for recurring events. A change increments revision and records the new schedule in an outbox. A scheduler partitions by due interval and promotes eligible work to channel-specific queues. Use the reminder occurrence, revision, channel and destination as a stable delivery identity.

A worker rechecks the current revision, expiration, channel consent and quiet hours just before dispatch. An opt-out after enqueue must take effect. A superseded job ends without sending. A quiet period can defer delivery if enough useful time remains. Persist `attempt(deliveryId,status,providerReference,nextTry)`. Limit burst rate per user and provider. Store minimal notification text for devices that may display it on a locked screen.

`GET /notifications` reads a durable inbox independently of external transport. Provider acceptance means the message was accepted for processing. A device receipt and an explicit read event are stronger and different signals. Use supported provider idempotency and reconciliation for ambiguous attempts. A database receipt alone cannot make an external service exactly once.

```dot
"Revisioned schedule" -> "Due queue"
"Due queue" -> "Recheck preferences"
"Recheck preferences" -> "Suppress stale work"
"Recheck preferences" -> "Delay quiet hours"
"Recheck preferences" -> "Channel delivery"
"Channel delivery" -> "Receipt and inbox"
```

## Worked example

At 500,000 reminders due during a five-minute window, average demand is about 1,667 reminders/s. With 1.8 destinations each, providers see 3,000 attempts/s before retries. A twofold burst reaches 6,000/s or 3 MB/s for 500-byte envelopes. Retaining 900,000 attempt receipts per day at 160 bytes each for 30 days consumes 4.32 GB before indexes.

The example accepts a local schedule in minutes past midnight with quiet time ending at minute 480. It tests a changed reminder, deferred work, a duplicate attempt, an opt-out and an expiry. An in-memory set represents an atomic local inbox insertion.

## Implementation

Save as `case-notifications.py` and run `python case-notifications.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Job:
    reminder: str
    revision: int
    destination: str
    due: int
    expires: int

versions = {"lecture": 2}
allowed = {"phone", "mail"}
inbox = set()

def dispatch(job, now):
    if versions.get(job.reminder) != job.revision:
        return "superseded"
    if job.destination not in allowed:
        return "disabled"
    key = job.reminder, job.revision, job.destination
    if key in inbox:
        return "duplicate"
    earliest = max(job.due, 480)
    if max(now, earliest) >= job.expires:
        return "expired"
    if now < earliest:
        return f"defer until {earliest}"
    inbox.add(key)
    return "recorded"

old = Job("lecture", 1, "phone", 420, 540)
current = Job("lecture", 2, "phone", 450, 600)
print(dispatch(old, 460))
for minute in [460, 480, 481]:
    print(dispatch(current, minute))
allowed.remove("mail")
print(dispatch(Job("lecture", 2, "mail", 460, 600), 490))
assert dispatch(current, 500) == "duplicate"
versions["quiz"] = 1
assert dispatch(Job("quiz", 1, "phone", 450, 470), 455) == "expired"
assert len(inbox) == 1
```

```text
superseded
defer until 480
recorded
duplicate
disabled
```

## Reading the result

Revision one cannot issue a reminder. Revision two waits until eight, then creates one receipt. The disabled mail channel is skipped. The quiz would become useless before quiet hours end. The fixture omits multi-day and daylight-saving transitions. Use timezone-aware calendar rules and an explicit ambiguous-time policy in a real scheduler.

The decision takes expected constant map work per destination. Time-ordered queues may cost logarithmic work per insert. Monitor time to acceptance, provider rejection reasons, duplicate suppression and opt-out enforcement. Limit retries by usefulness deadline and route permanent failures to a controlled review path.

## Interview questions

### Why recheck consent after queueing?

A user can disable a destination during the waiting period. Consent at scheduling time cannot authorize every later delivery.

### What if a provider reports acceptance but a device stays offline?

Keep inbox state available on reconnect. Avoid retrying indefinitely based only on missing read receipts, especially after the message becomes stale.

### How would you prevent a campus-wide announcement from delaying personal reminders?

Separate channel and priority budgets, expand recipient batches gradually and reserve capacity for near-deadline work.

## Revision

Identify each occurrence, validate the current intent at dispatch and distinguish local persistence, provider acceptance, device delivery and reading.
