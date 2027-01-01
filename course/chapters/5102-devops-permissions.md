{"id": "devops-permissions", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Files ownership and permissions", "level": "Beginner", "tags": ["Why a report can be readable but unreachable", "Systems for developers"], "prerequisites": "Paths, files and binary flags", "related": ["mern-paths", "devops-processes"], "sources": {"chmod(2) - Linux manual page": "https://man7.org/linux/man-pages/man2/chmod.2.html", "chown(2) - Linux manual page": "https://man7.org/linux/man-pages/man2/chown.2.html", "os — Miscellaneous operating system interfaces — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/os.html", "stat — Interpreting stat() results — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/stat.html"}, "date": "2027-01-01"}

## Why a report can be readable but unreachable

A planner worker writes a daily report. Its owner can display it. A colleague in the reporting group gets Permission denied despite a group read bit on the file. Broadening every permission until the symptom disappears would also expose the notes to unintended accounts. Locate the missing operation instead.

On a conventional Unix filesystem a file carries a numeric owner, a group and mode bits. Read, write and execute contribute four, two and one in each octal digit. Compare the process identity with the file owner first. Otherwise choose the group digit when a group matches, or the other digit when none does. Use only that selected set. An owner missing a permission cannot borrow it from the group digit.

## Walk the path

Searching a directory by a known name requires execute permission on that directory. Reading a directory lists names. These are separate operations. Changing an entry generally requires write and search on its parent. Consequently the rights to read a report and to remove its name can differ. The diagram stops at the first failed component. Reaching a readable leaf requires the whole chain to succeed.

This exercise assumes an ordinary unprivileged identity, searchable ancestors above the lab and basic discretionary access controls. Capabilities, additional access control lists, sticky directories and mandatory controls can change real decisions. The portable calculation makes the identity explicit so a developer running with elevated rights can still reproduce the incident.

```dot
"Group 20 reader" -> "Find reports" [label="known path"]
"Find reports" -> "Denied" [label="740 lacks group x"]
"Find reports" -> "Check file" [label="750 permits search"]
"Check file" -> "Read 640" [label="group r"]
"Check file" -> "Denied" [label="other has 0"]
```

## Worked example

Assume user 11 owns both objects and their group is 20. Reader 31 belongs to group 20. In directory mode `0740` the group digit is four. Intersect four with one and get zero. The path fails before file mode `0640` matters. Set only the missing group search bit to get five. Four on the file now permits reading. An unrelated identity still cannot traverse the directory.

On a Unix lab machine try `mkdir reports`, `touch reports/day.csv`, `chmod 740 reports` and `chmod 640 reports/day.csv` in a new empty directory. Inspect `ls -ld reports reports/day.csv`, apply `chmod g+x reports` and compare. The creating user remains owner. Remove the empty file and directory with `unlink reports/day.csv` and `rmdir reports`.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import os, stat, tempfile
from pathlib import Path

def rights(mode, uid, groups):
    shift = 6 if uid == 11 else 3 if 20 in groups else 0
    return (mode >> shift) & 7

def read_report(directory, file, uid, groups):
    if not rights(directory, uid, groups) & 1:
        return "directory blocked"
    if not rights(file, uid, groups) & 4:
        return "file blocked"
    return "allowed"

for mode, user, groups in [(0o740, 31, {20}),
                           (0o750, 31, {20}),
                           (0o750, 32, set())]:
    print(oct(mode), user, read_report(mode, 0o640, user, groups))
assert rights(0o040, 11, {20}) == 0
assert read_report(0o750, 0o600, 31, {20}) == "file blocked"
if os.name == "posix":
    with tempfile.TemporaryDirectory() as folder:
        p = Path(folder) / "reports"
        p.mkdir()
        p.chmod(0o740)
        p.chmod(p.stat().st_mode | stat.S_IXGRP)
        assert stat.S_IMODE(p.stat().st_mode) == 0o750
```

```text
0o740 31 directory blocked
0o750 31 allowed
0o750 32 directory blocked
```

## Reading the result

The shift discards all digits to the right of the selected class. Masking with seven keeps just that class. The last assertion isolates a different failure after successful traversal. On POSIX the temporary directory also tests a real mode change. Windows runs the permission model only. It uses different filesystem controls.

For a running service inspect its effective identity, group memberships and each ancestor. A mismatched numeric owner on a mounted directory can explain why the same image works without a mount. Changing the wrong object's owner introduces avoidable access changes.

## Interview questions

### Does directory read grant access to a child?

It lets a process list names. A known child still requires search. With search alone a process may reach a known file without listing siblings.

### Why might a group member fail despite group read access?

A blocked ancestor can stop lookup first. Also check whether the user owns the file and therefore uses owner bits. Additional policies need separate inspection.

### How would you share exports while keeping writers separate?

Give the publishing service write access, the reporting group traversal and file read, and no other access. If consumers must also remove reports, introduce a controlled cleanup job or a separate writable area and review its rights.

## Revision

Select one class per object. Check search on every directory. Distinguish file contents from directory entries. Verify with the actual service identity.
