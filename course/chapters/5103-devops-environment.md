{"id": "devops-environment", "p": "devops", "g": "DevOps and testing", "module": "Systems for developers", "title": "Environment configuration", "level": "Beginner", "tags": ["Make a bad setting fail before the server listens", "Systems for developers"], "prerequisites": "Processes and string conversion", "related": ["devops-processes", "mern-startup", "mern-planner"], "sources": {"os — Miscellaneous operating system interfaces — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/os.html", "subprocess — Subprocess management — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/subprocess.html", "The Twelve-Factor App": "https://12factor.net/config"}, "date": "2027-01-01"}

## Make a bad setting fail before the server listens

A planner process runs locally, then waits for a database named db after moving to a new launch script. The script passed the string `false`. A developer used a general truth test and selected the container path because the string contains five characters. Reading a setting is easy. Deciding what it means deserves its own boundary.

An environment is a mapping from names to strings available to a process. A child normally inherits a snapshot at launch. A parent can replace entries for just one child. Later edits to the launcher's mapping cannot reconfigure an already running worker. Build one validated settings object at startup and pass its typed fields to the rest of the program.

## Separate absence from a typo

The MERN planner selects its container path with the literal `PLANNER_CONTAINER=1`. This practice launcher models a stricter contract that also validates a proposed port override. Absent means use a documented default. Present but empty is a configuration error. Support only zero and one for the switch. For the port, restrict decimal text and the range to avoid accepting a sign, blank or unusable value. Port zero can request a dynamic port in tests. This launcher advertises a stable destination and disallows it.

In the diagram the validator sits before any socket or database is created. Failures identify the setting by name. Dumping the entire environment into deployment logs could reveal unrelated private values.

```dot
"Launcher" -> "Child snapshot" [label="strings"]
"Child snapshot" -> "Validate mode"
"Validate mode" -> "Validate port" [label="0 or 1"]
"Validate mode" -> "Exit 2" [label="unknown"]
"Validate port" -> "Typed settings" [label="1 to 65535"]
"Validate port" -> "Exit 2" [label="invalid"]
```

## Worked example

Take an empty override set. The launcher chooses local mode and port 8000. Supply one and 8080 in a second child. The worker sees container mode and integer 8080 while the first launcher's defaults still stand. A third invocation receives `false`, exits two and reports the switch name. Replace that input with zero. If the next error names PORT, inspect the port independently.

The program removes both lab variables from its copied environment before adding fixtures. That allows you to repeat the exercise even if your terminal already defines PORT.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
import os, subprocess, sys

worker = """
import os, sys
def reject(name):
    print("invalid", name, file=sys.stderr)
    sys.exit(2)

mode = os.environ.get("PLANNER_CONTAINER", "0")
if mode not in {"0", "1"}:
    reject("PLANNER_CONTAINER")
port = os.environ.get("PORT", "8000")
if not (port.isascii() and port.isdecimal() and len(port) <= 5):
    reject("PORT")
if not 1 <= int(port) <= 65535:
    reject("PORT")
print("container" if mode == "1" else "local", int(port))
"""
base = os.environ.copy()
for key in ["PLANNER_CONTAINER", "PORT"]:
    base.pop(key, None)
cases = [
    ({}, "local 8000"),
    ({"PLANNER_CONTAINER":"1", "PORT":"8080"}, "container 8080"),
    ({"PLANNER_CONTAINER":"false"}, "invalid PLANNER_CONTAINER"),
    ({"PORT":""}, "invalid PORT"),
    ({"PORT":"65536"}, "invalid PORT"),
    ({"PORT":"65535"}, "local 65535")
]
for overrides, expected in cases:
    p = subprocess.run([sys.executable, "-c", worker],
                       env=base | overrides, text=True,
                       capture_output=True, timeout=5)
    assert p.returncode == (2 if expected.startswith("invalid") else 0)
    assert (p.stderr or p.stdout).strip() == expected
    print(p.returncode, expected)
assert "PORT" not in base
```

```text
0 local 8000
0 container 8080
2 invalid PLANNER_CONTAINER
2 invalid PORT
2 invalid PORT
0 local 65535
```

## Reading the result

The boundary accepts the last valid port and rejects its successor. Validation only proves that the number fits the declared contract. Another process may already own the address. Keep bind failures distinct from parse errors so the operator knows where to look.

No external file is created. Each worker exits after validation. A long-lived service can reload settings explicitly, but it needs a rule for in-flight requests and a way to retain the last good configuration if validation fails. Restarting with a checked snapshot often simplifies that decision.

## Interview questions

### Why parse settings at startup?

A typo should fail before a customer reaches a rarely used code path. For dynamic settings repeat validation on every proposed replacement.

### Will changing a shell variable update the running app?

A launched process owns its snapshot. Restart it with the intended environment. A separate configuration service needs its own update mechanism.

### How do you diagnose two replicas choosing different modes?

Compare the effective non-sensitive settings, deployment revision and launch specifications. If one replica predates a change, roll it through a controlled restart. Avoid logging arbitrary environment contents during diagnosis.

## Revision

Declare allowed strings, defaults and ranges. Separate malformed from missing. Verify effective settings before diagnosing a downstream dependency.
