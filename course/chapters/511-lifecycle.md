{"id": "lifecycle", "p": "book", "g": "Computer architecture", "title": "SDLC", "level": "Beginner", "tags": ["Shipping a backup format without stranding readers", "Computer architecture"], "prerequisites": "Requirements, tests and basic state transitions", "related": ["engineering", "git-core"], "sources": {"Software Development Life Cycle (SDLC) - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-development-life-cycle-sdlc/", "Introduction to Software Engineering - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-engineering-introduction-to-software-engineering/"}, "date": "2026-12-31"}

## Shipping a backup format without stranding readers

The software development life cycle describes how a team discovers a need, designs a solution, implements it, checks behavior, releases it and maintains it. In an iterative process these activities recur. An incident can expose a missing requirement and change the design of the next increment.

Consider adding bookmarks to a backup format. Shipping the new writer immediately can make a backup unreadable on a second device running an older app. A safer rollout expands what readers understand first. Keep writing the old format while incompatible readers remain. Once the readers are ready, enable the new writer and monitor restore outcomes. Remove old support only after the retention promise permits it.

A version number alone cannot establish compatibility. Test representative old documents, empty lists, unknown fields, invalid inputs and backup restoration after a failed upgrade. Design rollback for stored data as well as executable code.

```dot
"Discover restore requirement" -> "Specify v1 and v2 fixtures" -> "Deploy dual reader"
"Deploy dual reader" -> "Verify all supported readers"
"Verify all supported readers" -> "Enable v2 writes" [label="ready"]
"Verify all supported readers" -> "Keep v1 writes" [label="incompatible"]
"Enable v2 writes" -> "Monitor restores"
```

## Worked example

Phone A can read versions 1 and 2. Tablet B initially understands only version 1. A proposed version 2 writer would strand B. After B upgrades, compatibility is possible, but a failed restore drill should still prevent the release. The policy also refuses to authorize a rollout with no recorded readers.

## Implementation

Save as `lifecycle.py` and run `python lifecycle.py` with Python 3.11 or newer.

```python
def rollout(readers, target, restore_passed):
    if not readers:
        return "missing inventory"
    blocked = sorted(name for name, versions in readers.items()
                     if target not in versions)
    if blocked:
        return "upgrade " + ",".join(blocked)
    if not restore_passed:
        return "repair restore"
    return "enable writer"

devices = {"phone":{1,2}, "tablet":{1}}
print(rollout(devices,2,True))
devices["tablet"].add(2)
print(rollout(devices,2,False))
print(rollout(devices,2,True))
assert rollout({},2,True) == "missing inventory"
assert rollout(devices,1,True) == "enable writer"
```

```text
upgrade tablet
repair restore
enable writer
```

## Reading the result

The gate scans n reader entries and sorts b blocked names in O(n + b log b) expected time. It represents one release decision, with restore evidence supplied separately. A real inventory may omit dormant devices. Publish supported versions, retain old backups and test real restores on representative installations. An emergency rollback to an old-only reader would still fail after version 2 data exists.

## Interview questions

### What is the difference between verification and validation?

A parser test checks whether the implementation matches the format. A recovery exercise checks whether people can actually regain their bookmarks.

### Why release the reader first?

It makes deployed software capable of consuming the new data before any writer produces it.

### When is a staged rollout insufficient?

If old and new versions cannot safely coexist, even a small rollout can produce incompatible shared state. Introduce a translation path or coordinate the transition explicitly.

## Revision

Treat compatibility and rollback as design requirements. Trace an increment through implementation, evidence, deployment and long-term support.
