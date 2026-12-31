{"id": "filesystem", "p": "book", "g": "Operating systems", "title": "File systems", "level": "Intermediate", "tags": ["Names, open handles and durable replacement", "Operating systems"], "prerequisites": "Directories, bytes and open files", "related": ["kernel", "ipc"], "sources": {"Unix File System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/unix-file-system/", "Journaling or write-ahead logging - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/journaling-or-write-ahead-logging/", "os — Miscellaneous operating system interfaces — Python 3.15.3 documentation": "https://docs.python.org/3/library/os.html"}, "date": "2026-12-31"}

## Names, open handles and durable replacement

An application saves a note while another component reads it. Truncating the original file and rewriting the text creates a window where a reader can observe an empty or partial document. A common alternative is to write a replacement in the same directory, finish writing it and atomically change which object the destination name refers to.

In a Unix-style model a directory maps a name to an inode. The inode describes file metadata and how to locate data. An open file description also holds runtime state such as an offset. Removing a name changes the directory. Processes that already hold an open reference can often continue reading the original object. Other platforms may restrict replacement while a file is open.

Atomic visibility and crash durability are distinct. An atomic rename controls what concurrent name lookups see. A crash-safe protocol also depends on flushing file data and the containing directory according to platform and file-system guarantees.

```dot
"Write temporary file" -> "Flush application buffer" -> "Sync file" -> "Replace directory entry"
"Replace directory entry" -> "New readers see complete version"
"Replace directory entry" -> "Sync directory where supported"
```

## Worked example

Start with chapter.txt containing draft. Write revised into a temporary file located in the same directory. Before replacement, opening chapter.txt still returns draft. After replacement a fresh lookup returns revised. There is no interval in this example where the public name points to the partially written temporary object.

## Implementation

Save as `filesystem.py` and run `python filesystem.py` with Python 3.11 or newer.

```python
import os
from pathlib import Path
from tempfile import TemporaryDirectory, NamedTemporaryFile

with TemporaryDirectory() as folder:
    target = Path(folder)/"chapter.txt"
    target.write_text("draft",encoding="utf8")
    with NamedTemporaryFile(dir=folder,delete=False) as f:
        temp = Path(f.name)
        f.write(b"revised")
        f.flush()
        os.fsync(f.fileno())
    print(target.read_text(encoding="utf8"))
    os.replace(temp,target)
    print(target.read_text(encoding="utf8"))
    assert not temp.exists() and target.read_bytes()==b"revised"
```

```text
draft
revised
```

## Reading the result

The temporary file is closed before replacement to accommodate platforms that restrict operations on open files. The demo checks name visibility and file content. It does not attempt to prove behavior after power loss. Production code must handle failed writes, preserve required permissions, clean abandoned temporaries and sync the directory where appropriate. Writing a replacement costs O(file size) data transfer and requires temporary space for both versions.

## A second case · Files, directories, inodes and links

On a Unix-like filesystem a directory entry gives an inode a name. The inode holds metadata and references to file data. A hard link adds another directory entry for that inode. An open descriptor keeps a separate reference through the kernel’s open file state.

A log has three names and two readers. Remove all names and new readers cannot locate it by those paths, yet both existing readers can continue. Closing the first leaves one reference. Closing the last makes the data eligible for reclamation.

A symbolic link stores a pathname. If that pathname disappears, the link can dangle even while the original inode survives elsewhere.

## Interview questions

### Why put the temporary file in the same directory?

This keeps the operation on one file system. Moving across file systems can require a copy and may fail as an atomic rename.

### Can two concurrent editors still lose changes?

Yes. Each replacement can be individually atomic while the later writer overwrites an earlier valid edit. Use a version check under coordination or a transaction.

### What does journaling add?

The file system records enough information to recover a consistent set of changes after a crash. Whether user data itself is journaled depends on the implementation and mode.

## Revision

Distinguish a path, the object it names and an open reference. State separate guarantees for visibility, concurrent writers and crash recovery.
