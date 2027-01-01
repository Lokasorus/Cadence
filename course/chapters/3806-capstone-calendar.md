{"id": "capstone-calendar", "p": "ai", "g": "Agentic AI", "title": "Calendar assistant", "level": "Advanced", "tags": ["Find a shared meeting slot and recheck it before saving", "Projects"], "prerequisites": "Time intervals, timezone offsets and conditional writes", "related": ["capstone-productivity", "agentprod-approval", "agentprod-recovery"], "sources": {"Google Calendar · Freebusy query": "https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query", "Python · Dates and times": "https://docs.python.org/3/library/datetime.html", "LangChain · Personal assistant with subagents": "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents-personal-assistant"}, "date": "2027-01-01", "module": "Projects"}

## Find a shared meeting slot and recheck it before saving

Two learners want a thirty-minute study call. Their calendars use different UTC offsets, and one receives a new booking while the suggestion is on screen. A useful assistant must find a common gap, present it unambiguously and validate it again before committing.

Use only the free or busy intervals required for scheduling. Event titles and attendee notes are unnecessary. Convert all instants to a common timeline with timezone-aware values. A naive datetime has no explicit offset, so reject it unless the application has a reliable timezone policy. Display the proposed instant in each participant's preferred zone at the presentation boundary.

## Find gaps in the union of busy intervals

Treat every interval as half-open. An event ending at 10 permits another to start at 10. Sort all busy ranges by start and maintain the earliest possible cursor in the requested window. If the gap before the next range is long enough, return it. Otherwise advance to the later of the current cursor and that range's end. Taking the maximum handles nested and overlapping intervals.

A missing participant calendar is an unknown constraint. Do not interpret an unavailable calendar as an empty one. Return a decision that requires clarification or another availability query.

```dot
"availability snapshots" -> "convert to UTC"
"convert to UTC" -> "sweep busy ranges"
"sweep busy ranges" -> "propose gap"
"propose gap" -> "check current revision"
"check current revision" -> "save or recompute"
```

## Worked example

The search window is 09:00 to 11:00 UTC. A 14:30 booking at offset +05:30 ends at 09:30 UTC. Another calendar is busy from 10:00 to 10:30 UTC. Initially 09:30 fits. A new booking removes that gap before acceptance.

## Implementation

Save as `capstone-calendar.py` and run `python capstone-calendar.py` with Python 3.11 or newer.

```python
from datetime import datetime, timedelta, timezone

def instant(s):
    value = datetime.fromisoformat("2027-01-08T" + s)
    if value.utcoffset() is None:
        raise ValueError("offset required")
    return value.astimezone(timezone.utc)

def find(calendars, start, end, duration):
    if duration <= timedelta(0) or end <= start:
        raise ValueError("invalid window")
    if any(rows is None for rows in calendars.values()):
        raise ValueError("missing calendar")
    cursor = start
    for a,b in sorted(row for rows in calendars.values() for row in rows):
        if b <= a:
            raise ValueError("bad interval")
        if b <= cursor:
            continue
        if cursor + duration <= min(a,end):
            return cursor
        cursor = max(cursor,b)
    return cursor if cursor + duration <= end else None

cal = {"A":[(instant("14:30+05:30"),instant("15:00+05:30"))],
       "B":[(instant("10:00Z"),instant("10:30Z"))]}
window = instant("09:00Z"), instant("11:00Z"), timedelta(minutes=30)
saved = []
def save(slot, revision, current):
    if revision != current or slot is None or slot != find(cal, *window):
        return False
    saved.append(slot)
    cal["A"].append((slot,slot+window[2]))
    return True

first = find(cal, *window)
assert first == instant("09:30Z")
cal["B"].append((instant("09:30Z"), instant("10:00Z")))
assert not save(first, 1, 2)
next_slot = find(cal, *window)
assert save(next_slot, 2, 2) and next_slot == instant("10:30Z")
assert find(cal, *window) is None
print(first.isoformat(), saved[0].isoformat())
```

```text
2027-01-08T09:30:00+00:00 2027-01-08T10:30:00+00:00
```

## Reading the result

The new event begins at the first candidate's start. The sweep moves past it and the following booking, then finds a gap ending exactly at 11:00. The local save records a hold on the organizer's calendar. It creates no external invitation.

Sorting n intervals costs O(n log n) and the sweep is linear. The saved proposal uses one combined revision for the fixture. A real integration needs current availability for every required participant, immutable reviewed details and conditional creation or conflict detection at the provider. A check followed by an unrelated network write leaves a race. Reconcile ambiguous outcomes before retrying.

## Interview questions

### Why use an offset instead of adding hours by hand?

An offset identifies the represented instant. Named timezone rules are additionally needed for recurring local meetings across daylight-saving transitions.

### Should an earlier newly opened gap replace the reviewed slot?

Never silently substitute it. This strict demonstration requests review again when its selected candidate changes. A less restrictive policy could revalidate the exact approved interval.

### How can a meeting link expose private information?

Links and descriptions can include access details. Collect only availability for discovery and disclose reviewed event fields to approved participants.

## Revision

Normalize instants, scan the combined busy ranges and validate the approved proposal against fresh calendar state.
