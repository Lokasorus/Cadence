{"id": "kernel", "p": "book", "g": "Operating systems", "title": "Kernel and system calls", "level": "Beginner", "tags": ["From a function call to a file descriptor", "Operating systems"], "prerequisites": "Files, bytes and return values", "related": ["privilege", "ipc"], "sources": {"System Call - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/introduction-of-system-call/", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/", "os — Miscellaneous operating system interfaces — Python 3.15.3 documentation": "https://docs.python.org/3/library/os.html"}, "date": "2026-12-31"}

## From a function call to a file descriptor

A text editor asks for a chapter stored on disk. Giving every editor the device command set would require each to understand the file system, caching and access rules. Instead the kernel maintains an open-file table and gives the program a small handle. On Unix-like systems this integer is a file descriptor. The same number in another process can name a different object.

A library wrapper places the operation number and arguments where the system call convention expects them. A controlled instruction transfers execution to kernel code. The kernel resolves the descriptor, checks the requested operation and uses cached pages or arranges I/O. A blocking call can put the caller to sleep. When it resumes the result includes how much work actually completed.

Buffered libraries may satisfy several calls from one kernel read. Counting lines of source code therefore gives a poor estimate of operating system work.

```dot
"Editor" -> "Library buffer"
"Library buffer" -> "Read request" -> "Kernel file object"
"Kernel file object" -> {"Cached bytes" "Wait for storage"}
{"Cached bytes" "Wait for storage"} -> "Byte count or error"
```

## Worked example

Take seven bytes and read at most three each time. The first two reads advance the shared file position by three each. The next returns one byte. A final positive-length read at the end of this regular file returns an empty byte string. Dropping the short block would silently lose the last character.

## Implementation

Save as `kernel.py` and run `python kernel.py` with Python 3.11 or newer.

```python
import os
from tempfile import TemporaryFile

with TemporaryFile(buffering=0) as file:
    assert file.write(b"cadence") == 7
    file.seek(0)
    chunks = []
    while True:
        chunk = os.read(file.fileno(), 3)
        print(len(chunk), chunk)
        if not chunk:
            break
        chunks.append(chunk)
    assert b"".join(chunks) == b"cadence"
```

```text
3 b'cad'
3 b'enc'
1 b'e'
0 b''
```

## Reading the result

The unbuffered temporary file avoids a second library buffer moving the position unexpectedly. The context manager closes the handle on either success or exception. Collecting chunks uses O(n) memory for n bytes. A streaming consumer could process and discard each block using O(block size) working space. Increasing the block size reduces boundary crossings until other costs dominate.

## A second case · Kernel and system calls

A library function such as read prepares a file descriptor, destination and length. A trap transfers control to a trusted entry point. The kernel resolves the descriptor in the current process, validates access and returns a byte count or an error. If data is already cached, the caller may continue immediately.

For a 130-byte file, two full 64-byte reads leave two bytes for the third call. A program reading until end of file may issue a fourth call that returns zero. The model counts only data-bearing calls.

A short read can occur before the end. Advance by the number actually returned or the next read may leave gaps.

## Interview questions

### Can a system call complete without disk access?

A directory or file page may already be cached. A descriptor can also refer to a pipe, which has no ordinary disk data to fetch.

### Why avoid using the requested count as progress?

The result count is authoritative. A pipe can deliver only some available bytes even though its writer will send more later.

### When is retrying a syscall risky?

After partial progress, repeating an entire write may duplicate the prefix. Advance by the confirmed count and distinguish a permanent error from a transient condition.

## Revision

Track the descriptor, current position and actual byte count separately. One library call can cross the kernel boundary zero, one or many times.
