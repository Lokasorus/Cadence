{"id": "shell-core", "p": "book", "g": "Computer architecture", "title": "Linux shell", "level": "Beginner", "tags": ["Following bytes through a pipeline", "Computer architecture"], "prerequisites": "Processes, streams and text files", "related": ["linux", "git-core"], "sources": {"bash(1) - Linux manual page": "https://man7.org/linux/man-pages/man1/bash.1.html", "subprocess — Subprocess management — Python 3.15.3 documentation": "https://docs.python.org/3/library/subprocess.html"}, "date": "2026-12-31"}

## Following bytes through a pipeline

A task export contains one category per line. Count occurrences without writing intermediate files. A shell pipeline connects the standard output of one process to the standard input of another. Standard error remains a separate stream unless redirected. A pipe carries bytes and has bounded buffering. A producer can block when a consumer is slow.

The utility uniq counts adjacent equal lines. A stream containing OS, DBMS and OS has three runs. Sorting first brings equal lines together, making a global count possible. A final numeric sort ranks counts correctly when they reach two digits.

Shell quoting controls how command text turns into arguments. Keep the program fixed and send data through standard input. This preserves spaces in a category and avoids accidentally treating the contents of the file as shell syntax.

```dot
"Input lines" -> "sort · group equals" -> "uniq -c · count runs" -> "sort -nr · largest first"
"Each stage" -> "Standard error" [style=dashed]
```

## Worked example

Input has two CS core entries, three AI entries and a single DBMS entry. After the grouping sort there are three runs with lengths 3, 2 and 1. The output contains padding before counts, so the test normalizes it after reading. The locale is fixed for repeatable ordering.

Install Bash with sort and uniq. On Windows, run with Git Bash tools available on PATH. This program invokes Bash with a constant local pipeline.

## Implementation

Save as `shell-core.py` and run `python shell-core.py` with Python 3.11 or newer.

```python
import os
import subprocess

data = "CS core\nAI\nDBMS\nAI\nCS core\nAI\n"
from shutil import which
bash = which('bash')
if not bash:
    raise RuntimeError('Install Bash on PATH')
result = subprocess.run(
    [bash,"-o","pipefail","-c","sort | uniq -c | sort -nr"],
    input=data, text=True, capture_output=True, check=True,
    env={**os.environ, "LC_ALL":"C"})
rows = []
for line in result.stdout.splitlines():
    count, name = line.split(maxsplit=1)
    rows.append((name, int(count)))
print(rows)
assert rows == [("AI",3),("CS core",2),("DBMS",1)]
```

```text
[('AI', 3), ('CS core', 2), ('DBMS', 1)]
```

## Reading the result

The initial sort typically dominates at O(n log n) comparisons. The run counter is a linear pass. The last sort handles only the distinct categories. Sorting large input may spill to disk, and this Python wrapper stores the whole fixture and output in memory. For large data, stream from a file and consider a hash-based counter if distinct keys fit memory. The example assumes nonempty category names without leading whitespace.

## Interview questions

### Why enable pipefail?

By default a successful final command can conceal an earlier failure. Bash pipefail reports the rightmost nonzero stage status when a stage fails.

### Why does a pipe sometimes appear to hang?

The reader waits for data or end-of-file. An extra open write descriptor can prevent EOF even after the intended writer exits.

### Can all stages produce output immediately?

A sort may need to read its entire input before it can emit the smallest element. Concurrency between processes does not remove that dependency.

## Revision

Describe the stream entering each command, its ordering assumptions, error handling and the stages that must buffer input.
