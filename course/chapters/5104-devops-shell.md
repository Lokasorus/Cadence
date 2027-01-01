{"id": "devops-shell", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Shell quoting pipes and exit codes", "level": "Intermediate", "tags": ["Preserve arguments and failures through a pipeline", "Systems for developers"], "prerequisites": "Terminal basics and subprocesses", "related": ["devops-processes", "devops-environment"], "sources": {"bash(1) - Linux manual page": "https://man7.org/linux/man-pages/man1/bash.1.html", "subprocess — Subprocess management — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/subprocess.html"}, "date": "2027-01-01"}

## Preserve arguments and failures through a pipeline

A nightly export stores revision topics in a folder called Study Notes. The shell script handles `SQL` correctly but splits `Study Notes` into two fields. On another run the export fails and a counting program happily reports one line. Both errors arise from losing information at a boundary. Decide what one argument is, then decide whose success matters.

A shell parses command syntax before it runs a command. In Bash, expanding an unquoted parameter can split its value into words and perform pathname expansion. Quoting an expansion keeps spaces and preserves an empty argument. Single quotes keep their contents literal. Double quotes still allow parameter expansion. Use a fixed format string for printf and pass the data separately.

## Keep output separate from status

A pipe connects the standard output of one command to the next command's standard input. A buyer of this data sees an end of stream both after successful completion and after an early failure. By default Bash uses the last command's status for the pipeline. With `pipefail` it returns the rightmost nonzero status, or zero when all commands succeed. For diagnostics copy the `PIPESTATUS` array immediately. Even a later echo replaces the most recent command information.

Follow the diagram from the left. The line counter has all the information it needs to count a partial export. Only the supervisor can check that the producer finished successfully before publishing the count.

```dot
"Study Notes" -> "Producer" [label="one argument"]
"Producer" -> "Counter" [label="one line"]
"Counter" -> "Default success" [label="0"]
"Producer" -> "Check both" [label="7"]
"Counter" -> "Check both" [label="0"]
"Check both" -> "Reject partial count"
```

## Worked example

Use a three-record argument list containing Study Notes, an empty title and Grid. A quoted positional expansion preserves all three. An unquoted variable containing Study Notes becomes two words under the default splitting rules. A deliberately failing producer then emits only Grid and returns seven. The counter reads a single line and returns zero. Its text is identical in both runs, while the status changes from zero to seven.

Install Bash 5.2 and its standard command line utilities on PATH. Git Bash 5.2 also works. The Python driver passes the script as one argument, followed by a name for the shell and the actual input values.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import subprocess, shutil

script = r'''
if [[ "$1" == strict ]]; then
  set -o pipefail
fi
shift
title=$1
count() { printf 'fields=%s\n' "$#"; }
count $title
count "$title"
count "$@"
produce() { printf '%s\n' Grid; return 7; }
produce | wc -l
result=("$?" "${PIPESTATUS[@]}")
printf 'status=%s stages=%s,%s\n' "${result[@]}"
exit "${result[0]}"
'''
for mode, code in [("default", 0), ("strict", 7)]:
    p = subprocess.run([shutil.which("bash"), "--noprofile", "--norc", "-c",
                        script, "report", mode, "Study Notes", "", "Grid"],
                       capture_output=True, text=True, timeout=10)
    lines = [s.strip() for s in p.stdout.splitlines()]
    assert p.returncode == code, p.stderr
    assert lines[:4] == ["fields=2","fields=1","fields=3","1"]
    assert lines[-1] == f"status={code} stages=7,0"
    print(mode, *lines)
```

```text
default fields=2 fields=1 fields=3 1 status=0 stages=7,0
strict fields=2 fields=1 fields=3 1 status=7 stages=7,0
```

## Reading the result

The single array assignment captures both the combined status and the original stage statuses before the next command. Remove the deliberately unquoted call in real code. If you only need to launch a tool from Python, passing an argument vector directly avoids an additional shell parsing step. The exercise exits without creating files.

Be deliberate about early consumers. A command that requests just the first record may close the pipe while a producer is still writing. Document that expected case separately. Silencing every failure would hide genuine truncation.

## Interview questions

### Why keep an empty argument?

A positional interface may assign the following argument to the wrong field if one disappears. A named input format can make optional fields clearer.

### Why did CI report success after the export failed?

The last stage completed its own work. Inspect both statuses and enable pipefail in Bash. A different shell may require separate commands and explicit checks.

### How would you publish a large report safely?

Stream into a temporary file, verify the pipeline and expected record contract, then rename on the same filesystem. If consumers need a remote object, publish a versioned object and update the pointer only after verification.

## Revision

Quote each data expansion. Keep argument boundaries. Snapshot stage results immediately. Publish only after checking completeness.
