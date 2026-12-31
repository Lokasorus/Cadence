{"id": "linux", "p": "book", "g": "Operating systems", "title": "Linux", "level": "Beginner", "tags": ["How a Linux pipeline connects processes", "Operating systems"], "prerequisites": "Processes, file handles and paths", "related": ["ipc", "filesystem"], "sources": {"Unix File System - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/unix-file-system/", "Inter Process Communication (IPC) - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/inter-process-communication-ipc/", "os — Miscellaneous operating system interfaces — Python 3.15.3 documentation": "https://docs.python.org/3/library/os.html", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## How a Linux pipeline connects processes

A developer wants the number of error records in a log. A Unix shell can start a filter and a counter, connect the filter's standard output to the counter's standard input and let the kernel carry bytes between them. Each command only needs to understand its own job.

The conventional descriptor numbers are 0 for standard input, 1 for standard output and 2 for standard error. Keeping diagnostics separate lets the next process consume data without parsing error messages. The shell sets up redirections and starts the commands. The kernel schedules each process and implements the pipe buffer.

Paths and descriptors serve different purposes. Opening a path resolves directory entries and permissions. A descriptor is a current process's handle to the resulting open object. Relative paths depend on the working directory. A command that succeeds in a terminal can fail under a service account with a different directory, environment or permissions.

```dot
"Log producer · stdout" -> "Pipe" -> "Counter · stdin" -> "Count"
"Log producer · stderr" -> "Diagnostics"
"Counter · stderr" -> "Diagnostics"
```

## Worked example

The producer writes INFO, ERROR, ERROR. The counter reads one line at a time. It cannot know that the second ERROR is the last record until every write end closes. An empty stream should produce zero, and a failed producer must be reported even if the counter printed a plausible result.

## Implementation

Save as `linux.py` and run `python linux.py` with Python 3.11 or newer.

```python
import sys
from subprocess import Popen, PIPE, run

python = sys.executable
producer = "print('INFO'); print('ERROR'); print('ERROR')"
counter = "import sys; print(sum(line.strip()=='ERROR' for line in sys.stdin))"
with Popen([python,"-c",producer],stdout=PIPE) as source:
    try:
        result = run([python,"-c",counter],stdin=source.stdout,
                     capture_output=True,text=True,timeout=5,check=True)
    finally:
        source.stdout.close()
    assert source.wait(timeout=5) == 0
print(result.stdout.strip())
assert result.stdout.strip()=="2"
```

```text
2
```

## Reading the result

The example uses two real child processes with explicit argument lists so it also runs without a Unix shell. The producer's output is consumed concurrently. The parent closes its own copy of the read end and checks both exit statuses. For a large production pipeline close unused descriptors promptly after launching both ends, especially if a consumer can exit early. Scanning costs O(total bytes) and the counter stores one line at a time.

## Interview questions

### Why separate standard error?

Diagnostic lines could otherwise change the result of a downstream parser. Capture diagnostics separately and drain any potentially large streams concurrently.

### How do environment variables reach a child?

A process normally starts with a copy of the supplied environment. Changing a variable inside the child does not update the parent's environment.

### Why might the last command succeed when an earlier one failed?

It can read a truncated but valid stream and exit normally. Check each process status or use an appropriate shell pipeline failure policy.

## Revision

Trace standard input, output and error separately. Identify which process holds each end of a pipe, where EOF comes from and how failures reach the caller.
