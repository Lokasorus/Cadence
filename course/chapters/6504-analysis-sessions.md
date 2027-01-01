{"id": "analysis-sessions", "p": "analysis", "g": "Data analysis", "module": "Product and business metrics", "title": "Sessionization from events", "level": "Intermediate", "tags": ["Infer visits when the client supplies only event times", "Product and business metrics"], "prerequisites": "LAG, ordering and timestamp differences", "related": ["analysis-rolling", "analysis-windows"], "sources": {"About Analytics sessions - Analytics Help": "https://support.google.com/analytics/answer/9191807?hl=en", "Window Functions": "https://www.sqlite.org/windowfunctions.html", "Date And Time Functions": "https://www.sqlite.org/lang_datefunc.html", "The WITH Clause": "https://www.sqlite.org/lang_with.html"}, "date": "2027-01-01", "project": true}

## Infer visits when the client supplies only event times

An older client sends page and interaction timestamps without a session ID. Counting each event as a visit inflates usage. Grouping every event on the same date together merges morning and evening visits while splitting activity at midnight. A sessionization rule converts a stream of events into visits under a stated inactivity policy.

This exercise uses a separate synthetic stream so the supplied Cadence session identifiers remain available as independent evidence elsewhere. Define a new visit whenever the previous event for the same account is at least thirty minutes earlier. Equality belongs to the new visit. The threshold is a reporting convention. It cannot reveal exactly when someone put a device down.

## Convert gaps into a running total

Order events by UTC time inside each learner's partition. Use event ID as a deterministic secondary key for equal timestamps. LAG returns the prior time. Mark the first event and every qualifying gap with one, and mark the rest with zero. A cumulative sum of the markers assigns a visit number that remains constant until the next boundary.

The diagram follows one learner across midnight. A date change has no effect by itself. The threshold is measured in seconds using integer Unix timestamps for the fixture's whole-second values.

```dot
"23:50 visit 1" -> "00:10 visit 1" [label="20 min"]
"00:10 visit 1" -> "00:40 visit 2" [label="30 min"]
"00:40 visit 2" -> "00:45 visit 2" [label="5 min"]
```

## Worked example

L1 generates events at May 4 23:50, May 5 00:10, 00:40 and 00:45. The gaps after the first row are 1,200, 1,800 and 300 seconds. The markers are 1, 0, 1 and 0. Prefix sums give 1, 1, 2 and 2. A second learner also opens at 00:10. The partition prevents that opening from changing L1's previous timestamp.

A late event at 00:25 changes the thirty-minute gap into two fifteen-minute gaps. Recomputing from event time now yields a single visit for L1. A pipeline that merely appends the late event to the last visit leaves the earlier boundary incorrect.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-sessions` and add `study.py`, `clean.py`, `warehouse.py` from `course/examples/_shared`. Use SQLite 3.38 or newer via Python's sqlite3 module. The examples were checked with SQLite 3.45.3. The database lives only in memory. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('L1', 'A', 1), ('L1', 'B', 1), ('L1', 'C', 2), ('L1', 'D', 2), ('L2', 'X', 1)]
late [('L1', 'A', 1), ('L1', 'B', 1), ('L1', 'E', 1), ('L1', 'C', 1), ('L1', 'D', 1), ('L2', 'X', 1)]
```

## Reading the result

SQLite's unixepoch function requires a sufficiently recent version. The lab uses 3.45.3. For fractional timestamps, compare higher-resolution integer units consistently. When processing a partitioned history, carry the previous event across file boundaries and allow a correction window for late arrivals.

Last minus first event time is the observed span. A one-event visit has a span of zero even if the learner continued reading. Record focused duration independently if the question concerns concentration.

## Interview questions

### Why order by event ID as well as time?

Tied timestamps have no natural sequence. The extra key makes assignment reproducible. Use a producer sequence instead when exact event order has business meaning.

### How would a strict greater-than comparison change the output?

The exact 1,800-second gap would remain in visit one. Test just below, at and above every policy boundary.

### Can visit numbers serve as durable record IDs?

Late events can merge or split visits and change subsequent numbers. Retain source event IDs and version derived memberships when publishing corrected sessions.

## Revision

Partition by account. Order by event time. Turn gaps into markers and cumulative visit IDs. Handle late arrivals and avoid equating span with focused time.
